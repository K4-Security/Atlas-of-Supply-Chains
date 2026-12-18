import { http, HttpResponse } from 'msw/http';

import {
  ACTIVE_IDENTIFIER_ITEMS,
  EXPIRY_SOON_DAYS,
  IDENTIFIER_ITEM,
  type IdentifierItem,
  type IdentifierTrigger,
} from '@/constants/identifier';
import { IDENTIFIER_FORMAT } from '@/schema/identifier';

import { getDb, newId, saveDb } from '../db';
import type { MockCompany, MockDb } from '../types';
import {
  credentialLei,
  demoVleiReason,
  identifierCheckBody,
  identifierItemBody,
  identifierRecheckBody,
  isValidLei,
  vleiCheckBody,
  vleiSaveBody,
} from '../schemas';

import {
  api,
  errorResponse,
  getSessionCompany,
  identityValidity,
  itemResult,
  readBody,
  readCredentialBody,
} from './utils';

// TODO(demo): Demo-only rule: a value containing 'fail' does not verify; production uses GLEIF and DID resolvers.
const FAIL_MARK = 'fail';
const FAIL_REASON: Record<IdentifierItem, string> = {
  LEI: 'LEI_NOT_FOUND',
  DID: 'DID_NOT_RESOLVED',
  GLN: 'GLN_NOT_FOUND',
  VLEI: 'VLEI_INVALID_FORMAT',
};
const IDENTIFIER_KEY = { LEI: 'lei', DID: 'did', GLN: 'gln', VLEI: 'vlei' } as const satisfies Record<
  IdentifierItem,
  string
>;

const isFailValue = (value: string) => value.toLowerCase().includes(FAIL_MARK);

export const identifierValue = (company: MockCompany, item: IdentifierItem) =>
  company.identifiers[IDENTIFIER_KEY[item]];

// TODO(demo): Demo-only fixed 365-day validity; production takes the validity from the issuer.
const VALID_FOR_MS = 365 * 86_400_000;

/** Updates the selected items and adds a history entry in memory so clients can poll a pending run.
 * A later request settles the run after roughly one to two seconds. */
export const startIdentifierCheck = (
  company: MockCompany,
  items: readonly IdentifierItem[],
  trigger: IdentifierTrigger,
) => {
  for (const item of items) {
    const until = company.identifierItems[item].expiresAt;
    const soon = Boolean(until) && Date.parse(until!) - Date.now() < EXPIRY_SOON_DAYS * 86_400_000;
    const renew = trigger === 'EDIT' || soon;
    const expiresAt = renew ? undefined : company.identifierItems[item].expiresAt;
    company.identifierItems[item] = identifierValue(company, item)
      ? { result: 'VERIFYING', expiresAt }
      : { result: 'NOT_ENTERED' };
  }
  company.identifierStatus = 'VERIFYING';
  company.identifierSettleAt = Date.now() + 1000 + Math.round(Math.random() * 1000);
  company.identifierHistory.push({
    id: newId('identifier'),
    trigger,
    items: items.filter((item) => identifierValue(company, item)),
    status: 'VERIFYING',
    failed: [],
    requestedAt: new Date().toISOString(),
  });
};

const notify = (
  db: MockDb,
  recipientCompanyId: string,
  kind: 'IDENTIFIER_RESULT' | 'INVITED_SUPPLIER_IDENTIFIER_RESULT',
  company: MockCompany,
) => {
  if (company.identifierStatus !== 'VERIFIED' && company.identifierStatus !== 'FAILED') return;
  if (company.identifierStatus === 'VERIFIED' && identityValidity(company) !== 'VALID') return;
  db.notifications.push({
    id: newId('noti'),
    recipientCompanyId,
    kind,
    subjectCompanyId: company.id,
    subjectName: company.name,
    result: company.identifierStatus,
    target:
      kind === 'IDENTIFIER_RESULT'
        ? { type: 'IDENTIFIER_CHECK', id: company.identifierHistory.at(-1)?.id ?? '' }
        : { type: 'PARTNER', id: company.id },
    read: false,
    createdAt: new Date().toISOString(),
  });
};

/** Returns a mock sign-up error for an invalid LEI or a DID/GLN containing `fail`, otherwise null. */
export const identifierBlocked = (body: { lei?: string; did?: string; gln?: string }) =>
  (body.lei && !isValidLei(body.lei)) || [body.did, body.gln].some((v) => v && isFailValue(v))
    ? errorResponse(422, 'IDENTIFIER_NOT_VERIFIED')
    : null;

/** Looks up the owner of a matching identifier in the in-memory fixtures. Returns null for unknown values. */
export const identifierName = (db: MockDb, value: string) =>
  db.companies.find((c) => IDENTIFIER_ITEM.some((item) => identifierValue(c, item) === value.trim()))?.name ?? null;

// Use deterministic rejection markers so the demo can exercise failed checks without an external registry.
const verdict = (company: MockCompany, item: IdentifierItem): string | null => {
  if (item === 'VLEI')
    return company.vlei ? demoVleiReason(company.vlei.credential, company.identifiers.lei) : FAIL_REASON.VLEI;
  const value = identifierValue(company, item) ?? '';
  return isFailValue(value) && (item !== 'LEI' || !isValidLei(value)) ? FAIL_REASON[item] : null;
};

const statusOf = (company: MockCompany) => {
  const results = IDENTIFIER_ITEM.map((item) => company.identifierItems[item].result);
  return results.includes('FAILED')
    ? ('FAILED' as const)
    : results.includes('PASSED')
      ? ('VERIFIED' as const)
      : ('UNREGISTERED' as const);
};

/** Applies a due mock result, updates history and emits notifications. Returns true when the pending run settled. */
export const settleIdentifiers = (db: MockDb, company: MockCompany): boolean => {
  if (
    company.identifierStatus !== 'VERIFYING' ||
    !company.identifierSettleAt ||
    Date.now() < company.identifierSettleAt
  )
    return false;

  for (const item of IDENTIFIER_ITEM) {
    if (company.identifierItems[item].result !== 'VERIFYING') continue;
    const expiresAt = company.identifierItems[item].expiresAt ?? new Date(Date.now() + VALID_FOR_MS).toISOString();
    const reason = verdict(company, item);
    company.identifierItems[item] = reason ? { result: 'FAILED', reason } : { result: 'PASSED', expiresAt };
  }
  company.identifierStatus = statusOf(company);
  delete company.identifierSettleAt;
  const run = company.identifierHistory.findLast((r) => r.status === 'VERIFYING');
  if (run) {
    const checked = run.items;
    run.status = checked.some((item) => company.identifierItems[item].result === 'FAILED') ? 'FAILED' : 'VERIFIED';
    run.failed = checked.flatMap((item) => {
      const state = company.identifierItems[item];
      return state.result === 'FAILED' ? [{ item, reason: state.reason ?? 'UNKNOWN' }] : [];
    });
    run.settledAt = new Date().toISOString();
  }

  notify(db, company.id, 'IDENTIFIER_RESULT', company);
  tellInviter(db, company);
  return true;
};

const tellInviter = (db: MockDb, company: MockCompany) => {
  const inviter = db.companies.find((c) => c.id === company.invitedByCompanyId);
  if (inviter) notify(db, inviter.id, 'INVITED_SUPPLIER_IDENTIFIER_RESULT', company);
  autoConnect(db, inviter, company);
  for (const invited of db.companies.filter((c) => c.invitedByCompanyId === company.id))
    autoConnect(db, company, invited);
};

const autoConnect = (db: MockDb, inviter: MockCompany | undefined, company: MockCompany) => {
  if (!inviter || identityValidity(inviter) !== 'VALID' || identityValidity(company) !== 'VALID') return;
  const pair = [inviter.id, company.id];
  if (db.connections.some((c) => pair.includes(c.requesterId) && pair.includes(c.receiverId))) return;
  const at = new Date().toISOString();
  db.connections.push({
    id: newId('conn'),
    requesterId: inviter.id,
    receiverId: company.id,
    status: 'CONNECTED',
    type: 'SUPPLY_PARTNER',
    origin: 'INVITE',
    createdAt: at,
  });
  for (const [recipient, subject] of [
    [company, inviter],
    [inviter, company],
  ] as const)
    db.notifications.push({
      id: newId('noti'),
      recipientCompanyId: recipient.id,
      kind: 'CONNECTION_RESULT',
      subjectCompanyId: subject.id,
      subjectName: subject.name,
      result: 'INVITE_CONNECTED',
      target: { type: 'PARTNER', id: subject.id },
      read: false,
      createdAt: at,
    });
};

/** Sign-up saves the entered identifiers UNVERIFIED and starts no check; the company verifies them later (Go: CreateAccount). */
export const settleNewCompany = (_db: MockDb, company: MockCompany) => {
  for (const item of IDENTIFIER_ITEM)
    if (identifierValue(company, item)) company.identifierItems[item] = { result: 'UNVERIFIED' };
  company.identifierStatus = statusOf(company);
};

/** Recomputes the status after an item is removed or saved UNVERIFIED, and tells the inviter when the outcome changed. */
const afterChange = (db: MockDb, company: MockCompany, change: () => void) => {
  const before = company.identifierStatus;
  const wasValid = identityValidity(company) === 'VALID';
  change();
  company.identifierStatus = statusOf(company);
  if (before !== company.identifierStatus || (!wasValid && identityValidity(company) === 'VALID'))
    tellInviter(db, company);
};

const toIdentifierResult = (db: MockDb, company: MockCompany) => {
  const auto = db.connections.find((c) => c.origin === 'INVITE' && c.receiverId === company.id);
  const partner = auto && db.companies.find((c) => c.id === auto.requesterId);
  return {
    status: company.identifierStatus,
    validity: identityValidity(company),
    items: IDENTIFIER_ITEM.map((item) => ({
      item,
      value: identifierValue(company, item) ?? null,
      result: itemResult(company, item),
      reason: company.identifierItems[item].reason ?? null,
      expiresAt: company.identifierItems[item].expiresAt ?? null,
      fileName: item === 'VLEI' ? (company.vlei?.fileName ?? null) : null,
    })),
    autoConnection: partner ? { companyId: partner.id, companyName: partner.name } : null,
    history: [...company.identifierHistory].reverse().map((run) => ({
      id: run.id,
      trigger: run.trigger,
      items: run.items,
      status: run.status,
      failed: run.failed,
      requestedAt: run.requestedAt,
      settledAt: run.settledAt ?? null,
    })),
  };
};

/** Advances due mock checks on incoming requests so polling can observe completed runs. */
export const settleDueIdentifiers = (db: MockDb) => {
  let changed = false;
  for (const company of db.companies) changed = settleIdentifiers(db, company) || changed;
  if (changed) saveDb();
};

const isIdentifierItem = (value: unknown): value is IdentifierItem =>
  (ACTIVE_IDENTIFIER_ITEMS as readonly unknown[]).includes(value);

const myCompany = (request: Request, db: MockDb) =>
  getSessionCompany(request, db) ?? errorResponse(401, 'UNAUTHENTICATED');

/**
 * Handles mock identifier prechecks, uploads, and verification.
 *
 * @remarks
 * The credential precheck waits 500 ms. Verification uses deterministic fixture rules without rate limiting.
 */
export const identifierHandlers = [
  http.post(api('/identifiers/validate'), async ({ request }) => {
    const body = await readBody(request, identifierCheckBody);
    if (body instanceof Response) return body;
    const { item, value } = body;
    const reason =
      item === 'LEI'
        ? isValidLei(value)
          ? null
          : 'LEI_INVALID_FORMAT'
        : isFailValue(value)
          ? FAIL_REASON[item]
          : null;
    return HttpResponse.json({ result: reason ? 'FAILED' : 'PASSED', reason });
  }),

  http.post(api('/identifiers/vlei/validate'), async ({ request }) => {
    const body = await readCredentialBody(request, vleiCheckBody, 'lei');
    if (body instanceof Response) return body;
    // Keep the credential check pending long enough to demonstrate the loading state.
    await new Promise((resolve) => setTimeout(resolve, 500));
    const reason = demoVleiReason(body.credential, body.lei);
    return HttpResponse.json({ result: reason ? 'FAILED' : 'PASSED', reason });
  }),

  http.get(api('/companies/me/identifiers'), ({ request }) => {
    const db = getDb();
    const company = myCompany(request, db);
    if (company instanceof Response) return company;
    if (settleIdentifiers(db, company)) saveDb();
    return HttpResponse.json(toIdentifierResult(db, company));
  }),

  // Saves a value that passed the format check as UNVERIFIED; it starts no check (see recheck). The same value changes nothing.
  http.put(api('/companies/me/identifiers/items/:item'), async ({ params, request }) => {
    const db = getDb();
    const company = myCompany(request, db);
    if (company instanceof Response) return company;
    if (!isIdentifierItem(params.item)) return errorResponse(400, 'INVALID_INPUT');
    const item = params.item;
    if (item === 'VLEI') return putVlei(request, db, company);

    const body = await readBody(request, identifierItemBody);
    if (body instanceof Response) return body;
    // Same input formats as the Go API and the form (IDENTIFIER_FORMAT).
    const value = item === 'LEI' ? body.value.toUpperCase() : body.value;
    if (!(IDENTIFIER_FORMAT[item]?.test(value) ?? true)) return errorResponse(400, 'INVALID_INPUT');
    if (company.identifierStatus === 'VERIFYING') return errorResponse(409, 'IDENTIFIER_CHECK_IN_PROGRESS');

    if (identifierValue(company, item) !== value) {
      afterChange(db, company, () => {
        company.identifiers[IDENTIFIER_KEY[item]] = value;
        company.identifierItems[item] = { result: 'UNVERIFIED' };
        // A vLEI credential proves the LEI, so a changed LEI leaves the stored credential to verify again.
        if (item === 'LEI' && company.vlei) company.identifierItems.VLEI = { result: 'UNVERIFIED' };
      });
      saveDb();
    }
    return HttpResponse.json(toIdentifierResult(db, company));
  }),

  http.delete(api('/companies/me/identifiers/items/:item'), ({ params, request }) => {
    const db = getDb();
    const company = myCompany(request, db);
    if (company instanceof Response) return company;
    const { item } = params;
    if (!isIdentifierItem(item)) return errorResponse(400, 'INVALID_INPUT');
    if (company.identifierStatus === 'VERIFYING') return errorResponse(409, 'IDENTIFIER_CHECK_IN_PROGRESS');
    if (!identifierValue(company, item)) return errorResponse(404, 'NOT_FOUND');
    if (!ACTIVE_IDENTIFIER_ITEMS.some((other) => other !== item && identifierValue(company, other)))
      return errorResponse(409, 'IDENTIFIER_LAST_ITEM');
    afterChange(db, company, () => {
      delete company.identifiers[IDENTIFIER_KEY[item]];
      if (item === 'VLEI') delete company.vlei;
      company.identifierItems[item] = { result: 'NOT_ENTERED' };
    });
    saveDb();
    return HttpResponse.json(toIdentifierResult(db, company));
  }),

  // The Verify action: checks the entered targets. It is an EDIT when a target holds a value not verified yet, else a RECHECK.
  http.post(api('/companies/me/identifiers/recheck'), async ({ request }) => {
    const db = getDb();
    const company = myCompany(request, db);
    if (company instanceof Response) return company;
    const body = await readBody(request, identifierRecheckBody);
    if (body instanceof Response) return body;
    if (company.identifierStatus === 'VERIFYING') return errorResponse(409, 'IDENTIFIER_CHECK_IN_PROGRESS');
    const targets: readonly IdentifierItem[] = body.item === undefined ? ACTIVE_IDENTIFIER_ITEMS : [body.item];
    if (!targets.some((i) => identifierValue(company, i))) return errorResponse(409, 'IDENTIFIER_NOTHING_TO_CHECK');

    const trigger = targets.some(
      (i) => identifierValue(company, i) && company.identifierItems[i].result === 'UNVERIFIED',
    )
      ? 'EDIT'
      : 'RECHECK';
    startIdentifierCheck(company, targets, trigger);
    saveDb();
    return HttpResponse.json(toIdentifierResult(db, company));
  }),
];

// Leave an uploaded credential unverified so the user can start verification separately.
const putVlei = async (request: Request, db: MockDb, company: MockCompany) => {
  const body = await readCredentialBody(request, vleiSaveBody, 'fileName');
  if (body instanceof Response) return body;
  if (company.identifierStatus === 'VERIFYING') return errorResponse(409, 'IDENTIFIER_CHECK_IN_PROGRESS');
  const lei = company.identifiers.lei ?? '';
  const reason = demoVleiReason(body.credential, lei);
  if (reason) return errorResponse(422, reason);
  const named = credentialLei(body.credential);
  if (named && !IDENTIFIER_FORMAT.LEI!.test(named)) return errorResponse(422, 'VLEI_INVALID_FORMAT');
  const value = named || lei;
  if (!value) return errorResponse(409, 'VLEI_LEI_REQUIRED');
  if (company.vlei?.credential !== body.credential) {
    const fileName = body.fileName || null;
    afterChange(db, company, () => {
      company.vlei = { credential: body.credential, fileName };
      company.identifiers.vlei = value;
      company.identifierItems.VLEI = { result: 'UNVERIFIED' };
    });
    saveDb();
  }
  return HttpResponse.json(toIdentifierResult(db, company));
};
