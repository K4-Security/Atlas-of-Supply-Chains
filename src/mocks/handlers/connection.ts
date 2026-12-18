import { http, HttpResponse } from 'msw/http';

import { connectionAcceptBody, connectionCreateBody, connectionDeclineBody, connectionResubmitBody } from '../schemas';
import { REJECTION_REASON, type Disclosure } from '@/constants/connection';
import { TUTORIAL_PARTNER } from '@/constants/demo';
import { inPeriod } from '@/shared/lib/inPeriod';

import { getDb, newId, saveDb } from '../db';
import type { MockCompany, MockConnection, MockDb } from '../types';
import { cancelOpenRequests } from './dataRequest';
import { anyOf, compareIds, matchesText, paginate, readListParams } from './list';
import {
  api,
  connectBlocked,
  currentConnection,
  errorResponse,
  partnerRelationOf,
  readBody,
  requireMyCompany,
  toCompanyRef,
} from './utils';

/** Shapes a connection from the caller's perspective. Returns null when the other company cannot be resolved. */
export const toConnectionRow = (db: MockDb, conn: MockConnection, meId: string) => {
  const otherId = conn.requesterId === meId ? conn.receiverId : conn.requesterId;
  const other = db.companies.find((c) => c.id === otherId);
  if (!other) return null;
  return {
    id: conn.id,
    company: toCompanyRef(other),
    type: conn.type ?? null,
    message: conn.message ?? null,
    createdAt: conn.createdAt,
    status: conn.status,
    decidedAt: conn.decidedAt ?? null,
    decision: conn.decision ? { ...conn.decision, message: conn.decision.message ?? null } : null,
    otherType: conn.otherType ?? null,
    resubmissionCount: conn.resubmissionCount ?? 0,
    route: conn.origin === 'INVITE' ? ('INVITE' as const) : ('REQUEST' as const),
    partnerRelation: partnerRelationOf(db, meId, otherId),
    direction: conn.requesterId === meId ? ('SENT' as const) : ('RECEIVED' as const),
    disconnected: conn.disconnectedAt ? { at: conn.disconnectedAt, byUs: conn.disconnectedBy === meId } : null,
    canRevise:
      conn.requesterId === meId &&
      conn.status === 'REJECTED' &&
      conn.decision?.kind === 'NEEDS_INFO' &&
      !conn.disconnectedAt &&
      currentConnection(db, conn.requesterId, conn.receiverId)?.id === conn.id,
    canRequestAgain:
      conn.requesterId === meId &&
      conn.status === 'REJECTED' &&
      (conn.decision?.kind !== 'NEEDS_INFO' || Boolean(conn.disconnectedAt)) &&
      currentConnection(db, conn.requesterId, conn.receiverId)?.id === conn.id,
  };
};

const disclosureMissing = (company: MockCompany, value: Disclosure | undefined) =>
  !company.disclosure && !value ? errorResponse(400, 'DISCLOSURE_REQUIRED') : null;

const chooseDisclosure = (company: MockCompany, value: Disclosure | undefined) => {
  if (value && !company.disclosure) company.disclosure = value;
};

const newestFirst = <T extends { id: string; createdAt: string }>(rows: T[]) =>
  rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || compareIds(a.id, b.id));

const hasActive = (db: MockDb, a: string, b: string, except?: string) =>
  db.connections.some(
    (c) =>
      c.id !== except &&
      c.status !== 'REJECTED' &&
      ((c.requesterId === a && c.receiverId === b) || (c.requesterId === b && c.receiverId === a)),
  );

const notifyResult = (
  db: MockDb,
  conn: MockConnection,
  subjectId: string,
  recipientId: string,
  kind: 'CONNECTION_RESULT' | 'CONNECTION_ENDED',
  result: string,
  at: string,
) =>
  db.notifications.push({
    id: newId('noti'),
    recipientCompanyId: recipientId,
    kind,
    subjectCompanyId: subjectId,
    subjectName: db.companies.find((c) => c.id === subjectId)?.name,
    result,
    target:
      conn.origin === 'INVITE'
        ? { type: 'PARTNER', id: subjectId }
        : { type: conn.requesterId === recipientId ? 'SENT_CONNECTION' : 'RECEIVED_CONNECTION', id: conn.id },
    read: false,
    createdAt: at,
  });

/** Mock connection routes that share state with company search, requests, and chat. */
// The guide's connect step is open until the company's first connection; after that the partner answers like anyone else.
const onGuideConnectStep = (db: MockDb, companyId: string) =>
  !db.connections.some(
    (c) =>
      (c.requesterId === companyId || c.receiverId === companyId) &&
      (c.status === 'CONNECTED' || Boolean(c.disconnectedAt)),
  );

export const connectionHandlers = [
  http.post(api('/connections'), async ({ request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const body = await readBody(request, connectionCreateBody);
    if (body instanceof Response) return body;
    const target = db.companies.find((c) => c.id === body.companyId);
    if (!target || target.id === me.id) return errorResponse(409, 'COMPANY_NOT_REQUESTABLE');
    const blocked = connectBlocked(me, target);
    if (blocked) return blocked;
    if (hasActive(db, me.id, target.id)) return errorResponse(409, 'REQUEST_EXISTS');
    const missing = disclosureMissing(me, body.disclosure);
    if (missing) return missing;
    chooseDisclosure(me, body.disclosure);
    const conn: MockConnection = {
      id: newId('conn'),
      requesterId: me.id,
      receiverId: target.id,
      status: 'REQUESTED',
      type: body.type,
      otherType: body.otherType || undefined,
      message: body.message || undefined,
      resubmissionCount: 0,
      createdAt: new Date().toISOString(),
    };
    db.connections.push(conn);
    if (target.id === TUTORIAL_PARTNER.id && onGuideConnectStep(db, me.id)) {
      // TODO(demo): Demo-only auto-accept for the guide partner; the Go API has none.
      conn.status = 'CONNECTED';
      conn.decidedAt = conn.createdAt;
      chooseDisclosure(target, 'ALLOW');
      notifyResult(db, conn, target.id, me.id, 'CONNECTION_RESULT', 'CONNECTED', conn.decidedAt);
    } else {
      db.notifications.push({
        id: newId('noti'),
        recipientCompanyId: target.id,
        kind: 'CONNECTION_REQUEST_RECEIVED',
        subjectCompanyId: me.id,
        subjectName: me.name,
        target: { type: 'RECEIVED_CONNECTION', id: conn.id },
        read: false,
        createdAt: conn.createdAt,
      });
    }
    saveDb();
    return HttpResponse.json(toConnectionRow(db, conn, me.id), { status: 201 });
  }),
  http.post(api('/connections/:id/accept'), async ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const raw = (await request.text()).trim();
    let json: unknown = {};
    try {
      if (raw) json = JSON.parse(raw);
    } catch {
      return errorResponse(400, 'INVALID_INPUT');
    }
    const body = connectionAcceptBody.safeParse(json);
    if (!body.success) return errorResponse(400, 'INVALID_INPUT');
    const conn = db.connections.find((c) => c.id === params.id && c.receiverId === me.id);
    if (!conn) return errorResponse(404, 'NOT_FOUND');
    if (conn.status !== 'REQUESTED') return errorResponse(409, 'REQUEST_ALREADY_DECIDED');
    const blocked = connectBlocked(
      me,
      db.companies.find((c) => c.id === conn.requesterId),
    );
    if (blocked) return blocked;
    const missing = disclosureMissing(me, body.data.disclosure);
    if (missing) return missing;
    conn.status = 'CONNECTED';
    conn.decidedAt = new Date().toISOString();
    delete conn.decision;
    chooseDisclosure(me, body.data.disclosure);
    notifyResult(db, conn, me.id, conn.requesterId, 'CONNECTION_RESULT', 'CONNECTED', conn.decidedAt);
    saveDb();
    return HttpResponse.json(toConnectionRow(db, conn, me.id));
  }),
  http.post(api('/connections/:id/reject'), async ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const body = await readBody(request, connectionDeclineBody);
    if (body instanceof Response) return body;
    const conn = db.connections.find((c) => c.id === params.id && c.receiverId === me.id);
    if (!conn) return errorResponse(404, 'NOT_FOUND');
    if (conn.status !== 'REQUESTED') return errorResponse(409, 'REQUEST_ALREADY_DECIDED');
    if (me.identifierStatus !== 'VERIFIED') return errorResponse(403, 'IDENTIFIER_VERIFICATION_REQUIRED');
    if (!(REJECTION_REASON[body.kind] as readonly string[]).includes(body.reason))
      return errorResponse(400, 'INVALID_INPUT');
    conn.status = 'REJECTED';
    conn.decidedAt = new Date().toISOString();
    conn.decision = { kind: body.kind, reason: body.reason, message: body.message || undefined };
    notifyResult(db, conn, me.id, conn.requesterId, 'CONNECTION_RESULT', body.kind, conn.decidedAt);
    saveDb();
    return HttpResponse.json(toConnectionRow(db, conn, me.id));
  }),
  http.post(api('/connections/:id/disconnect'), ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const conn = db.connections.find((c) => c.id === params.id && (c.requesterId === me.id || c.receiverId === me.id));
    if (!conn) return errorResponse(404, 'NOT_FOUND');
    if (conn.status !== 'CONNECTED') return errorResponse(409, 'NOT_CONNECTED');
    const at = new Date().toISOString();
    conn.status = 'REJECTED';
    conn.disconnectedAt = at;
    conn.disconnectedBy = me.id;
    cancelOpenRequests(db, conn.requesterId, conn.receiverId, at);
    const otherId = conn.requesterId === me.id ? conn.receiverId : conn.requesterId;
    notifyResult(db, conn, me.id, otherId, 'CONNECTION_ENDED', 'DISCONNECTED', at);
    saveDb();
    return HttpResponse.json(toConnectionRow(db, conn, me.id));
  }),
  http.delete(api('/connections/:id'), ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const conn = db.connections.find((c) => c.id === params.id && c.requesterId === me.id);
    if (!conn) return errorResponse(404, 'NOT_FOUND');
    if (conn.status !== 'REQUESTED') return errorResponse(409, 'REQUEST_ALREADY_DECIDED');
    db.connections = db.connections.filter((c) => c.id !== conn.id);
    for (const n of db.notifications) if (n.target?.id === conn.id) delete n.target;
    db.notifications.push({
      id: newId('noti'),
      recipientCompanyId: conn.receiverId,
      kind: 'CONNECTION_ENDED',
      subjectCompanyId: me.id,
      subjectName: me.name,
      result: 'REQUEST_WITHDRAWN',
      target: { type: 'COMPANY', id: me.id },
      read: false,
      createdAt: new Date().toISOString(),
    });
    saveDb();
    return new HttpResponse(null, { status: 204 });
  }),
  http.post(api('/connections/:id/resubmit'), async ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const body = await readBody(request, connectionResubmitBody);
    if (body instanceof Response) return body;
    const conn = db.connections.find((c) => c.id === params.id && c.requesterId === me.id);
    if (!conn) return errorResponse(404, 'NOT_FOUND');
    if (conn.status !== 'REJECTED' || conn.decision?.kind !== 'NEEDS_INFO' || conn.disconnectedAt)
      return errorResponse(409, 'RESUBMISSION_NOT_ALLOWED');
    const blocked = connectBlocked(
      me,
      db.companies.find((c) => c.id === conn.receiverId),
    );
    if (blocked) return blocked;
    if (
      currentConnection(db, conn.requesterId, conn.receiverId)?.id !== conn.id ||
      hasActive(db, conn.requesterId, conn.receiverId, conn.id)
    )
      return errorResponse(409, 'REQUEST_EXISTS');
    conn.status = 'REQUESTED';
    conn.type = body.type;
    conn.otherType = body.otherType || undefined;
    conn.message = body.message || undefined;
    conn.createdAt = new Date().toISOString();
    conn.decidedAt = undefined;
    conn.decision = undefined;
    conn.resubmissionCount = (conn.resubmissionCount ?? 0) + 1;
    db.notifications.push({
      id: newId('noti'),
      recipientCompanyId: conn.receiverId,
      kind: 'CONNECTION_REQUEST_RECEIVED',
      subjectCompanyId: me.id,
      subjectName: me.name,
      target: { type: 'RECEIVED_CONNECTION', id: conn.id },
      read: false,
      createdAt: conn.createdAt,
    });
    saveDb();
    return HttpResponse.json(toConnectionRow(db, conn, me.id));
  }),
  http.get(api('/connections/sent'), ({ request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const p = readListParams(request);
    const rows = newestFirst(
      db.connections
        .filter((c) => c.requesterId === me.id && c.origin !== 'INVITE')
        .map((c) => toConnectionRow(db, c, me.id))
        .filter((r) => r !== null),
    ).filter(
      (r) =>
        matchesText(p.q, r.company.name, r.company.did, r.message) &&
        anyOf(p.list('type'), (v) => r.type === v) &&
        anyOf(p.list('company'), (v) => r.company.id === v) &&
        anyOf(p.list('period'), (v) => inPeriod(r.createdAt, v)),
    );
    return HttpResponse.json(
      paginate(rows, p, {
        getId: (r) => r.id,
        defaultTab: 'all',
        tabs: {
          all: () => true,
          REQUESTED: (r) => r.status === 'REQUESTED',
          CONNECTED: (r) => r.status === 'CONNECTED',
          REJECTED: (r) => r.status === 'REJECTED',
        },
      }),
    );
  }),

  http.get(api('/connections/received'), ({ request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const p = readListParams(request);
    const rows = newestFirst(
      db.connections
        .filter((c) => c.receiverId === me.id && c.origin !== 'INVITE')
        .map((c) => toConnectionRow(db, c, me.id))
        .filter((r) => r !== null),
    ).filter(
      (r) =>
        matchesText(p.q, r.company.name, r.company.did, r.message) &&
        anyOf(p.list('type'), (v) => r.type === v) &&
        anyOf(p.list('company'), (v) => r.company.id === v) &&
        anyOf(p.list('period'), (v) => inPeriod(r.createdAt, v)),
    );
    const pending = (r: (typeof rows)[number]) => r.status === 'REQUESTED';
    return HttpResponse.json(
      paginate(rows, p, { getId: (r) => r.id, defaultTab: 'done', tabs: { done: (r) => !pending(r), pending } }),
    );
  }),
  http.get(api('/connections/:id'), ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const conn = db.connections.find((c) => c.id === params.id && (c.requesterId === me.id || c.receiverId === me.id));
    const row = conn && toConnectionRow(db, conn, me.id);
    return row ? HttpResponse.json(row) : errorResponse(404, 'NOT_FOUND');
  }),
];
