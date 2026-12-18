import { http, HttpResponse } from 'msw/http';

import {
  dataRequestBody,
  dataRequestUpdateBody,
  dataReturnBody,
  dataSubmitBody,
  extensionRejectBody,
  extensionRequestBody,
} from '@/schema/onboarding';
import {
  deadlineAt,
  dueBase,
  extensionDateIssue,
  isBeforeDeadline,
  REQUEST_ITEMS_MAX,
  requestStage,
  submitBlocker,
} from '@/constants/onboarding';

import { itemKey } from '@/lib/onboarding/itemKey';
import { inPeriod } from '@/shared/lib/inPeriod';
import { linkCheck } from '../schemas';

import { getDb, newId, saveDb } from '../db';
import type { MockDataRequest, MockDb } from '../types';
import { anyOf, compareIds, matchesText, paginate, readListParams } from './list';
import {
  api,
  currentConnection,
  errorResponse,
  identityValidity,
  partnerBlocked,
  readBody,
  requesterItem,
  requireMyCompany,
  toCompanyRef,
} from './utils';

/** Shapes a request for the selected partner, hiding supplier drafts from the requester. */
export const toDataRequestRow = (db: MockDb, req: MockDataRequest, otherId: string) => {
  const other = db.companies.find((c) => c.id === otherId);
  const withdrawnName = db.withdrawn?.[otherId];
  if (!other && !withdrawnName) return null;
  const company = other
    ? toCompanyRef(other)
    : {
        id: otherId,
        name: withdrawnName!,
        did: null,
        identifierStatus: 'UNREGISTERED' as const,
        validity: null,
        withdrawn: true,
      };
  const asRequester = otherId === req.supplierId;
  const conn = currentConnection(db, req.requesterId, req.supplierId);
  return {
    id: req.id,
    company,
    supplyStatus: conn && other ? conn.status : ('NOT_CONNECTED' as const),
    message: req.message ?? null,
    createdAt: req.createdAt,
    dueDate: req.dueDate,
    status: req.status,
    approvedAt: req.approvedAt ?? null,
    cancelledAt: req.cancelledAt ?? null,
    submittedAt: req.submittedAt ?? null,
    extension: req.extension
      ? {
          ...req.extension,
          decidedAt: req.extension.decidedAt ?? null,
          rejectReason: req.extension.rejectReason ?? null,
        }
      : null,
    canRequestExtension: canRequestExtension(req),
    returned: req.returned ?? null,
    items: req.items.map((raw) => {
      const i = asRequester ? requesterItem(raw) : raw;
      return {
        id: i.id,
        name: i.name,
        sampleCode: i.sampleCode ?? null,
        guideUrl: i.guideUrl ?? null,
        required: i.required,
        status: i.status,
        method: i.method ?? null,
        value: i.value ?? null,
        reason: i.reason ?? null,
        updatedAt: i.updatedAt ?? null,
        resubmissionCount: i.resubmissionCount ?? 0,
      };
    }),
  };
};

const DAY = 86_400_000;
const canRequestExtension = (req: MockDataRequest) =>
  req.status === 'OPEN' &&
  !req.submittedAt &&
  (!req.extension || req.extension.status === 'CLOSED') &&
  isBeforeDeadline(req.dueDate);
const dueOf = (dueDate: string) => {
  const left = deadlineAt(dueDate) - Date.now();
  return left <= 0 ? 'OVERDUE' : left <= 7 * DAY ? 'SOON' : 'LATER';
};

const listRequests = (request: Request, side: 'sent' | 'received') => {
  const db = getDb();
  const me = requireMyCompany(request, db);
  if (me instanceof Response) return me;
  const sort = new URL(request.url).searchParams.getAll('sort');
  if (sort.length > 1 || (sort.length === 1 && sort[0] !== 'actionRequired'))
    return errorResponse(400, 'INVALID_INPUT');
  const waiting = (r: Parameters<typeof requestStage>[0]) =>
    Number(sort.length === 1 && requestStage(r) === 'SUBMITTED');
  const p = readListParams(request);
  const rows = db.dataRequests
    .filter((r) => (side === 'sent' ? r.requesterId === me.id : r.supplierId === me.id))
    .map((r) => toDataRequestRow(db, r, side === 'sent' ? r.supplierId : r.requesterId))
    .filter((r) => r !== null)
    .sort((a, b) => waiting(b) - waiting(a) || b.createdAt.localeCompare(a.createdAt) || compareIds(a.id, b.id))
    .filter(
      (r) =>
        matchesText(p.q, r.company.name, r.message, ...r.items.flatMap((i) => [i.name, i.value])) &&
        anyOf(p.list('company'), (v) => r.company.id === v) &&
        anyOf(p.list('stage'), (v) => requestStage(r) === v) &&
        anyOf(p.list('due'), (v) => r.status === 'OPEN' && dueOf(r.dueDate) === v) &&
        anyOf(p.list('period'), (v) => inPeriod(r.createdAt, v, true)),
    );
  return HttpResponse.json(
    paginate(rows, p, {
      getId: (r) => r.id,
      defaultTab: 'open',
      tabs: { open: (r) => r.status === 'OPEN', closed: (r) => r.status !== 'OPEN' },
    }),
  );
};

// TODO(demo): Demo-only keyword rule for submitted links; production checks the linked content.
const MISMATCH_MARKS = ['mismatch', 'invalid', 'fail', 'bad', 'old'];

const closeExtension = (req: MockDataRequest, at: string) => {
  if (req.extension?.status === 'REQUESTED') req.extension = { ...req.extension, status: 'CLOSED', decidedAt: at };
};

/** Cancels open requests in either direction between two companies and closes their pending extensions in memory. */
export const cancelOpenRequests = (db: MockDb, a: string, b: string, at: string) => {
  for (const req of db.dataRequests) {
    const between = (req.requesterId === a && req.supplierId === b) || (req.requesterId === b && req.supplierId === a);
    if (between && req.status === 'OPEN') {
      req.status = 'CANCELLED';
      req.cancelledAt = at;
      closeExtension(req, at);
    }
  }
};

type ItemKeyRow = { name: string; sampleCode?: string };
const itemSetKey = (rows: ItemKeyRow[]) => JSON.stringify(rows.map(itemKey).sort());

// Ignore item order so equivalent open requests cannot be submitted twice.
const openDuplicate = (db: MockDb, requesterId: string, supplierId: string, rows: ItemKeyRow[], exceptId?: string) => {
  const key = itemSetKey(rows);
  return db.dataRequests.some(
    (r) =>
      r.id !== exceptId &&
      r.requesterId === requesterId &&
      r.supplierId === supplierId &&
      r.status === 'OPEN' &&
      itemSetKey(r.items) === key,
  );
};

/**
 * Handles mock requests, draft items, submissions, and extensions.
 *
 * @remarks
 * Draft verification waits 800 ms and uses text markers to select a result without fetching links.
 */
export const dataRequestHandlers = [
  http.put(api('/data-requests/:id/items/:itemId/draft'), async ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const body = await readBody(request, dataSubmitBody);
    if (body instanceof Response) return body;
    const req = db.dataRequests.find((r) => r.id === params.id && r.supplierId === me.id);
    const item = req?.items.find((i) => i.id === params.itemId);
    if (!req || !item) return errorResponse(404, 'NOT_FOUND');
    if (req.status !== 'OPEN') return errorResponse(409, 'REQUEST_LOCKED');
    if (req.submittedAt) return errorResponse(409, 'REQUEST_SUBMITTED');
    if (me.identifierStatus !== 'VERIFIED') return errorResponse(403, 'IDENTIFIER_VERIFICATION_REQUIRED');
    if (identityValidity(me) !== 'VALID') return errorResponse(403, 'IDENTITY_EXPIRED');
    const blocked = partnerBlocked(db, req.requesterId);
    if (blocked) return blocked;
    if (item.status === 'VERIFYING') return errorResponse(409, 'ITEM_VERIFYING');
    const value = body.value;

    const resubmitted = item.status !== 'MISSING';
    item.method = body.method;
    item.value = value;
    item.updatedAt = new Date().toISOString();
    item.reason = undefined;
    item.status = 'VERIFYING';
    if (resubmitted) item.resubmissionCount = (item.resubmissionCount ?? 0) + 1;
    const linkIssue = linkCheck(value);
    const mismatches = Boolean(linkIssue) || MISMATCH_MARKS.some((s) => value.toLocaleLowerCase().includes(s));
    const savedAt = item.updatedAt;
    // Re-read the item after the demo delay so an obsolete check cannot overwrite a newer draft.
    setTimeout(() => {
      const open = getDb().dataRequests.find((r) => r.id === req.id);
      const current = open?.status === 'OPEN' ? open.items.find((i) => i.id === item.id) : undefined;
      if (!current || current.status !== 'VERIFYING' || current.updatedAt !== savedAt) return;
      current.status = mismatches ? 'MISMATCH' : 'DONE';
      current.reason = linkIssue ?? (mismatches ? 'VALUE_MISMATCH' : undefined);
      saveDb();
    }, 800);
    saveDb();
    return HttpResponse.json(toDataRequestRow(db, req, req.requesterId));
  }),
  http.delete(api('/data-requests/:id/items/:itemId/draft'), ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const req = db.dataRequests.find((r) => r.id === params.id && r.supplierId === me.id);
    const item = req?.items.find((i) => i.id === params.itemId);
    if (!req || !item) return errorResponse(404, 'NOT_FOUND');
    if (req.status !== 'OPEN') return errorResponse(409, 'REQUEST_LOCKED');
    if (req.submittedAt) return errorResponse(409, 'REQUEST_SUBMITTED');
    if (me.identifierStatus !== 'VERIFIED') return errorResponse(403, 'IDENTIFIER_VERIFICATION_REQUIRED');
    if (identityValidity(me) !== 'VALID') return errorResponse(403, 'IDENTITY_EXPIRED');
    const blocked = partnerBlocked(db, req.requesterId);
    if (blocked) return blocked;
    if (item.required) return errorResponse(409, 'ITEM_REQUIRED');
    if (item.status === 'VERIFYING') return errorResponse(409, 'ITEM_VERIFYING');
    Object.assign(item, {
      status: 'MISSING',
      method: undefined,
      value: undefined,
      reason: undefined,
      updatedAt: undefined,
    });
    saveDb();
    return HttpResponse.json(toDataRequestRow(db, req, req.requesterId));
  }),
  http.post(api('/data-requests/:id/submit'), ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const req = db.dataRequests.find((r) => r.id === params.id && r.supplierId === me.id);
    if (!req) return errorResponse(404, 'NOT_FOUND');
    if (me.identifierStatus !== 'VERIFIED') return errorResponse(403, 'IDENTIFIER_VERIFICATION_REQUIRED');
    if (identityValidity(me) !== 'VALID') return errorResponse(403, 'IDENTITY_EXPIRED');
    const blocked = partnerBlocked(db, req.requesterId);
    if (blocked) return blocked;
    const blocker = submitBlocker(req);
    if (blocker) return errorResponse(409, blocker === 'LOCKED' ? 'REQUEST_LOCKED' : `SUBMIT_${blocker}`);
    const now = Date.now();
    if (!isBeforeDeadline(req.dueDate, now)) return errorResponse(409, 'SUBMIT_PAST_DUE');
    const at = new Date(now).toISOString();
    req.submittedAt = at;
    delete req.returned;
    closeExtension(req, at);
    for (const item of req.items) {
      item.submitted = {
        status: item.status,
        method: item.method,
        value: item.value,
        reason: item.reason,
        updatedAt: item.updatedAt,
        resubmissionCount: item.resubmissionCount,
      };
    }
    db.notifications.push({
      id: newId('noti'),
      recipientCompanyId: req.requesterId,
      kind: 'DATA_SUBMITTED',
      subjectCompanyId: me.id,
      subjectName: me.name,
      target: { type: 'SENT_DATA', id: req.id },
      read: false,
      createdAt: at,
    });
    saveDb();
    return HttpResponse.json(toDataRequestRow(db, req, req.requesterId));
  }),
  http.put(api('/data-requests/:id'), async ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const body = await readBody(request, dataRequestUpdateBody);
    if (body instanceof Response) return body;
    const req = db.dataRequests.find((r) => r.id === params.id && r.requesterId === me.id);
    if (!req) return errorResponse(404, 'NOT_FOUND');
    if (req.status !== 'OPEN') return errorResponse(409, 'REQUEST_LOCKED');
    if (req.submittedAt) return errorResponse(409, 'EDIT_SUBMITTED');
    if (me.identifierStatus !== 'VERIFIED') return errorResponse(403, 'IDENTIFIER_VERIFICATION_REQUIRED');
    if (identityValidity(me) !== 'VALID') return errorResponse(403, 'IDENTITY_EXPIRED');
    const blocked = partnerBlocked(db, req.supplierId);
    if (blocked) return blocked;
    const { dueDate } = body;
    if (dueDate !== undefined && dueDate <= req.dueDate) return errorResponse(422, 'DUE_NOT_LATER');
    if (dueDate !== undefined && extensionDateIssue(dueDate, dueBase(req.dueDate)))
      return errorResponse(422, 'DUE_OUT_OF_RANGE');
    if (dueDate === undefined && !isBeforeDeadline(req.dueDate)) return errorResponse(409, 'DUE_REQUIRED');
    const existing = new Set(req.items.map(itemKey));
    const items = body.items ?? [];
    if (req.items.length + items.length > REQUEST_ITEMS_MAX) return errorResponse(400, 'INVALID_INPUT');
    if (items.some((i) => existing.has(itemKey(i)))) return errorResponse(409, 'DUPLICATE_ITEM');
    if (items.length > 0 && openDuplicate(db, me.id, req.supplierId, [...req.items, ...items], req.id))
      return errorResponse(409, 'DUPLICATE_REQUEST');
    const at = new Date().toISOString();
    const tell = (kind: 'DATA_ITEMS_ADDED' | 'DATA_REQUEST_UPDATED', result?: string) =>
      db.notifications.push({
        id: newId('noti'),
        recipientCompanyId: req.supplierId,
        kind,
        subjectCompanyId: me.id,
        subjectName: me.name,
        result,
        target: { type: 'RECEIVED_DATA', id: req.id },
        read: false,
        createdAt: at,
      });
    for (const i of items) {
      req.items.push({
        id: newId('item'),
        name: i.sampleCode ?? i.name.trim(),
        sampleCode: i.sampleCode,
        guideUrl: i.guideUrl,
        required: i.required,
        status: 'MISSING',
      });
    }
    if (items.length > 0) tell('DATA_ITEMS_ADDED', String(items.length));
    const message = body.message === undefined ? req.message : body.message || undefined;
    if (dueDate !== undefined || message !== req.message) tell('DATA_REQUEST_UPDATED');
    req.message = message;
    if (dueDate !== undefined) {
      req.dueDate = dueDate;
      closeExtension(req, at);
    }
    saveDb();
    return HttpResponse.json(toDataRequestRow(db, req, req.supplierId));
  }),
  http.post(api('/data-requests/:id/cancel'), ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const req = db.dataRequests.find((r) => r.id === params.id && r.requesterId === me.id);
    if (!req) return errorResponse(404, 'NOT_FOUND');
    if (req.status !== 'OPEN') return errorResponse(409, 'REQUEST_LOCKED');
    if (req.submittedAt) return errorResponse(409, 'CANCEL_SUBMITTED');
    const at = new Date().toISOString();
    req.status = 'CANCELLED';
    req.cancelledAt = at;
    closeExtension(req, at);
    for (const item of req.items) {
      Object.assign(
        item,
        item.submitted ?? {
          status: 'MISSING',
          method: undefined,
          value: undefined,
          reason: undefined,
          updatedAt: undefined,
        },
      );
    }
    db.notifications.push({
      id: newId('noti'),
      recipientCompanyId: req.supplierId,
      kind: 'DATA_REQUEST_CANCELLED',
      subjectCompanyId: me.id,
      subjectName: me.name,
      target: { type: 'RECEIVED_DATA', id: req.id },
      read: false,
      createdAt: at,
    });
    saveDb();
    return HttpResponse.json(toDataRequestRow(db, req, req.supplierId));
  }),
  http.post(api('/data-requests/:id/return'), async ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const body = await readBody(request, dataReturnBody);
    if (body instanceof Response) return body;
    const req = db.dataRequests.find((r) => r.id === params.id && r.requesterId === me.id);
    if (!req) return errorResponse(404, 'NOT_FOUND');
    if (req.status !== 'OPEN') return errorResponse(409, 'REQUEST_LOCKED');
    if (requestStage(req) !== 'SUBMITTED') return errorResponse(409, 'NOT_SUBMITTED');
    if (me.identifierStatus !== 'VERIFIED') return errorResponse(403, 'IDENTIFIER_VERIFICATION_REQUIRED');
    const at = new Date().toISOString();
    req.submittedAt = undefined;
    req.returned = { reason: body.reason, at };
    db.notifications.push({
      id: newId('noti'),
      recipientCompanyId: req.supplierId,
      kind: 'DATA_RETURNED',
      subjectCompanyId: me.id,
      subjectName: me.name,
      target: { type: 'RECEIVED_DATA', id: req.id },
      read: false,
      createdAt: at,
    });
    saveDb();
    return HttpResponse.json(toDataRequestRow(db, req, req.supplierId));
  }),
  http.post(api('/data-requests/:id/extension'), async ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const body = await readBody(request, extensionRequestBody);
    if (body instanceof Response) return body;
    const req = db.dataRequests.find((r) => r.id === params.id && r.supplierId === me.id);
    if (!req) return errorResponse(404, 'NOT_FOUND');
    if (req.status !== 'OPEN') return errorResponse(409, 'REQUEST_LOCKED');
    if (me.identifierStatus !== 'VERIFIED') return errorResponse(403, 'IDENTIFIER_VERIFICATION_REQUIRED');
    if (req.submittedAt) return errorResponse(409, 'REQUEST_SUBMITTED');
    if (req.extension && req.extension.status !== 'CLOSED') return errorResponse(409, 'EXTENSION_USED');
    if (!isBeforeDeadline(req.dueDate)) return errorResponse(409, 'EXTENSION_PAST_DUE');
    const issue = extensionDateIssue(body.until, req.dueDate);
    if (issue) return errorResponse(422, `EXTENSION_DATE_${issue}`);
    req.extension = {
      until: body.until,
      reason: body.reason,
      status: 'REQUESTED',
      requestedAt: new Date().toISOString(),
    };
    db.notifications.push({
      id: newId('noti'),
      recipientCompanyId: req.requesterId,
      kind: 'EXTENSION_REQUESTED',
      subjectCompanyId: me.id,
      subjectName: me.name,
      result: body.until,
      target: { type: 'SENT_DATA', id: req.id },
      read: false,
      createdAt: req.extension.requestedAt,
    });
    saveDb();
    return HttpResponse.json(toDataRequestRow(db, req, req.requesterId));
  }),
  http.post(api('/data-requests/:id/extension/:decision'), async ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const decision = params.decision;
    if (decision !== 'approve' && decision !== 'reject') return errorResponse(404, 'NOT_FOUND');
    let rejectReason: string | undefined;
    if (decision === 'reject') {
      const body = await readBody(request, extensionRejectBody);
      if (body instanceof Response) return body;
      rejectReason = body.reason || undefined;
    }
    const req = db.dataRequests.find((r) => r.id === params.id && r.requesterId === me.id);
    if (!req) return errorResponse(404, 'NOT_FOUND');
    if (req.status !== 'OPEN') return errorResponse(409, 'REQUEST_LOCKED');
    if (req.extension?.status !== 'REQUESTED') return errorResponse(409, 'EXTENSION_NOT_REQUESTED');
    if (me.identifierStatus !== 'VERIFIED') return errorResponse(403, 'IDENTIFIER_VERIFICATION_REQUIRED');
    if (decision === 'approve' && extensionDateIssue(req.extension.until, req.dueDate))
      return errorResponse(409, 'EXTENSION_DATE_PAST');
    const at = new Date().toISOString();
    req.extension = {
      ...req.extension,
      status: decision === 'approve' ? 'APPROVED' : 'REJECTED',
      decidedAt: at,
      rejectReason,
    };
    if (decision === 'approve') req.dueDate = req.extension.until;
    db.notifications.push({
      id: newId('noti'),
      recipientCompanyId: req.supplierId,
      kind: 'EXTENSION_RESULT',
      subjectCompanyId: me.id,
      subjectName: me.name,
      result: req.extension.status,
      target: { type: 'RECEIVED_DATA', id: req.id },
      read: false,
      createdAt: at,
    });
    saveDb();
    return HttpResponse.json(toDataRequestRow(db, req, req.supplierId));
  }),
  http.get(api('/data-requests/sent'), ({ request }) => listRequests(request, 'sent')),
  http.get(api('/data-requests/received'), ({ request }) => listRequests(request, 'received')),
  http.get(api('/data-requests/:id'), ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const req = db.dataRequests.find((r) => r.id === params.id && (r.requesterId === me.id || r.supplierId === me.id));
    if (!req) return errorResponse(404, 'NOT_FOUND');
    return HttpResponse.json(toDataRequestRow(db, req, req.requesterId === me.id ? req.supplierId : req.requesterId));
  }),

  http.post(api('/data-requests/:id/approve'), ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const req = db.dataRequests.find((r) => r.id === params.id && r.requesterId === me.id);
    if (!req) return errorResponse(404, 'NOT_FOUND');
    if (req.status !== 'OPEN') return errorResponse(409, 'REQUEST_LOCKED');
    if (requestStage(req) !== 'SUBMITTED') return errorResponse(409, 'NOT_SUBMITTED');
    if (me.identifierStatus !== 'VERIFIED') return errorResponse(403, 'IDENTIFIER_VERIFICATION_REQUIRED');
    req.status = 'APPROVED';
    req.approvedAt = new Date().toISOString();
    db.notifications.push({
      id: newId('noti'),
      recipientCompanyId: req.supplierId,
      kind: 'VERIFICATION_RESULT',
      subjectCompanyId: me.id,
      subjectName: me.name,
      result: 'APPROVED',
      target: { type: 'RECEIVED_DATA', id: req.id },
      read: false,
      createdAt: req.approvedAt,
    });
    saveDb();
    return HttpResponse.json(toDataRequestRow(db, req, req.supplierId));
  }),

  http.post(api('/data-requests'), async ({ request }) => {
    const db = getDb();
    const authorized = requireMyCompany(request, db);
    if (authorized instanceof Response) return authorized;
    const body = await readBody(request, dataRequestBody);
    if (body instanceof Response) return body;
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    if (me.id !== authorized.id) return errorResponse(404, 'NOT_FOUND');
    if (me.identifierStatus !== 'VERIFIED') return errorResponse(403, 'IDENTIFIER_VERIFICATION_REQUIRED');
    if (identityValidity(me) !== 'VALID') return errorResponse(403, 'IDENTITY_EXPIRED');

    const { supplierId, items, dueDate, message } = body;
    if (extensionDateIssue(dueDate, dueBase(null))) return errorResponse(422, 'DUE_OUT_OF_RANGE');
    const list = items.map((i) => ({
      name: i.sampleCode ?? i.name,
      sampleCode: i.sampleCode,
      guideUrl: i.guideUrl,
      required: i.required,
    }));
    const supplier = db.companies.find((c) => c.id === supplierId);
    const connected = supplierId !== me.id && currentConnection(db, me.id, supplierId)?.status === 'CONNECTED';
    if (!supplier || !connected) return errorResponse(409, 'PARTNER_NOT_CONNECTED');
    const blocked = partnerBlocked(db, supplierId);
    if (blocked) return blocked;
    if (openDuplicate(db, me.id, supplierId, list)) return errorResponse(409, 'DUPLICATE_REQUEST');

    const created: MockDataRequest = {
      id: newId('dr'),
      requesterId: me.id,
      supplierId,
      dueDate,
      message: message?.trim() || undefined,
      createdAt: new Date().toISOString(),
      status: 'OPEN',
      items: list.map((i) => ({
        id: newId('item'),
        name: i.name,
        sampleCode: i.sampleCode,
        guideUrl: i.guideUrl,
        required: i.required,
        status: 'MISSING',
      })),
    };
    db.dataRequests.push(created);
    db.notifications.push({
      id: newId('noti'),
      recipientCompanyId: supplierId,
      kind: 'DATA_REQUEST_RECEIVED',
      subjectCompanyId: me.id,
      subjectName: me.name,
      target: { type: 'RECEIVED_DATA', id: created.id },
      read: false,
      createdAt: created.createdAt,
    });
    saveDb();
    return HttpResponse.json(toDataRequestRow(db, created, supplierId), { status: 201 });
  }),
];
