import { http, HttpResponse } from 'msw/http';
import type { z } from 'zod';

import type { signupCompanyBody } from '@/schema/company';
import { companyInfoBody, disclosureBody } from '../schemas';
import { identifierDisplay } from '@/constants/identifier';
import { requestStage } from '@/constants/onboarding';

import { getDb, newId, saveDb } from '../db';
import type { MockCompany, MockDb } from '../types';
import { businessNumberRule, normalizeFor } from '@/lib/company/businessNumber';
import { BUSINESS_CHECK_REQUIRED } from '@/constants/company';
import { inPeriod } from '@/shared/lib/inPeriod';

import { checkBusinessNumber } from './businessNumber';
import { cancelOpenRequests, toDataRequestRow } from './dataRequest';
import { identifierName, settleNewCompany } from './identifier';
import { anyOf, compareIds, matchesText, paginate, readListParams } from './list';
import {
  api,
  clearSessionCookie,
  currentConnection,
  errorResponse,
  identityValidity,
  partnerRelationOf,
  readBody,
  requesterItems,
  requireMyCompany,
} from './utils';

const optional = (value?: string) => value?.trim() || undefined;

type CompanyBody = z.infer<typeof signupCompanyBody>;

/** Prepares Korean registration status for saving, reusing an unchanged check. Can return an error under the required-check policy. */
export const verifyBusiness = async (body: CompanyBody, saved?: MockCompany) => {
  const representativeName = optional(body.representativeName);
  const openingDate = optional(body.openingDate);
  if (body.country !== 'KR') return { representativeName: undefined, openingDate: undefined, businessCheck: undefined };
  const businessNumber = body.businessNumber.replace(/-/g, '');
  const complete = /^\d{10}$/.test(businessNumber) && representativeName && openingDate;
  if (!complete)
    return BUSINESS_CHECK_REQUIRED
      ? errorResponse(400, 'INVALID_INPUT')
      : { representativeName, openingDate, businessCheck: undefined };
  const same =
    saved?.businessCheck &&
    saved.businessNumber === businessNumber &&
    saved.representativeName === representativeName &&
    saved.openingDate === openingDate;
  const businessCheck = same
    ? saved.businessCheck
    : await checkBusinessNumber({ businessNumber, representativeName, openingDate }).then((c) => ({
        result: c.result,
        status: c.status,
        checkedAt: new Date().toISOString(),
      }));
  if (BUSINESS_CHECK_REQUIRED && businessCheck?.result !== 'VERIFIED')
    return errorResponse(422, 'BUSINESS_NOT_VERIFIED', businessCheck?.result);
  return { representativeName, openingDate, businessCheck };
};

const normalizeVat = (country: string | undefined, number: string) =>
  number && businessNumberRule(country)?.source === 'VIES' ? normalizeFor(country, number) : number;

const storedBusinessNumber = ({ country, businessNumber }: CompanyBody) =>
  optional(country === 'KR' ? businessNumber.replace(/-/g, '') : normalizeVat(country, businessNumber));

/** Checks uniqueness within a country, excluding the company being edited. */
export const businessNumberTaken = (db: MockDb, body: CompanyBody, exceptId?: string) => {
  const keyOf = (country: string | undefined, number: string | undefined) =>
    `${country ?? ''}|${normalizeVat(country, number ?? '')
      .replace(/[-\s]/g, '')
      .toLocaleLowerCase()}`;
  if (!body.businessNumber) return false;
  const key = keyOf(optional(body.country), body.businessNumber);
  return db.companies.some((c) => c.id !== exceptId && keyOf(c.country, c.businessNumber) === key);
};

const companyNameOf = (db: MockDb, body: CompanyBody) => {
  const value = optional(body.lei) ?? optional(body.did) ?? optional(body.gln) ?? '';
  return identifierName(db, value) ?? value;
};

type NewAccount = Pick<MockCompany, 'email' | 'password' | 'invitedByCompanyId'>;

export const registerCompany = (
  db: MockDb,
  account: NewAccount,
  body: CompanyBody,
  business: Pick<MockCompany, 'representativeName' | 'openingDate' | 'businessCheck'>,
) => {
  const company: MockCompany = {
    id: newId('company'),
    email: account.email,
    password: account.password,
    name: body.name || companyNameOf(db, body),
    roles: ['BUYER', 'SUPPLIER'],
    identifierStatus: 'UNREGISTERED',
    businessNumber: storedBusinessNumber(body),
    country: optional(body.country),
    address: optional(body.address),
    addressDetail: optional(body.addressDetail),
    ...business,
    identifiers: { lei: optional(body.lei), did: optional(body.did), gln: optional(body.gln) },
    identifierItems: {
      LEI: { result: 'NOT_ENTERED' },
      DID: { result: 'NOT_ENTERED' },
      GLN: { result: 'NOT_ENTERED' },
      VLEI: { result: 'NOT_ENTERED' },
    },
    invitedByCompanyId: account.invitedByCompanyId,
    identifierHistory: [],
    registeredAt: new Date().toISOString(),
  };
  db.companies.push(company);
  settleNewCompany(db, company);
  return company;
};

const relationOf = (db: MockDb, me: MockCompany, other: MockCompany) => {
  const conn = currentConnection(db, me.id, other.id);
  const sent = db.dataRequests.filter((r) => r.requesterId === me.id && r.supplierId === other.id);
  const received = db.dataRequests.filter((r) => r.supplierId === me.id && r.requesterId === other.id);
  const openSent = sent.filter((r) => r.status === 'OPEN');
  const items = openSent.flatMap(requesterItems);
  return {
    relation: conn ? conn.status : ('NONE' as const),
    relationAt: conn ? (conn.disconnectedAt ?? conn.decidedAt ?? conn.createdAt) : null,
    partnerRelation: conn?.status === 'CONNECTED' ? partnerRelationOf(db, me.id, other.id) : null,
    direction: conn ? (conn.requesterId === me.id ? ('SENT' as const) : ('RECEIVED' as const)) : null,
    route: conn ? (conn.origin === 'INVITE' ? ('INVITE' as const) : ('REQUEST' as const)) : null,
    connectionId: conn?.id ?? null,
    disconnected: Boolean(conn?.disconnectedAt),
    data: {
      sentOpen: openSent.length,
      sentApproved: sent.filter((r) => r.status === 'APPROVED').length,
      receivedOpen: received.filter((r) => r.status === 'OPEN').length,
      sentOpenId: openSent.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.id ?? null,
      receivedOpenId:
        received.filter((r) => r.status === 'OPEN').sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.id ??
        null,
      progress: items.length ? { done: items.filter((i) => i.status === 'DONE').length, total: items.length } : null,
      stage: openSent.length
        ? requestStage(openSent[0])
        : sent.some((r) => r.status === 'APPROVED')
          ? ('APPROVED' as const)
          : null,
    },
  };
};

const toSearchRow = (db: MockDb, me: MockCompany, c: MockCompany) => ({
  id: c.id,
  name: c.name,
  country: c.country ?? null,
  lei: c.identifiers.lei ?? null,
  did: c.identifiers.did ?? null,
  gln: c.identifiers.gln ?? null,
  identifierStatus: c.identifierStatus,
  validity: identityValidity(c),
  businessVerified: c.businessCheck?.result === 'VERIFIED',
  ...relationOf(db, me, c),
});

const toMyCompany = (c: MockCompany) => ({
  id: c.id,
  name: c.name,
  businessNumber: c.businessNumber ?? null,
  country: c.country ?? null,
  address: c.address ?? null,
  addressDetail: c.addressDetail ?? null,
  representativeName: c.representativeName ?? null,
  openingDate: c.openingDate ?? null,
  businessCheck: c.businessCheck ?? null,
  lei: c.identifiers.lei ?? null,
  gln: c.identifiers.gln ?? null,
  did: c.identifiers.did ?? null,
  identifierStatus: c.identifierStatus,
  disclosure: c.disclosure ?? null,
  registeredAt: c.registeredAt,
});

const cancelRegistration = (db: MockDb, company: MockCompany) => {
  const at = new Date().toISOString();
  const partners = new Map<string, 'CANCELLED' | 'REQUEST_CANCELLED'>();
  for (const conn of db.connections) {
    if (conn.requesterId !== company.id && conn.receiverId !== company.id) continue;
    const otherId = conn.requesterId === company.id ? conn.receiverId : conn.requesterId;
    if (conn.status !== 'REJECTED')
      partners.set(otherId, conn.status === 'CONNECTED' ? 'CANCELLED' : 'REQUEST_CANCELLED');
    cancelOpenRequests(db, conn.requesterId, conn.receiverId, at);
  }
  for (const [otherId, result] of partners) {
    db.notifications.push({
      id: newId('noti'),
      recipientCompanyId: otherId,
      kind: 'CONNECTION_ENDED',
      subjectCompanyId: company.id,
      subjectName: company.name,
      result,
      read: false,
      createdAt: at,
    });
  }
  db.connections = db.connections.filter((c) => c.requesterId !== company.id && c.receiverId !== company.id);
  db.dataRequests = db.dataRequests.filter((r) => {
    if (r.requesterId !== company.id && r.supplierId !== company.id) return true;
    const otherId = r.requesterId === company.id ? r.supplierId : r.requesterId;
    return r.status !== 'OPEN' && db.companies.some((c) => c.id === otherId);
  });
  for (const r of db.dataRequests) {
    if (r.supplierId === company.id)
      for (const item of r.items)
        if (!item.submitted)
          Object.assign(item, {
            status: 'MISSING',
            method: undefined,
            value: undefined,
            reason: undefined,
            updatedAt: undefined,
          });
  }
  db.withdrawn = { ...db.withdrawn, [company.id]: company.name };
  for (const c of db.companies) if (c.invitedByCompanyId === company.id) delete c.invitedByCompanyId;
  db.invites = db.invites.filter((i) => i.inviterCompanyId !== company.id);
  db.notifications = db.notifications.filter((n) => n.recipientCompanyId !== company.id);
  for (const n of db.notifications) {
    if (n.subjectCompanyId === company.id) {
      n.subjectName ??= company.name;
      delete n.target;
    }
  }
  db.companies = db.companies.filter((c) => c.id !== company.id);
  for (const [token, session] of db.sessions) {
    if (session.companyId === company.id) db.sessions.delete(token);
  }
};

const IDENTIFIER_NOTICE_DAYS = 7;
const recentIdentifierNotice = (db: MockDb, from: string, to: string) =>
  db.notifications.findLast(
    (n) =>
      n.kind === 'IDENTIFIER_RECHECK_NOTICE' &&
      n.subjectCompanyId === from &&
      n.recipientCompanyId === to &&
      Date.parse(n.createdAt) > Date.now() - IDENTIFIER_NOTICE_DAYS * 86_400_000,
  );

const COUNTRY_LIST = /^([A-Z]{2}(,[A-Z]{2})*)?$/;
const FACET_LIST = /^((country|identifier)(,(country|identifier))*)?$/;

/** Reads the single-value search filters, or null for a value the contract does not list. Empty means omitted. */
const companyFilter = (params: URLSearchParams) => {
  const value = (key: string) => params.get(key) ?? '';
  const valid =
    COUNTRY_LIST.test(value('country')) &&
    COUNTRY_LIST.test(value('qCountry')) &&
    FACET_LIST.test(value('facets')) &&
    ['', 'NONE'].includes(value('openRequest')) &&
    ['', 'recent'].includes(value('sort'));
  return valid
    ? {
        partnersOnly: value('scope') === 'partners',
        noOpenRequest: value('openRequest') === 'NONE',
        recentFirst: value('sort') === 'recent',
      }
    : null;
};

const countBy = (values: (string | null)[]) => {
  const counts: Record<string, number> = {};
  for (const value of values) if (value) counts[value] = (counts[value] ?? 0) + 1;
  return counts;
};

/** Mock company search and profile endpoints backed by the in-memory company table. */
export const companyHandlers = [
  http.get(api('/companies/search'), ({ request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const params = new URL(request.url).searchParams;
    const p = readListParams(request, 20);
    const field = params.get('field') ?? 'ALL';
    const filter = companyFilter(params);
    if (!filter) return errorResponse(400, 'INVALID_INPUT');
    const targets = (c: MockCompany) =>
      ({
        NAME: [c.name],
        DID: [c.identifiers.did],
        LEI: [c.identifiers.lei],
        GLN: [c.identifiers.gln],
        VLEI: [c.identifiers.vlei],
      })[field] ?? [c.name, c.identifiers.lei, c.identifiers.did, c.identifiers.gln, c.identifiers.vlei];
    const base = db.companies
      .filter(
        (c) =>
          c.id !== me.id && (matchesText(p.q, ...targets(c)) || (c.country && p.list('qCountry').includes(c.country))),
      )
      .map((c) => toSearchRow(db, me, c))
      .filter(
        (c) =>
          (!filter.partnersOnly || c.relation === 'CONNECTED') &&
          (!filter.noOpenRequest || c.data.sentOpen === 0) &&
          anyOf(p.list('relation'), (v) => c.relation === v) &&
          anyOf(p.list('supply'), (v) => (v === 'INVITE' ? c.route === 'INVITE' : c.partnerRelation === v)) &&
          anyOf(p.list('period'), (v) => inPeriod(c.relationAt, v)),
      )
      .sort(
        (a, b) =>
          (filter.recentFirst ? (b.relationAt ?? '').localeCompare(a.relationAt ?? '') : 0) || compareIds(a.id, b.id),
      );
    const display = (c: (typeof base)[number]) => identifierDisplay(c.identifierStatus, c.validity);
    const identifierOk = (c: (typeof base)[number]) => anyOf(p.list('identifier'), (v) => display(c) === v);
    const countryOk = (c: (typeof base)[number]) => anyOf(p.list('country'), (v) => c.country === v);
    // A facet leaves out its own condition, so the other choices of the same filter keep their counts.
    const facetCounts: Record<string, Record<string, number>> = {
      country: countBy(base.filter(identifierOk).map((c) => c.country)),
      identifier: countBy(base.filter(countryOk).map(display)),
    };
    const facets = p.list('facets');
    return HttpResponse.json({
      ...paginate(
        base.filter((c) => identifierOk(c) && countryOk(c)),
        p,
        { getId: (c) => c.id },
      ),
      ...(facets.length > 0 && { facets: Object.fromEntries(facets.map((name) => [name, facetCounts[name]])) }),
    });
  }),

  http.get(api('/companies/me'), ({ request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    return HttpResponse.json(toMyCompany(me));
  }),

  http.put(api('/companies/me'), async ({ request }) => {
    const db = getDb();
    const authorized = requireMyCompany(request, db);
    if (authorized instanceof Response) return authorized;
    const body = await readBody(request, companyInfoBody);
    if (body instanceof Response) return body;
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    if (me.id !== authorized.id) return errorResponse(404, 'NOT_FOUND');
    if (me.businessNumber && !body.businessNumber) return errorResponse(400, 'INVALID_INPUT');
    const business = await verifyBusiness(body, me);
    if (business instanceof Response) return business;
    const current = requireMyCompany(request, db);
    if (current instanceof Response) return current;
    if (current.id !== me.id) return errorResponse(404, 'NOT_FOUND');
    if (businessNumberTaken(db, body, me.id)) return errorResponse(409, 'BUSINESS_NUMBER_TAKEN');
    const { name } = body;
    const businessNumber = storedBusinessNumber(body);
    Object.assign(me, {
      name,
      businessNumber,
      country: optional(body.country),
      address: optional(body.address),
      addressDetail: optional(body.addressDetail),
      ...business,
    });
    saveDb();
    return HttpResponse.json(toMyCompany(me));
  }),

  http.put(api('/companies/me/disclosure'), async ({ request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const body = await readBody(request, disclosureBody);
    if (body instanceof Response) return body;
    me.disclosure = body.disclosure;
    saveDb();
    return HttpResponse.json(toMyCompany(me));
  }),

  http.delete(api('/companies/me'), ({ request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    cancelRegistration(db, me);
    saveDb();
    return new HttpResponse(null, { status: 204, headers: { 'Set-Cookie': clearSessionCookie() } });
  }),

  http.get(api('/companies/:id'), ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const company = db.companies.find((c) => c.id === params.id && c.id !== me.id);
    if (!company) return errorResponse(404, 'NOT_FOUND');
    const connections = db.connections
      .filter(
        (c) =>
          (c.requesterId === me.id && c.receiverId === company.id) ||
          (c.requesterId === company.id && c.receiverId === me.id),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((c) => ({
        id: c.id,
        direction: c.requesterId === me.id ? ('SENT' as const) : ('RECEIVED' as const),
        status: c.status,
        createdAt: c.createdAt,
        decidedAt: c.decidedAt ?? null,
        disconnectedAt: c.disconnectedAt ?? null,
        route: c.origin === 'INVITE' ? ('INVITE' as const) : ('REQUEST' as const),
      }));
    const dataRequests = db.dataRequests
      .filter(
        (r) =>
          (r.requesterId === me.id && r.supplierId === company.id) ||
          (r.supplierId === me.id && r.requesterId === company.id),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .flatMap((r) => {
        const row = toDataRequestRow(db, r, company.id);
        return row ? [{ ...row, direction: r.requesterId === me.id ? ('SENT' as const) : ('RECEIVED' as const) }] : [];
      });
    return HttpResponse.json({
      ...toSearchRow(db, me, company),
      businessNumber: company.businessNumber ?? null,
      address: company.address ?? null,
      representativeName: company.representativeName ?? null,
      registeredAt: company.registeredAt,
      identifierCheckedAt: company.identifierHistory.findLast((r) => r.settledAt)?.settledAt ?? null,
      identifierNoticeAt: recentIdentifierNotice(db, me.id, company.id)?.createdAt ?? null,
      connections,
      dataRequests,
    });
  }),

  http.post(api('/companies/:id/identifier-notice'), ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const company = db.companies.find((c) => c.id === params.id && c.id !== me.id);
    if (!company) return errorResponse(404, 'NOT_FOUND');
    if (currentConnection(db, me.id, company.id)?.status !== 'CONNECTED') return errorResponse(409, 'NOT_CONNECTED');
    const display = identifierDisplay(company.identifierStatus, identityValidity(company));
    if (display !== 'FAILED' && display !== 'EXPIRED') return errorResponse(409, 'IDENTIFIER_NOTICE_NOT_NEEDED');
    if (recentIdentifierNotice(db, me.id, company.id)) return errorResponse(409, 'IDENTIFIER_NOTICE_SENT');
    db.notifications.push({
      id: newId('noti'),
      recipientCompanyId: company.id,
      kind: 'IDENTIFIER_RECHECK_NOTICE',
      subjectCompanyId: me.id,
      subjectName: me.name,
      result: display,
      target: { type: 'IDENTIFIER_CHECK', id: '' },
      read: false,
      createdAt: new Date().toISOString(),
    });
    saveDb();
    return new HttpResponse(null, { status: 204 });
  }),
];
