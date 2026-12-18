import type { AdminCompany, AdminDashboard, AdminLink } from '@/schema/admin';

/** Role from current approved links; never from the role chosen at sign-up. */
export const ADMIN_ROLES = ['SUPPLIER', 'BOTH', 'CUSTOMER', 'ISOLATED'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export type AdminGroup = {
  id: string;
  /** 1-based position after sorting by size, then by hub name. */
  index: number;
  memberIds: string[];
  /** The member with the most direct links, used to name the group. */
  hubId: string;
};

export type AdminGraph = {
  companies: Map<string, AdminCompany>;
  /** Approved links, one per company pair, that reference known companies. */
  links: AdminLink[];
  requests: AdminLink[];
  roles: Map<string, AdminRole>;
  suppliersOf: Map<string, string[]>;
  customersOf: Map<string, string[]>;
  groups: AdminGroup[];
  groupOf: Map<string, string>;
  stats: {
    total: number;
    connected: number;
    isolated: number;
    groups: number;
    approvedLinks: number;
    pendingRequests: number;
  };
};

const byName = (companies: Map<string, AdminCompany>) => (a: string, b: string) =>
  (companies.get(a)?.name ?? a).localeCompare(companies.get(b)?.name ?? b, 'en') || a.localeCompare(b);

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Keeps the first link per company pair and drops self links and links to unknown companies. */
const uniqueLinks = (links: AdminLink[], companies: Map<string, AdminCompany>) => {
  const seen = new Set<string>();
  return links.filter((link) => {
    if (link.supplierId === link.customerId || !companies.has(link.supplierId) || !companies.has(link.customerId))
      return false;
    const key = pairKey(link.supplierId, link.customerId);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

/** Derives roles, groups and totals. Groups are connected components of approved links, direction ignored;
 * companies without an approved link are ISOLATED, and pending requests never change roles or groups. */
export const analyzeGraph = (data: AdminDashboard): AdminGraph => {
  const companies = new Map(data.companies.map((c) => [c.id, c]));
  const compare = byName(companies);
  const links = uniqueLinks(
    data.links.filter((l) => l.status === 'CONNECTED'),
    companies,
  );
  const connectedPairs = new Set(links.map((l) => pairKey(l.supplierId, l.customerId)));
  const requests = uniqueLinks(
    data.links.filter((l) => l.status === 'REQUESTED'),
    companies,
  ).filter((l) => !connectedPairs.has(pairKey(l.supplierId, l.customerId)));

  const suppliersOf = new Map<string, string[]>();
  const customersOf = new Map<string, string[]>();
  const push = (map: Map<string, string[]>, key: string, value: string) =>
    map.set(key, [...(map.get(key) ?? []), value]);
  for (const l of links) {
    push(customersOf, l.supplierId, l.customerId);
    push(suppliersOf, l.customerId, l.supplierId);
  }
  for (const list of [...suppliersOf.values(), ...customersOf.values()]) list.sort(compare);

  const roles = new Map<string, AdminRole>();
  for (const id of companies.keys()) {
    const ups = suppliersOf.get(id)?.length ?? 0;
    const downs = customersOf.get(id)?.length ?? 0;
    roles.set(id, ups && downs ? 'BOTH' : downs ? 'SUPPLIER' : ups ? 'CUSTOMER' : 'ISOLATED');
  }

  // Union-find over undirected approved links.
  const parent = new Map<string, string>();
  const find = (id: string): string => {
    let root = id;
    while (parent.get(root) !== root) root = parent.get(root)!;
    let node = id;
    while (node !== root) {
      const next = parent.get(node)!;
      parent.set(node, root);
      node = next;
    }
    return root;
  };
  for (const l of links) {
    for (const id of [l.supplierId, l.customerId]) if (!parent.has(id)) parent.set(id, id);
    const a = find(l.supplierId);
    const b = find(l.customerId);
    if (a !== b) parent.set(a < b ? b : a, a < b ? a : b);
  }
  const members = new Map<string, string[]>();
  for (const id of parent.keys()) push(members, find(id), id);

  const degree = (id: string) => (suppliersOf.get(id)?.length ?? 0) + (customersOf.get(id)?.length ?? 0);
  const hubOf = (ids: string[]) => [...ids].sort((a, b) => degree(b) - degree(a) || compare(a, b))[0];
  const groups = [...members.values()]
    .map((ids) => ({ ids: [...ids].sort(compare), hub: hubOf(ids) }))
    .sort((a, b) => b.ids.length - a.ids.length || compare(a.hub, b.hub))
    .map((g, i): AdminGroup => ({ id: `group-${i + 1}`, index: i + 1, memberIds: g.ids, hubId: g.hub }));
  const groupOf = new Map(groups.flatMap((g) => g.memberIds.map((id) => [id, g.id] as const)));

  const connected = [...roles.values()].filter((r) => r !== 'ISOLATED').length;
  return {
    companies,
    links,
    requests,
    roles,
    suppliersOf,
    customersOf,
    groups,
    groupOf,
    stats: {
      total: companies.size,
      connected,
      isolated: companies.size - connected,
      groups: groups.length,
      approvedLinks: links.length,
      pendingRequests: requests.length,
    },
  };
};

export type Point = { x: number; y: number };
export type GraphLayout = { positions: Map<string, Point> };

/** Sizes in canvas units shared by the layout and the map's node drawing. */
export const NETWORK = {
  edge: 130,
  minGap: 140,
  groupGap: 160,
  ringGap: 130,
  ringSpacing: 170,
  labelWidth: 132,
} as const;

const ITERATIONS = 400;
const GRAVITY = 0.06;
const FLOW = 0.12;
/** The map is wider than it is tall, so chains are packed into rows of about this shape. */
const ASPECT = 1.8;

/** Force-directed positions for one chain, centred on the origin. The start is a golden-angle spiral over the
 * given order, so the same data always gives the same picture. */
const forceLayout = (ids: string[], links: AdminLink[]): Point[] => {
  const index = new Map(ids.map((id, i) => [id, i]));
  const edges = links
    .filter((l) => index.has(l.supplierId))
    .map((l) => [index.get(l.supplierId)!, index.get(l.customerId)!] as const);
  const n = ids.length;
  const k = NETWORK.edge;
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const r = k * 0.7 * Math.sqrt(i);
    xs[i] = r * Math.cos(i * 2.399963);
    ys[i] = r * Math.sin(i * 2.399963);
  }
  const dx = new Float64Array(n);
  const dy = new Float64Array(n);
  for (let iter = 0; iter < ITERATIONS && n > 1; iter++) {
    dx.fill(0);
    dy.fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let ex = xs[i] - xs[j];
        let ey = ys[i] - ys[j];
        let d2 = ex * ex + ey * ey;
        if (d2 < 0.01) {
          ex = 0.1 * (i - j);
          ey = 0.1;
          d2 = ex * ex + ey * ey;
        }
        const f = (k * k) / d2;
        dx[i] += ex * f;
        dy[i] += ey * f;
        dx[j] -= ex * f;
        dy[j] -= ey * f;
      }
    }
    for (const [s, c] of edges) {
      const ex = xs[c] - xs[s];
      const ey = ys[c] - ys[s];
      const f = (Math.hypot(ex, ey) || 0.01) / k;
      dx[s] += ex * f;
      dy[s] += ey * f;
      dx[c] -= ex * f;
      dy[c] -= ey * f;
      // A gentle pull keeps customers to the right of their suppliers, so arrows mostly read left to right.
      const lag = xs[s] + k * 0.6 - xs[c];
      if (lag > 0) {
        dx[c] += lag * FLOW * k * 0.1;
        dx[s] -= lag * FLOW * k * 0.1;
      }
    }
    const temperature = k * 2 * (1 - iter / ITERATIONS) + 1;
    for (let i = 0; i < n; i++) {
      dx[i] -= xs[i] * GRAVITY * k * 0.1;
      dy[i] -= ys[i] * GRAVITY * k * 0.1;
      const d = Math.hypot(dx[i], dy[i]);
      if (d > 0) {
        const step = Math.min(d, temperature);
        xs[i] += (dx[i] / d) * step;
        ys[i] += (dy[i] / d) * step;
      }
    }
  }
  // Pushes apart any pair still closer than a dot and its name need.
  for (let pass = 0; pass < 80; pass++) {
    let moved = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const ex = xs[j] - xs[i];
        const ey = ys[j] - ys[i];
        // Names sit under the dots, so neighbours side by side need more room than neighbours above each other.
        const need = Math.abs(ex) > Math.abs(ey) ? NETWORK.minGap : NETWORK.minGap * 0.6;
        const d = Math.hypot(ex, ey);
        if (d >= need) continue;
        const ux = d > 0 ? ex / d : 1;
        const uy = d > 0 ? ey / d : 0;
        const push = (need - d) / 2 + 0.5;
        xs[i] -= ux * push;
        ys[i] -= uy * push;
        xs[j] += ux * push;
        ys[j] += uy * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < n; i++) {
    cx += xs[i] / n;
    cy += ys[i] / n;
  }
  return ids.map((_, i) => ({ x: xs[i] - cx, y: ys[i] - cy }));
};

/** Every company on one canvas: each chain gets its own force layout, chains are packed into rows,
 * and unconnected companies go on a ring around them. */
export const layoutNetwork = (graph: AdminGraph): GraphLayout => {
  const compare = byName(graph.companies);
  const chains = graph.groups.map((g) => {
    const points = forceLayout(g.memberIds, graph.links);
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const box = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
    return {
      ids: g.memberIds,
      points,
      box,
      width: box.right - box.left + NETWORK.minGap,
      height: box.bottom - box.top + NETWORK.minGap,
    };
  });

  // Tries each row count and keeps the packing whose overall shape is closest to the map's.
  const pack = (limit: number) => {
    const rows: (typeof chains)[] = [];
    for (const chain of chains) {
      const row = rows.at(-1);
      const used = row ? row.reduce((sum, c) => sum + c.width + NETWORK.groupGap, -NETWORK.groupGap) : 0;
      if (row && used + NETWORK.groupGap + chain.width <= limit) row.push(chain);
      else rows.push([chain]);
    }
    return rows;
  };
  const shapeOf = (rows: (typeof chains)[]) => {
    const width = Math.max(
      ...rows.map((row) => row.reduce((sum, c) => sum + c.width + NETWORK.groupGap, -NETWORK.groupGap)),
    );
    const height = rows.reduce(
      (sum, row) => sum + Math.max(...row.map((c) => c.height)) + NETWORK.groupGap,
      -NETWORK.groupGap,
    );
    return Math.abs(Math.log(width / height / ASPECT));
  };
  const total = chains.reduce((sum, c) => sum + c.width + NETWORK.groupGap, 0);
  const widest = Math.max(0, ...chains.map((c) => c.width));
  let rows = pack(total);
  for (let count = 2; count <= chains.length; count++) {
    const candidate = pack(Math.max(widest, total / count));
    if (shapeOf(candidate) < shapeOf(rows)) rows = candidate;
  }
  const positions = new Map<string, Point>();
  let top = 0;
  for (const row of rows) {
    const height = Math.max(...row.map((c) => c.height));
    let left = 0;
    for (const chain of row) {
      const ox = left - chain.box.left + NETWORK.minGap / 2;
      const oy = top + (height - chain.height) / 2 - chain.box.top + NETWORK.minGap / 2;
      chain.ids.forEach((id, i) => positions.set(id, { x: chain.points[i].x + ox, y: chain.points[i].y + oy }));
      left += chain.width + NETWORK.groupGap;
    }
    top += height + NETWORK.groupGap;
  }

  // Centres the chains on the origin so the ring can be drawn around them.
  const all = [...positions.values()];
  const box = all.length
    ? {
        left: Math.min(...all.map((p) => p.x)),
        right: Math.max(...all.map((p) => p.x)),
        top: Math.min(...all.map((p) => p.y)),
        bottom: Math.max(...all.map((p) => p.y)),
      }
    : { left: 0, right: 0, top: 0, bottom: 0 };
  const mx = (box.left + box.right) / 2;
  const my = (box.top + box.bottom) / 2;
  for (const [id, p] of positions) positions.set(id, { x: Math.round(p.x - mx), y: Math.round(p.y - my) });

  const isolated = [...graph.companies.keys()].filter((id) => graph.roles.get(id) === 'ISOLATED').sort(compare);
  if (isolated.length) {
    // A rounded rectangle (superellipse) just outside the chains, grown until neighbours have room for their names.
    const hw = all.length ? (box.right - box.left) / 2 + NETWORK.ringGap * ASPECT : 1;
    const hh = all.length ? (box.bottom - box.top) / 2 + NETWORK.ringGap : 1;
    const steps = 720;
    const at = (s: number, scale: number) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * s) / steps;
      const c = Math.cos(angle);
      const n = Math.sin(angle);
      return {
        x: scale * hw * Math.sign(c) * Math.sqrt(Math.abs(c)),
        y: scale * hh * Math.sign(n) * Math.sqrt(Math.abs(n)),
      };
    };
    const arcs = (scale: number) => {
      const arc = [0];
      for (let s = 1; s <= steps; s++) {
        const p0 = at(s - 1, scale);
        const p1 = at(s, scale);
        arc.push(arc[s - 1] + Math.hypot(p1.x - p0.x, p1.y - p0.y));
      }
      return arc;
    };
    const needed = isolated.length > 1 ? isolated.length * NETWORK.ringSpacing * 1.1 : 0;
    const scale = Math.max(1, needed / arcs(1)[steps]);
    const arc = arcs(scale);
    // Equal arc length between neighbours, starting at the top and going clockwise.
    let step = 0;
    isolated.forEach((id, i) => {
      const target = (arc[steps] * i) / isolated.length;
      while (arc[step + 1] < target) step++;
      const p = at(step, scale);
      positions.set(id, { x: Math.round(p.x), y: Math.round(p.y) });
    });
  }
  return { positions };
};
