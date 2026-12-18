import { http, HttpResponse } from 'msw/http';

import { DATA_STATUS } from '@/constants/onboarding';

import type { PartnerRelation, SupplyStatus } from '@/constants/connection';
import type { NetworkSide } from '@/schema/network';
import { DASHBOARD_PERIODS, type DashboardPeriod } from '@/constants/dashboard';
import { countReferenceStatus, PERIOD_MONTHS } from '../schemas';

import { getDb } from '../db';
import type { MockCompany, MockDb } from '../types';
import { inPeriod } from '@/shared/lib/inPeriod';
import { searchTerm } from '@/shared/lib/searchText';
import { matchesText } from './list';
import {
  api,
  currentConnection,
  errorResponse,
  getSessionCompany,
  identityValidity,
  partnerRelationOf,
  requesterItems,
} from './utils';

const SIDE: Record<PartnerRelation, NetworkSide> = { SUPPLIER: 'DOWN', CUSTOMER: 'UP' };

export const neighbors = (db: MockDb, companyId: string) =>
  db.connections
    .filter((conn) => currentConnection(db, conn.requesterId, conn.receiverId) === conn)
    .flatMap((conn) => {
      if (conn.requesterId !== companyId && conn.receiverId !== companyId) return [];
      const otherId = conn.requesterId === companyId ? conn.receiverId : conn.requesterId;
      const side = SIDE[partnerRelationOf(db, companyId, otherId)];
      const other = db.companies.find((c) => c.id === otherId);
      return other ? [{ conn, other, side }] : [];
    });

const toNode = (
  db: MockDb,
  me: MockCompany,
  company: MockCompany,
  side: NetworkSide,
  tier: 1 | 2,
  parentId: string,
  status: SupplyStatus,
) => {
  const direct = currentConnection(db, me.id, company.id);
  const sent = db.dataRequests
    .filter((r) => r.requesterId === me.id && r.supplierId === company.id && r.status === 'OPEN')
    .flatMap(requesterItems);
  return {
    id: company.id,
    name: company.name,
    did: company.identifiers.did ?? null,
    country: company.country ?? null,
    side,
    tier,
    parentId,
    identifierStatus: company.identifierStatus,
    validity: identityValidity(company),
    status,
    direct: direct
      ? {
          connectionId: direct.id,
          status: direct.status,
          direction: direct.requesterId === me.id ? ('SENT' as const) : ('RECEIVED' as const),
          connectedAt: direct.status === 'CONNECTED' ? (direct.decidedAt ?? direct.createdAt) : null,
          type: direct.type ?? null,
          disconnected: Boolean(direct.disconnectedAt),
        }
      : null,
    onboarding: sent.length ? { done: sent.filter((i) => i.status === 'DONE').length, total: sent.length } : null,
    masked: false,
  };
};

const DAY = 24 * 60 * 60 * 1000;
const MONTH = 30 * DAY;
const summarize = (db: MockDb, me: MockCompany, period: DashboardPeriod) => {
  const now = Date.now();
  const from = now - PERIOD_MONTHS[period] * MONTH;
  const within = (at: string | undefined, start: number, end = now) => {
    const time = at ? Date.parse(at) : NaN;
    return time >= start && time <= end;
  };
  const partners = neighbors(db, me.id);
  const dates: Record<'connected' | 'verified' | 'onboardingDone', (string | undefined)[]> = {
    connected: partners.filter((p) => p.conn.status === 'CONNECTED').map((p) => p.conn.decidedAt ?? p.conn.createdAt),
    verified: partners
      .filter((p) => identityValidity(p.other) === 'VALID')
      .map((p) => p.other.identifierHistory.findLast((r) => r.status === 'VERIFIED')?.settledAt),
    // Onboarded data items: items marked done in the requests this company approved, dated at approval.
    onboardingDone: db.dataRequests
      .filter((r) => r.requesterId === me.id && r.approvedAt)
      .flatMap((r) =>
        requesterItems(r)
          .filter((item) => item.status === 'DONE')
          .map(() => r.approvedAt),
      ),
  };
  const count = (list: (string | undefined)[], start: number, end = now) =>
    list.filter((at) => within(at, start, end)).length;
  const kpi = Object.fromEntries(
    Object.entries(dates).map(([key, list]) => [
      key,
      {
        value: list.length,
        change: count(list, now - MONTH) - count(list, now - 2 * MONTH, now - MONTH),
        previous: count(list, now - 2 * MONTH, now - MONTH),
      },
    ]),
  );
  const progressOf = (side: 'requesterId' | 'supplierId') => {
    const items = db.dataRequests
      .filter((r) => r[side] === me.id && r.status !== 'CANCELLED' && within(r.createdAt, from))
      .flatMap((r) => (side === 'requesterId' ? requesterItems(r) : r.items));
    return {
      done: items.filter((i) => i.status === 'DONE').length,
      total: items.length,
      byStatus: Object.fromEntries(DATA_STATUS.map((s) => [s, items.filter((i) => i.status === s).length])) as Record<
        (typeof DATA_STATUS)[number],
        number
      >,
    };
  };
  return {
    kpi,
    progress: { sent: progressOf('requesterId'), received: progressOf('supplierId') },
    updatedAt: new Date(now).toISOString(),
  };
};

const networkNodes = (db: MockDb, me: MockCompany) => {
  const direct = new Set(neighbors(db, me.id).map((n) => n.other.id));
  const seen = new Set<string>();
  let maskedSeq = 0;
  const denies = (c: MockCompany) => c.disclosure === 'DENY';
  const tier1s = neighbors(db, me.id).sort((a, b) => Number(denies(a.other)) - Number(denies(b.other)));
  return tier1s.flatMap(({ conn, other, side }) => {
    const status = conn.status;
    const tier1 = toNode(db, me, other, side, 1, me.id, status);
    if (status !== 'CONNECTED') return [tier1];
    const tier2 = neighbors(db, other.id)
      .filter(
        (n) =>
          n.side === side &&
          n.other.id !== me.id &&
          !direct.has(n.other.id) &&
          !seen.has(n.other.id) &&
          seen.add(n.other.id),
      )
      .map((n) => {
        const node = toNode(db, me, n.other, side, 2, other.id, n.conn.status);
        return denies(other)
          ? {
              ...node,
              id: `masked-${++maskedSeq}`,
              name: '***',
              did: null,
              country: null,
              validity: null,
              onboarding: null,
              masked: true,
            }
          : node;
      });
    return [tier1, ...tier2];
  });
};

/** Searches the nodes as the company sees them, keeping the parents that matched Tier 2 nodes hang from. */
const searchNodes = (all: ReturnType<typeof networkNodes>, q: string, side: string) => {
  const nodes = side ? all.filter((n) => n.side === side) : all;
  if (!q) return { nodes };
  const matched = nodes.filter((n) => matchesText(q, n.name, n.did));
  const keep = new Set(matched.flatMap((n) => (n.tier === 2 ? [n.id, n.parentId] : [n.id])));
  return { nodes: nodes.filter((n) => keep.has(n.id)), matchedIds: matched.map((n) => n.id) };
};

/** Mock network routes based on the same request records as the list views. */
export const networkHandlers = [
  http.get(api('/network'), ({ request }) => {
    const db = getDb();
    const me = getSessionCompany(request, db);
    if (!me) return errorResponse(401, 'UNAUTHENTICATED');
    const params = new URL(request.url).searchParams;
    const side = params.get('side') ?? '';
    if (!['', 'UP', 'DOWN'].includes(side)) return errorResponse(400, 'INVALID_INPUT');
    const start = performance.now();
    const found = searchNodes(networkNodes(db, me), searchTerm(params.get('q') ?? ''), side);
    return HttpResponse.json(
      { me: { id: me.id, name: me.name }, ...found },
      { headers: { 'Server-Timing': `load;dur=0.000, search;dur=${(performance.now() - start).toFixed(3)}` } },
    );
  }),

  http.get(api('/dashboard/summary'), ({ request }) => {
    const db = getDb();
    const me = getSessionCompany(request, db);
    if (!me) return errorResponse(401, 'UNAUTHENTICATED');

    const nodes = networkNodes(db, me);
    const count = (tier: 1 | 2, status: SupplyStatus) =>
      nodes.filter((n) => n.tier === tier && n.status === status).length;
    const supplyStatus = {
      CONNECTED: count(1, 'CONNECTED'),
      REQUESTED: count(1, 'REQUESTED'),
      REJECTED: count(1, 'REJECTED'),
      INDIRECT: count(2, 'CONNECTED'),
    };
    const periodParam = new URL(request.url).searchParams.get('period') ?? '';
    const period = (DASHBOARD_PERIODS as readonly string[]).includes(periodParam)
      ? (periodParam as DashboardPeriod)
      : '6m';
    // Same rows as the request lists with this period, so "View all" shows the same total
    const listed = (otherId: string, createdAt: string) =>
      (db.companies.some((c) => c.id === otherId) || Boolean(db.withdrawn?.[otherId])) &&
      inPeriod(createdAt, period, true);
    const references = {
      sent: countReferenceStatus(
        db.dataRequests.filter((r) => r.requesterId === me.id && listed(r.supplierId, r.createdAt)),
      ),
      received: countReferenceStatus(
        db.dataRequests.filter((r) => r.supplierId === me.id && listed(r.requesterId, r.createdAt)),
      ),
    };
    return HttpResponse.json({ supplyStatus, ...summarize(db, me, period), references });
  }),
];
