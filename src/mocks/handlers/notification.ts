import { http, HttpResponse } from 'msw/http';

import { EXPIRY_SOON_DAYS, IDENTIFIER_ITEM } from '@/constants/identifier';

import { getDb, newId, saveDb } from '../db';
import type { MockCompany, MockDb, MockNotification } from '../types';
import { paginate, readListParams } from './list';
import {
  api,
  companyName,
  currentConnection,
  errorResponse,
  getSessionCompany,
  identityValidity,
  itemResult,
} from './utils';

const SOON_MS = EXPIRY_SOON_DAYS * 86_400_000;
export const NOTIFICATION_PAGE_SIZE = 20;

const addExpiryNotices = (db: MockDb, company: MockCompany) => {
  for (const item of IDENTIFIER_ITEM) {
    const expiresAt = company.identifierItems[item].expiresAt;
    if (!expiresAt) continue;
    const result = itemResult(company, item);
    const stage =
      result === 'EXPIRED'
        ? 'EXPIRED'
        : result === 'PASSED' && Date.parse(expiresAt) - Date.now() < SOON_MS
          ? 'SOON'
          : null;
    if (!stage) continue;
    const code = `${item}_${stage}`;
    const since = Date.parse(expiresAt) - (stage === 'SOON' ? SOON_MS : 0);
    if (
      db.notifications.some(
        (n) =>
          n.recipientCompanyId === company.id &&
          n.kind === 'IDENTITY_EXPIRING' &&
          n.result === code &&
          Date.parse(n.createdAt) >= since,
      )
    )
      continue;
    db.notifications.push({
      id: newId('noti'),
      recipientCompanyId: company.id,
      kind: 'IDENTITY_EXPIRING',
      subjectCompanyId: company.id,
      result: code,
      target: { type: 'IDENTIFIER_CHECK', id: '' },
      read: false,
      createdAt: new Date().toISOString(),
    });
    saveDb();
  }
};

const addRenewNotices = (db: MockDb, company: MockCompany) => {
  if (company.identifierStatus !== 'VERIFIED' || identityValidity(company) === 'VALID') return;
  for (const conn of db.connections.filter((c) => c.receiverId === company.id && c.status === 'REQUESTED')) {
    const told = db.notifications.some(
      (n) =>
        n.recipientCompanyId === company.id &&
        n.kind === 'IDENTITY_RENEW_REQUIRED' &&
        n.subjectCompanyId === conn.requesterId &&
        n.createdAt >= conn.createdAt,
    );
    if (told) continue;
    db.notifications.push({
      id: newId('noti'),
      recipientCompanyId: company.id,
      kind: 'IDENTITY_RENEW_REQUIRED',
      subjectCompanyId: conn.requesterId,
      subjectName: companyName(db, conn.requesterId) ?? undefined,
      target: { type: 'IDENTIFIER_CHECK', id: '' },
      read: false,
      createdAt: new Date().toISOString(),
    });
    saveDb();
  }
};

const todoKey = (n: MockNotification) => {
  const group: Partial<Record<MockNotification['kind'], string>> = {
    DATA_REQUEST_RECEIVED: 'SUBMIT',
    DATA_ITEMS_ADDED: 'SUBMIT',
    DATA_RETURNED: 'SUBMIT',
  };
  const id =
    n.kind === 'IDENTITY_EXPIRING'
      ? n.result?.split('_')[0]
      : n.kind === 'IDENTITY_RENEW_REQUIRED' || n.kind === 'IDENTIFIER_RECHECK_NOTICE'
        ? n.subjectCompanyId
        : n.kind === 'IDENTIFIER_RESULT'
          ? ''
          : n.target?.id;
  return `${group[n.kind] ?? n.kind}:${id ?? ''}`;
};

const actionRequired = (db: MockDb, n: MockNotification) => {
  const t = n.target;
  if (!t) return false;
  const req = db.dataRequests.find((r) => r.id === t.id);
  switch (n.kind) {
    case 'CONNECTION_REQUEST_RECEIVED':
      return db.connections.find((c) => c.id === t.id)?.status === 'REQUESTED';
    case 'CONNECTION_RESULT': {
      const conn = db.connections.find((c) => c.id === t.id);
      return (
        n.result === 'NEEDS_INFO' &&
        conn?.requesterId === n.recipientCompanyId &&
        conn.status === 'REJECTED' &&
        conn.decision?.kind === 'NEEDS_INFO' &&
        !conn.disconnectedAt &&
        currentConnection(db, conn.requesterId, conn.receiverId)?.id === conn.id
      );
    }
    case 'IDENTIFIER_RESULT':
      return (
        n.result === 'FAILED' && db.companies.find((c) => c.id === n.recipientCompanyId)?.identifierStatus === 'FAILED'
      );
    case 'DATA_REQUEST_RECEIVED':
    case 'DATA_ITEMS_ADDED':
    case 'DATA_RETURNED':
      return req?.status === 'OPEN' && !req.submittedAt;
    case 'DATA_SUBMITTED':
      return req?.status === 'OPEN' && Boolean(req.submittedAt);
    case 'EXTENSION_REQUESTED':
      return req?.status === 'OPEN' && req.extension?.status === 'REQUESTED';
    case 'IDENTITY_EXPIRING':
    case 'IDENTIFIER_RECHECK_NOTICE':
    case 'IDENTITY_RENEW_REQUIRED': {
      const company = db.companies.find((c) => c.id === n.recipientCompanyId);
      if (!company) return false;
      if (n.kind !== 'IDENTITY_EXPIRING') return identityValidity(company) !== 'VALID';
      const item = IDENTIFIER_ITEM.find((k) => n.result?.startsWith(`${k}_`));
      const expiresAt = item && company.identifierItems[item].expiresAt;
      return Boolean(expiresAt && Date.parse(expiresAt) - Date.now() < SOON_MS);
    }
    default:
      return false;
  }
};

/** Stores the due expiry notices of every company, as the Go API's background worker does. */
export const settleDueNotices = (db: MockDb) => {
  for (const company of db.companies) {
    addExpiryNotices(db, company);
    addRenewNotices(db, company);
  }
};

/** Mock notification routes. Badge totals cover all matching notifications across pages. */
export const notificationHandlers = [
  http.get(api('/notifications'), ({ request }) => {
    const db = getDb();
    const company = getSessionCompany(request, db);
    if (!company) return errorResponse(401, 'UNAUTHENTICATED');
    const todos = new Set<string>();
    const firstTodo = (n: MockNotification) => {
      if (!actionRequired(db, n) || todos.has(todoKey(n))) return false;
      todos.add(todoKey(n));
      return true;
    };
    const items = db.notifications
      .filter((n) => n.recipientCompanyId === company.id)
      .reverse() // The later of two notices with the same time comes first.
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((n) => {
        const itemId = n.target?.itemId;
        const item = itemId
          ? db.dataRequests.find((r) => r.id === n.target?.id)?.items.find((i) => i.id === itemId)
          : undefined;
        return {
          id: n.id,
          kind: n.kind,
          subjectName: companyName(db, n.subjectCompanyId, n.subjectName),
          result: n.result ?? null,
          itemName: item?.name ?? null,
          itemCode: item?.sampleCode ?? null,
          target: n.target ? { type: n.target.type, id: n.target.id, itemId: n.target.itemId ?? null } : null,
          actionRequired: firstTodo(n),
          read: n.read,
          createdAt: n.createdAt,
        };
      });
    const unreadCount = items.filter((n) => !n.read).length;
    const actionCount = items.filter((n) => n.actionRequired).length;
    const page = paginate(items, readListParams(request, NOTIFICATION_PAGE_SIZE), { getId: (n) => n.id });
    return HttpResponse.json({ ...page, unreadCount, actionCount });
  }),

  http.post(api('/notifications/read-all'), ({ request }) => {
    const db = getDb();
    const company = getSessionCompany(request, db);
    if (!company) return errorResponse(401, 'UNAUTHENTICATED');
    let updated = 0;
    for (const n of db.notifications) {
      if (n.recipientCompanyId !== company.id || n.read) continue;
      n.read = true;
      updated++;
    }
    saveDb();
    return HttpResponse.json({ updated });
  }),

  http.post(api('/notifications/:id/read'), ({ params, request }) => {
    const db = getDb();
    const company = getSessionCompany(request, db);
    if (!company) return errorResponse(401, 'UNAUTHENTICATED');
    const notification = db.notifications.find((n) => n.id === params.id && n.recipientCompanyId === company.id);
    if (!notification) return errorResponse(404, 'NOT_FOUND');
    notification.read = true;
    saveDb();
    return new HttpResponse(null, { status: 204 });
  }),
];
