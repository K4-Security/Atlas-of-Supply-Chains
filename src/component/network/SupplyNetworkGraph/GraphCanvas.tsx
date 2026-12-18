import { ScrollFade } from '@/shared/ui/ScrollFade';
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';

import type { SupplyStatus } from '@/constants/connection';
import { useCountryName } from '@/shared/hooks/useCountryName';
import { CompanyName } from '@/component/company/CompanyName';
import { supplyStatusPresentation } from '@/lib/connection/tones';
import { Button } from '@/shared/ui/Button';

import { buildTopology, describeGroup, EDGE_STYLE, groupKey, inGroup, type GraphView, type TopoNode } from './layout';
import { NodePopover } from './NodePopover';
import styles from './SupplyNetworkGraph.module.css';
import { VisCanvas, type VisCanvasHandle } from './VisCanvas';

import type { SupplyNetworkGraphProps } from './types';

const ZOOM_STEP = 1.25;
const FONT = { me: 24, tier1: 20, tier2: 18 };
const LABEL_WIDTH = 170;

type Palette = Record<SupplyStatus | 'primary' | 'bg' | 'canvas' | 'text' | 'muted', string> & { font: string };

let paletteCache: Palette | null = null;
const readPalette = (): Palette => {
  if (paletteCache) return paletteCache;
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  paletteCache = {
    CONNECTED: v('--color-status-connected'),
    REQUESTED: v('--color-pending-outline'),
    REJECTED: v('--color-status-rejected'),
    NOT_CONNECTED: v('--color-status-not-connected'),
    primary: v('--color-primary'),
    bg: v('--color-bg'),
    canvas: v('--color-bg-subtle'),
    text: v('--color-text'),
    muted: v('--color-text-muted'),
    font: getComputedStyle(document.body).fontFamily,
  };
  return paletteCache;
};
const noSubscribe = () => () => {};
const usePalette = () => useSyncExternalStore(noSubscribe, readPalette, () => null);

const ARROW_SCALE: Record<SupplyStatus, number> = { CONNECTED: 0.6, REQUESTED: 1, REJECTED: 1, NOT_CONNECTED: 1 };

type CircleDraw = {
  radius: number;
  stroke: string;
  palette: Palette;
  count?: string;
  caption: string;
  fontSize: number;
  bold?: boolean;
  sub?: string;
  above?: boolean;
  fill: string;
  textColor: string;
  border?: number;
  dashed?: boolean;
};

const wrapText = (ctx: CanvasRenderingContext2D, text: string) =>
  text.split('\n').flatMap((part) =>
    part.split(' ').reduce<string[]>((lines, word) => {
      const last = lines.at(-1);
      if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= LABEL_WIDTH)
        return [...lines.slice(0, -1), `${last} ${word}`];
      return [...lines, word];
    }, []),
  );

const circleRenderer =
  ({
    radius,
    stroke,
    palette,
    count,
    caption,
    fontSize,
    bold = false,
    sub,
    above = false,
    fill,
    textColor,
    border = 4,
    dashed = false,
  }: CircleDraw) =>
  ({ ctx, x, y, state }: { ctx: CanvasRenderingContext2D; x: number; y: number; state: { hover: boolean } }) => ({
    drawNode() {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = state.hover ? border + 2 : border;
      ctx.strokeStyle = state.hover ? palette.primary : stroke;
      if (dashed) ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (count !== undefined) {
        ctx.fillStyle = fill === palette.bg ? palette.text : palette.bg;
        ctx.font = `700 ${Math.round(Math.max(22, radius * 0.8))}px ${palette.font}`;
        ctx.fillText(count, x, y + 1);
      }
      const font = `${bold ? 700 : 500} ${fontSize}px ${palette.font}`;
      ctx.font = font;
      const lines = [
        ...wrapText(ctx, caption).map((text) => ({ text, font })),
        ...(sub ? [{ text: sub, font: `500 ${FONT.tier2}px ${palette.font}` }] : []),
      ];
      const lineHeight = fontSize * 1.2;
      const first = above
        ? y - radius - border - lineHeight * (lines.length - 0.5)
        : y + radius + border + lineHeight * 0.7;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 6;
      ctx.strokeStyle = palette.canvas;
      ctx.fillStyle = textColor;
      lines.forEach((line, i) => {
        ctx.font = line.font;
        ctx.strokeText(line.text, x, first + i * lineHeight);
        ctx.fillText(line.text, x, first + i * lineHeight);
      });
    },
    nodeDimensions: { width: radius * 2, height: radius * 2 },
  });

export function GraphCanvas({
  network,
  nodes: shown = network.nodes,
  size,
  direction = 'all',
  selectedId = null,
  onSelect,
  detail,
  onDeselect,
  onExpand,
}: SupplyNetworkGraphProps & { onExpand?: () => void }) {
  const t = useTranslations('network');
  const tConnection = useTranslations('connection');
  const palette = usePalette();
  const canvas = useRef<VisCanvasHandle>(null);
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const [view, setView] = useState<GraphView>({ mode: 'overview' });
  const [viewFor, setViewFor] = useState(direction);
  if (viewFor !== direction) {
    setViewFor(direction);
    setView({ mode: 'overview' });
  }
  if (view.mode === 'group' && !shown.some((n) => inGroup(n, view.key))) setView({ mode: 'overview' });
  const selectedNode = network.nodes.find((n) => n.id === selectedId);
  const openGroup = useCallback((key: string) => setView({ mode: 'group', key }), []);
  const topo = useMemo(() => buildTopology(network, shown, view), [network, shown, view]);
  const layoutKey = topo.nodes.map((n) => `${n.id}@${n.kind === 'company' ? n.node.side : ''}`).join('|');
  const holder = useMemo(() => {
    const node = network.nodes.find((n) => n.id === selectedId);
    if (!node || topo.nodes.some((n) => n.id === node.id)) return null;
    return topo.nodes.find((n) => n.kind === 'cluster' && inGroup(node, n.key))?.id ?? null;
  }, [network, selectedId, topo]);
  const areaLabel = useCallback((s: 'DOWN' | 'UP', tr: number | string) => t(`area.${s}`, { tier: tr }), [t]);
  const countryName = useCountryName();
  type Cluster = Extract<TopoNode, { kind: 'cluster' }>;
  const clusterCaption = useCallback(
    (c: Pick<Cluster, 'side' | 'tier' | 'status' | 'parentName' | 'country'>) =>
      c.tier === 2
        ? t('cluster.children', { parent: c.parentName ?? '***' })
        : c.country
          ? `${areaLabel(c.side, c.tier)} · ${countryName(c.country === '-' ? null : c.country) ?? t('cluster.noCountry')}`
          : `${areaLabel(c.side, c.tier)} · ${tConnection(`status.supply.${c.status}`)}`,
    [t, tConnection, areaLabel, countryName],
  );
  const clusterLabel = useCallback(
    (c: Cluster) =>
      c.tier === 1 && !c.country
        ? t('cluster.open', {
            area: areaLabel(c.side, c.tier).toLowerCase(),
            status: tConnection(`status.supply.${c.status}`).toLowerCase(),
            count: c.count,
          })
        : t('cluster.openOther', { name: clusterCaption(c), count: c.count }),
    [t, tConnection, areaLabel, clusterCaption],
  );
  const currentGroup = useMemo(() => {
    if (view.mode !== 'group') return null;
    const info = describeGroup(network, view.key);
    const count = shown.filter((n) => inGroup(n, view.key)).length;
    return t('cluster.current', { name: clusterCaption({ ...info, status: info.status ?? 'CONNECTED' }), count });
  }, [view, network, shown, t, clusterCaption]);

  const tier1Count = useMemo(() => shown.filter((n) => n.tier === 1).length, [shown]);
  // A company with no connected partner yet is drawn as an open, dashed outline.
  const unconnected = !network.nodes.some((n) => n.tier === 1 && n.status === 'CONNECTED');
  const vis = useMemo(() => {
    if (!palette) return { nodes: [], edges: [] };
    const nodes = topo.nodes.map((n) => {
      const base = { id: n.id, x: n.x, y: n.y, shape: 'custom' };
      const draw = { palette, fill: palette.bg, textColor: palette.text, above: n.y < -1 };
      if (n.kind === 'me') {
        return {
          ...base,
          fixed: true,
          title: `${n.name} · ${t('meCount', { count: tier1Count })}`,
          ctxRenderer: circleRenderer({
            ...draw,
            radius: 38,
            count: String(tier1Count),
            caption: n.name,
            sub: t('me'),
            fontSize: FONT.me,
            bold: true,
            ...(unconnected ? { stroke: palette.muted, dashed: true } : { stroke: palette.muted, fill: palette.muted }),
          }),
        };
      }
      if (n.kind === 'cluster') {
        return {
          ...base,
          title: clusterLabel(n),
          ctxRenderer: circleRenderer({
            ...draw,
            radius: Math.min(50, 22 + Math.sqrt(n.count) * 6),
            count: String(n.count),
            caption: clusterCaption(n).replaceAll(' · ', '\n'),
            fontSize: FONT.tier1,
            stroke: n.id === holder ? palette.primary : palette[n.status],
          }),
        };
      }
      const c = n.node;
      const selected = n.id === selectedId;
      return {
        ...base,
        title: `${c.name} · Tier ${c.tier} · ${tConnection(`status.supply.${c.status}`)}`,
        ctxRenderer: circleRenderer({
          ...draw,
          radius: (c.tier === 1 ? 19 : 14) + (selected ? 4 : 0),
          caption: c.name,
          fontSize: c.tier === 1 ? FONT.tier1 : FONT.tier2,
          bold: selected || c.tier === 1,
          stroke: selected ? palette.primary : palette[c.status],
          fill: selected ? palette.primary : palette.bg,
          textColor: selected ? palette.primary : palette.text,
        }),
      };
    });
    const edges = topo.edges.map((e) => ({
      id: e.id,
      from: e.from,
      to: e.to,
      color: { color: palette[e.status], hover: palette[e.status], highlight: palette[e.status] },
      width: EDGE_STYLE[e.status].width,
      dashes: EDGE_STYLE[e.status].dashes,
      arrows: { to: { enabled: true, scaleFactor: ARROW_SCALE[e.status] } },
    }));
    return { nodes, edges };
  }, [palette, topo, tier1Count, unconnected, selectedId, holder, t, tConnection, clusterCaption, clusterLabel]);

  const onNodeClick = useCallback(
    (id: string) => {
      const hit = topo.nodes.find((n) => n.id === id);
      if (hit?.kind === 'cluster') openGroup(hit.key);
      else if (hit?.kind === 'company') onSelect?.(id);
    },
    [topo, openGroup, onSelect],
  );

  return (
    <div className="u-stack-sm">
      <div className={styles.viewBar}>
        <span className="u-muted">{currentGroup}</span>
        <div className={styles.toolbar}>
          {view.mode !== 'overview' && (
            <Button variant="link" onClick={() => setView({ mode: 'overview' })}>
              {t('cluster.back')}
            </Button>
          )}
          {selectedNode && view.mode === 'overview' && holder && (
            <Button variant="link" onClick={() => openGroup(groupKey(selectedNode))}>
              {t('cluster.showSelected', { name: selectedNode.name })}
            </Button>
          )}
          <Button
            variant="tertiary"
            aria-label={t('zoomOut')}
            title={t('zoomOut')}
            onClick={() => canvas.current?.zoomBy(1 / ZOOM_STEP)}
          >
            −
          </Button>
          <Button
            variant="tertiary"
            aria-label={t('zoomIn')}
            title={t('zoomIn')}
            onClick={() => canvas.current?.zoomBy(ZOOM_STEP)}
          >
            +
          </Button>
          {onExpand && (
            <Button variant="tertiary" onClick={onExpand}>
              {t('expand')}
            </Button>
          )}
        </div>
      </div>
      <div className={styles.canvas} data-size={size} role="group" aria-label={t('graphLabel')}>
        <VisCanvas
          ref={canvas}
          nodes={vis.nodes}
          edges={vis.edges}
          layoutKey={layoutKey}
          wheelZoom={size !== 'compact'}
          onNodeClick={onNodeClick}
          onBlankClick={onDeselect}
          trackId={detail ? (holder ?? selectedId) : null}
          onTrack={detail ? setAnchor : undefined}
        />
        {direction !== 'suppliers' && <span className={`${styles.half} ${styles.upstream}`}>{t('half.upstream')}</span>}
        {direction !== 'customers' && (
          <span className={`${styles.half} ${styles.downstream}`}>{t('half.downstream')}</span>
        )}
        <ScrollFade className={styles.keyList}>
          <ul className={styles.keyItems} aria-label={t('keyList')}>
            {topo.nodes.map((n) =>
              n.kind === 'cluster' ? (
                <li key={n.id}>
                  <Button variant="unstyled" type="button" className={styles.keyItem} onClick={() => openGroup(n.key)}>
                    {clusterLabel(n)}
                  </Button>
                </li>
              ) : n.kind === 'company' && onSelect ? (
                <li key={n.id}>
                  <Button
                    variant="unstyled"
                    type="button"
                    className={styles.keyItem}
                    aria-pressed={n.id === selectedId}
                    onClick={() => onSelect(n.id)}
                  >
                    {n.node.masked ? (
                      <span>{n.node.name}</span>
                    ) : (
                      <CompanyName
                        name={n.node.name}
                        identifierStatus={n.node.identifierStatus}
                        validity={n.node.validity}
                      />
                    )}
                    <span className="u-small u-muted">
                      Tier {n.node.tier} ·{' '}
                      {tConnection(supplyStatusPresentation(n.node.status, n.node.direct?.disconnected).label)}
                    </span>
                  </Button>
                </li>
              ) : null,
            )}
          </ul>
        </ScrollFade>
        {detail && onDeselect && (
          <NodePopover key={selectedId} position={anchor} onClose={onDeselect}>
            {detail}
          </NodePopover>
        )}
      </div>
    </div>
  );
}
