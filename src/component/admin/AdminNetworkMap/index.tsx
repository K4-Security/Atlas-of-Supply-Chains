'use client';

import { useCallback, useMemo, useRef, useState, type Ref } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import type { Edge, Node } from 'vis-network/standalone';

import type { AdminGraph, AdminRole, GraphLayout } from '@/lib/admin/graph';
import { NETWORK } from '@/lib/admin/graph';
import type { AdminLink } from '@/schema/admin';

import { AdminVisCanvas, type AdminCanvasHandle, type AdminFitRequest, type Highlight } from './AdminVisCanvas';
import styles from './AdminNetworkMap.module.css';

export type { AdminCanvasHandle } from './AdminVisCanvas';

type Palette = Record<AdminRole, { line: string; fill: string }> & {
  text: string;
  muted: string;
  link: string;
  request: string;
  selected: string;
  halo: string;
  font: string;
};

const readPalette = (root: HTMLElement): Palette => {
  const css = getComputedStyle(root);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    SUPPLIER: { line: v('--admin-role-supplier'), fill: v('--admin-role-supplier-subtle') },
    BOTH: { line: v('--admin-role-both'), fill: v('--admin-role-both-subtle') },
    CUSTOMER: { line: v('--admin-role-customer'), fill: v('--admin-role-customer-subtle') },
    ISOLATED: { line: v('--admin-role-isolated'), fill: v('--admin-role-isolated-subtle') },
    text: v('--color-text'),
    muted: v('--color-text-muted'),
    link: v('--admin-link'),
    request: v('--admin-link-request'),
    selected: v('--admin-selected'),
    halo: v('--color-bg-subtle'),
    font: getComputedStyle(document.body).fontFamily,
  };
};

const ellipsize = (ctx: CanvasRenderingContext2D, text: string, width: number) => {
  if (ctx.measureText(text).width <= width) return text;
  let end = text.length;
  while (end > 1 && ctx.measureText(`${text.slice(0, end)}…`).width > width) end--;
  return `${text.slice(0, end)}…`;
};

/** Partners shown around a search match stay readable but step back behind it. */
const PARTNER_OPACITY = 0.5;

type NodeDraw = { id: string; name: string; role: AdminRole; radius: number; palette: Palette };

/** Busier companies get a larger dot, capped so hubs do not cover their neighbours. */
const radiusOf = (links: number) => 9 + Math.min(links, 10) * 1.2;

// vis keeps a custom node's first renderer, so the canvas passes the current highlight in at draw time.
// The name is an external label, which vis draws after every line and arrow, so no line crosses it.
const nodeRenderer =
  ({ id, name, role, radius, palette }: NodeDraw) =>
  ({
    ctx,
    x,
    y,
    state,
    highlight,
  }: {
    ctx: CanvasRenderingContext2D;
    x: number;
    y: number;
    state: { hover: boolean };
    highlight: Highlight;
  }) => {
    const { selectedId, related, partnerIds } = highlight;
    const selected = id === selectedId;
    // A selection decides the emphasis while there is one; otherwise the search does.
    const opacity = related ? (related.has(id) ? 1 : 0.18) : partnerIds.has(id) ? PARTNER_OPACITY : 1;
    return {
      drawNode() {
        const tone = palette[role];
        ctx.save();
        ctx.globalAlpha = opacity;
        if (selected) {
          ctx.beginPath();
          ctx.arc(x, y, radius + 6, 0, Math.PI * 2);
          ctx.lineWidth = 3;
          ctx.strokeStyle = palette.selected;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = tone.line;
        ctx.fill();
        if (state.hover) {
          ctx.lineWidth = 3;
          ctx.strokeStyle = tone.fill;
          ctx.stroke();
        }
        ctx.restore();
      },
      drawExternalLabel() {
        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.textAlign = 'center';
        ctx.font = `${selected ? 700 : 600} 12px ${palette.font}`;
        ctx.textBaseline = 'top';
        const label = ellipsize(ctx, name, NETWORK.labelWidth);
        ctx.lineJoin = 'round';
        ctx.lineWidth = 4;
        ctx.strokeStyle = palette.halo;
        ctx.strokeText(label, x, y + radius + 5);
        ctx.fillStyle = role === 'ISOLATED' ? palette.muted : palette.text;
        ctx.fillText(label, x, y + radius + 5);
        ctx.restore();
      },
      nodeDimensions: { width: radius * 2, height: radius * 2 },
    };
  };

const tooltip = (lines: string[]) => {
  const el = document.createElement('div');
  el.className = styles.tooltip;
  lines.forEach((line, i) => {
    const row = document.createElement('div');
    row.textContent = line;
    if (i === 0) row.className = styles.tooltipTitle;
    el.append(row);
  });
  return el;
};

type AdminNetworkMapProps = {
  graph: AdminGraph;
  layout: GraphLayout;
  /** Companies that pass the filters; the others are hidden but keep their place. */
  visibleIds: Set<string>;
  /** Visible companies that are only there as partners of a search match. */
  partnerIds: Set<string>;
  fitRequest: AdminFitRequest | null;
  showRequests: boolean;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  ref?: Ref<AdminCanvasHandle>;
};

export function AdminNetworkMap({
  graph,
  layout,
  visibleIds,
  partnerIds,
  fitRequest,
  showRequests,
  selectedId,
  onSelect,
  ref,
}: AdminNetworkMapProps) {
  const t = useTranslations('admin');
  const format = useFormatter();
  const root = useRef<HTMLDivElement>(null);
  const [palette, setPalette] = useState<Palette | null>(null);
  const measure = useCallback((node: HTMLDivElement | null) => {
    root.current = node;
    if (node) setPalette(readPalette(node));
  }, []);

  const layoutKey = useMemo(
    () =>
      [...layout.positions.entries()]
        .map(([id, p]) => `${id}:${graph.companies.get(id)?.name}:${graph.roles.get(id)}:${p.x},${p.y}`)
        .join(';'),
    [layout, graph],
  );

  const related = useMemo(() => {
    if (!selectedId) return null;
    return new Set([
      selectedId,
      ...(graph.suppliersOf.get(selectedId) ?? []),
      ...(graph.customersOf.get(selectedId) ?? []),
    ]);
  }, [graph, selectedId]);

  const highlight = useMemo<Highlight>(() => ({ selectedId, related, partnerIds }), [selectedId, related, partnerIds]);
  const nodes = useMemo<Node[]>(() => {
    if (!palette) return [];
    return [...layout.positions.entries()].map(([id, p]) => {
      const company = graph.companies.get(id)!;
      const role = graph.roles.get(id)!;
      const ups = graph.suppliersOf.get(id)?.length ?? 0;
      const downs = graph.customersOf.get(id)?.length ?? 0;
      const radius = radiusOf(ups + downs);
      return {
        id,
        x: p.x,
        y: p.y,
        shape: 'custom',
        hidden: !visibleIds.has(id),
        title: tooltip([company.name, t('tooltip.links', { suppliers: ups, customers: downs })]),
        ctxRenderer: nodeRenderer({ id, name: company.name, role, radius, palette }),
      } as Node;
    });
  }, [palette, layout, graph, visibleIds, t]);

  const edges = useMemo<Edge[]>(() => {
    if (!palette) return [];
    const toEdge = (link: AdminLink, request: boolean): Edge => {
      const supplier = graph.companies.get(link.supplierId)!.name;
      const customer = graph.companies.get(link.customerId)!.name;
      const incident = selectedId !== null && (link.supplierId === selectedId || link.customerId === selectedId);
      const faded = selectedId !== null && !incident;
      const base = request ? palette.request : palette.link;
      return {
        id: `${request ? 'req' : 'link'}-${link.id}`,
        from: link.supplierId,
        to: link.customerId,
        // Lines between two partners are left out, so the search shows only the match's own links.
        hidden:
          !visibleIds.has(link.supplierId) ||
          !visibleIds.has(link.customerId) ||
          (!incident && partnerIds.has(link.supplierId) && partnerIds.has(link.customerId)),
        arrows: { to: { enabled: true, scaleFactor: 0.6 } },
        dashes: request ? [8, 6] : false,
        width: incident ? 2.5 : 1.5,
        // Selection fades the other lines but keeps every line's own colour, so direction and kind stay readable.
        color: { color: base, opacity: faded ? 0.15 : 1, inherit: false },
        smooth: { enabled: true, type: 'curvedCW', roundness: 0.12 },
        title: tooltip([
          t('tooltip.edge', { supplier, customer }),
          ...(request ? [t('tooltip.requested')] : []),
          t('tooltip.since', { date: format.dateTime(new Date(link.since), { dateStyle: 'medium' }) }),
        ]),
      };
    };
    const requests = showRequests ? graph.requests : [];
    return [...graph.links.map((l) => toEdge(l, false)), ...requests.map((l) => toEdge(l, true))];
  }, [palette, graph, visibleIds, partnerIds, selectedId, showRequests, t, format]);

  return (
    <div ref={measure} className={styles.root}>
      <div className={styles.canvas}>
        <AdminVisCanvas
          ref={ref}
          nodes={nodes}
          edges={edges}
          layoutKey={layoutKey}
          label={t('map.canvasLabel')}
          fitRequest={fitRequest}
          highlight={highlight}
          onNodeClick={onSelect}
          onBlankClick={() => onSelect(null)}
        />
      </div>
      <Legend />
    </div>
  );
}

function Legend() {
  const t = useTranslations('admin');
  const roles = ['SUPPLIER', 'BOTH', 'CUSTOMER', 'ISOLATED'] as const;
  return (
    <div className={styles.legend}>
      <h3 className="visually-hidden">{t('legend.title')}</h3>
      <ul className={styles.legendList}>
        {roles.map((role) => (
          <li key={role} className={styles.legendItem}>
            <span className={styles.legendNode} data-role={role} aria-hidden="true" />
            {t(`legend.${role}`)}
          </li>
        ))}
        <li className={styles.legendItem}>
          <span className={styles.legendSelected} aria-hidden="true" />
          {t('legend.selected')}
        </li>
        <li className={styles.legendItem}>
          <span className={styles.legendLine} data-kind="connected" aria-hidden="true" />
          {t('legend.connected')}
        </li>
        <li className={styles.legendItem}>
          <span className={styles.legendLine} data-kind="requested" aria-hidden="true" />
          {t('legend.requested')}
        </li>
      </ul>
    </div>
  );
}
