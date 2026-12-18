import type { SupplyStatus } from '@/constants/connection';

import type { NetworkNode, SupplyNetwork } from '@/schema/network';

/** Visible graph node after grouping and limiting the source network. */
export type TopoNode = { x: number; y: number } & (
  | { id: string; kind: 'me'; name: string }
  | { id: string; kind: 'company'; node: NetworkNode }
  | {
      id: string;
      kind: 'cluster';
      key: string;
      side: NetworkNode['side'];
      tier: 1 | 2;
      status: SupplyStatus;
      count: number;
      parentName: string | null;
      country: string | null;
    }
);
export type TopoEdge = { id: string; from: string; to: string; status: SupplyStatus };

export type GraphView = { mode: 'overview' } | { mode: 'group'; key: string };

export const GROUP_KEEP = 5;
export const NODE_BUDGET = 30;
export const GROUP_SPLIT = 40;

export const groupKey = (n: Pick<NetworkNode, 'side' | 'tier' | 'status' | 'parentId'>) =>
  n.tier === 1 ? `${n.side}:1:${n.status}` : `:2:${n.parentId}`;
const countryKey = (base: string, n: Pick<NetworkNode, 'country'>) => `${base}|c:${n.country ?? '-'}`;

export const inGroup = (n: NetworkNode, key: string) => {
  const [base, sub] = key.split('|');
  if (groupKey(n) !== base) return false;
  return !sub || sub === `c:${n.country ?? '-'}`;
};

export const describeGroup = (network: SupplyNetwork, key: string) => {
  const [base, sub] = key.split('|');
  const [side, tier, rest] = base.split(':') as [NetworkNode['side'], string, string];
  const parent = tier === '2' ? network.nodes.find((n) => n.id === rest) : undefined;
  return {
    side: parent?.side ?? side,
    tier: Number(tier) as 1 | 2,
    status: tier === '1' ? (rest as SupplyStatus) : null,
    parentName: parent?.name ?? null,
    country: sub?.startsWith('c:') ? sub.slice(2) : null,
  };
};

const STATUS_ORDER: SupplyStatus[] = ['CONNECTED', 'REQUESTED', 'REJECTED', 'NOT_CONNECTED'];

export const EDGE_STYLE: Record<SupplyStatus, { stroke: string; width: number; dashes?: number[] }> = {
  CONNECTED: { stroke: 'var(--color-status-connected)', width: 6 },
  REQUESTED: { stroke: 'var(--color-pending-outline)', width: 2, dashes: [6, 3] },
  REJECTED: { stroke: 'var(--color-status-rejected)', width: 2, dashes: [2, 3] },
  NOT_CONNECTED: { stroke: 'var(--color-status-not-connected)', width: 2, dashes: [8, 2, 2, 2] },
};

const SIDE_ANGLE: Record<NetworkNode['side'], number> = { DOWN: 0, UP: Math.PI };
const TIER1_RADIUS = 235;
const TIER2_STEP = 235;
const SPREAD = (70 * Math.PI) / 180;
const NODE_GAP = 92;
const STAGGER_MIN = 14;
const STAGGER_STEP = 190;

const STATUS_SLOT: Record<SupplyStatus, number> = { CONNECTED: 0, REQUESTED: -1, REJECTED: 1, NOT_CONNECTED: 2 };
/** Maps an index to slots alternating around a central position. */
export const alternateSlot = (i: number) => (i % 2 ? -(i + 1) / 2 : i / 2);

type Item = { id: string; side: NetworkNode['side']; tier: 1 | 2; parent: string; status: SupplyStatus };
type Place = { x: number; y: number; angle: number; radius: number };

/** Derives an angular step and radius that preserve the requested node gap. */
export const fanOf = (slots: number[], radius: number, gap = NODE_GAP) => {
  const reach = Math.max(1, ...slots.map(Math.abs));
  const step = SPREAD / 2 / reach;
  return { step, radius: Math.max(radius, gap / step) };
};

export function placeNodes(items: Item[], meId: string, overview: boolean): Map<string, Place> {
  const pos = new Map<string, Place>([[meId, { x: 0, y: 0, angle: 0, radius: 0 }]]);
  const set = (id: string, side: NetworkNode['side'], offset: number, radius: number) => {
    const dir = side === 'DOWN' ? 1 : -1;
    pos.set(id, { x: dir * Math.cos(offset) * radius, y: Math.sin(offset) * radius, angle: offset, radius });
  };
  const stagger = (i: number, n: number) => (n > STAGGER_MIN ? (i % 3) * STAGGER_STEP : 0);
  const gapOf = (n: number) => (n > STAGGER_MIN ? NODE_GAP / 3 : NODE_GAP);

  for (const side of Object.keys(SIDE_ANGLE) as NetworkNode['side'][]) {
    const tier1 = items.filter((it) => it.side === side && it.tier === 1);
    const slots = tier1.map((it, i) => (overview ? STATUS_SLOT[it.status] : alternateSlot(i)));
    const kidsOf = (id: string) => items.filter((it) => it.tier === 2 && it.parent === id).length;
    const most = Math.max(1, ...tier1.map((it) => kidsOf(it.id)));
    const fan = fanOf(slots, TIER1_RADIUS, gapOf(tier1.length));
    const outer = overview ? TIER1_RADIUS : Math.max(fan.radius, (most * NODE_GAP) / fan.step - TIER2_STEP);
    tier1.forEach((it, i) => set(it.id, side, slots[i] * fan.step, outer + stagger(i, tier1.length)));
  }
  const byParent = new Map<string, Item[]>();
  for (const it of items.filter((x) => x.tier === 2)) byParent.set(it.parent, [...(byParent.get(it.parent) ?? []), it]);
  for (const [parent, kids] of byParent) {
    const from = pos.get(parent);
    const angle = from?.angle ?? 0;
    const base = (from && from.radius > 0 ? from.radius : TIER1_RADIUS) + TIER2_STEP;
    const slots = kids.map((_, i) => alternateSlot(i));
    const fan = fanOf(slots, base, gapOf(kids.length));
    const step = Math.min(fan.step, NODE_GAP / fan.radius);
    kids.forEach((it, i) => set(it.id, it.side, angle + slots[i] * step, fan.radius + stagger(i, kids.length)));
  }
  return pos;
}

const flow = (side: NetworkNode['side'], inner: string, outer: string) =>
  side === 'DOWN' ? { from: outer, to: inner } : { from: inner, to: outer };

const dominantStatus = (members: NetworkNode[]): SupplyStatus => {
  const count = (s: SupplyStatus) => members.filter((m) => m.status === s).length;
  return [...STATUS_ORDER].sort((a, b) => count(b) - count(a) || STATUS_ORDER.indexOf(a) - STATUS_ORDER.indexOf(b))[0];
};

function budgeted(
  network: SupplyNetwork,
  shown: NetworkNode[],
  keyOf: (n: NetworkNode) => string | null,
  bundleTier1 = false,
): { nodes: TopoNode[]; edges: TopoEdge[] } {
  const meId = network.me.id;
  const rank = (s: SupplyStatus) => STATUS_ORDER.indexOf(s);
  const groups = new Map<string, NetworkNode[]>();
  for (const n of shown) {
    const k = keyOf(n);
    if (k) groups.set(k, [...(groups.get(k) ?? []), n]);
  }
  const collapsed = new Set<string>();
  let visible = shown.length;
  if (bundleTier1) {
    for (const [k, members] of groups) {
      if (members[0].tier !== 1 || members.length < 2) continue;
      collapsed.add(k);
      visible -= members.length - 1;
    }
  }
  const candidates = [...groups.entries()]
    .filter(([k, m]) => m.length > GROUP_KEEP && !collapsed.has(k))
    .sort((a, b) => b[1].length - a[1].length);
  for (const [k, members] of candidates) {
    if (visible <= NODE_BUDGET) break;
    collapsed.add(k);
    visible -= members.length - 1;
  }
  const clusterOf = (n: NetworkNode) => {
    const k = keyOf(n);
    return k && collapsed.has(k) ? `cluster:${k}` : null;
  };
  const byId = new Map(shown.map((n) => [n.id, n]));
  const anchorOf = (n: NetworkNode) => {
    if (n.tier === 1) return meId;
    const parent = byId.get(n.parentId);
    return parent ? (clusterOf(parent) ?? parent.id) : meId;
  };
  const singles = shown
    .filter((n) => !clusterOf(n))
    .sort((a, b) => rank(a.status) - rank(b.status) || a.name.localeCompare(b.name));
  const clusters = [...collapsed].map((k) => {
    const members = groups.get(k)!;
    const first = members[0];
    const info = describeGroup(network, k);
    return {
      id: `cluster:${k}`,
      key: k,
      side: first.side,
      tier: first.tier,
      status: first.tier === 1 ? first.status : dominantStatus(members),
      count: members.length,
      parentName: info.parentName,
      country: info.country,
      anchor: anchorOf(first),
    };
  });
  const items: Item[] = [
    ...clusters.map((c) => ({ id: c.id, side: c.side, tier: c.tier, parent: c.anchor, status: c.status })),
    ...singles.map((n) => ({ id: n.id, side: n.side, tier: n.tier, parent: anchorOf(n), status: n.status })),
  ];
  const pos = placeNodes(items, meId, bundleTier1);
  const at = (id: string) => ({ x: pos.get(id)?.x ?? 0, y: pos.get(id)?.y ?? 0 });
  return {
    nodes: [
      { id: meId, kind: 'me', name: network.me.name, x: 0, y: 0 },
      ...clusters.map(
        (c): TopoNode => ({
          id: c.id,
          kind: 'cluster',
          key: c.key,
          side: c.side,
          tier: c.tier,
          status: c.status,
          count: c.count,
          parentName: c.parentName,
          country: c.country,
          ...at(c.id),
        }),
      ),
      ...singles.map((n): TopoNode => ({ id: n.id, kind: 'company', node: n, ...at(n.id) })),
    ],
    edges: [
      ...clusters.map((c) => ({ id: `edge:${c.key}`, ...flow(c.side, c.anchor, c.id), status: c.status })),
      ...singles.map((n) => ({ id: `${anchorOf(n)}-${n.id}`, ...flow(n.side, anchorOf(n), n.id), status: n.status })),
    ],
  };
}

/** Builds clustered overview or group-detail nodes and edges, and records the time as `supply-map:layout`. */
export function buildTopology(
  network: SupplyNetwork,
  all: NetworkNode[],
  view: GraphView,
): { nodes: TopoNode[]; edges: TopoEdge[] } {
  const start = performance.now();
  const topology = layoutView(network, all, view);
  performance.measure('supply-map:layout', { start });
  return topology;
}

function layoutView(
  network: SupplyNetwork,
  all: NetworkNode[],
  view: GraphView,
): { nodes: TopoNode[]; edges: TopoEdge[] } {
  if (view.mode === 'overview') return budgeted(network, all, groupKey, true);

  const members = all.filter((n) => inGroup(n, view.key));
  const parents = all.filter((n) => n.tier === 1 && members.some((m) => m.tier === 2 && m.parentId === n.id));
  const children = all.filter((n) => n.tier === 2 && members.some((m) => m.tier === 1 && m.id === n.parentId));
  const shown = [...parents, ...members, ...children];
  const split = !view.key.includes('|') && members.length > GROUP_SPLIT;
  return budgeted(network, shown, (n) => {
    if (n.tier === 2) return groupKey(n);
    if (!members.includes(n)) return null;
    return split ? countryKey(view.key, n) : null;
  });
}
