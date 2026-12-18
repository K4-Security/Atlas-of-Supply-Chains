'use client';

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import type { DataSet, Edge, Network, Node, Options } from 'vis-network/standalone';

import { CanvasLoadError } from '@/shared/ui/CanvasLoadError';

export type AdminCanvasHandle = {
  zoomBy: (factor: number) => void;
  focus: (id: string, coveredFrom?: number) => void;
};

export type AdminFitRequest = { ids: string[]; startedAt: number; token: object };

export type Highlight = { selectedId: string | null; related: Set<string> | null; partnerIds: Set<string> };

type AdminVisCanvasProps = {
  nodes: Node[];
  edges: Edge[];
  /** Changes only when the positions change; other updates keep the current view. */
  layoutKey: string;
  label: string;
  fitRequest: AdminFitRequest | null;
  highlight: Highlight;
  onNodeClick: (id: string) => void;
  onBlankClick: () => void;
  ref?: Ref<AdminCanvasHandle>;
};

const MIN_SCALE = 0.15;
const MAX_SCALE = 2.5;
const clamp = (scale: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
const animation = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? false
    : { duration: 300, easingFunction: 'easeInOutQuad' as const };

// Room around the fitted companies for the dots, the names under them and a margin.
const FIT_PAD = { x: 100, top: 50, bottom: 70 };
const MAX_FIT_SCALE = 1.1;
const NARROW_WIDTH = 600;
const NARROW_SCALE = 0.55;

// vis fit() ignores the custom node size, so the box is computed from the laid out positions.
const fitTo = (
  network: Network,
  nodes: DataSet<Node>,
  container: HTMLElement,
  ids: string[] | undefined,
  animate = true,
) => {
  const points = ids ? nodes.get(ids) : nodes.get().filter((node) => !node.hidden);
  if (!points.length || !container.clientWidth) return;
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  for (const node of points) {
    left = Math.min(left, Number(node.x) - FIT_PAD.x);
    right = Math.max(right, Number(node.x) + FIT_PAD.x);
    top = Math.min(top, Number(node.y) - FIT_PAD.top);
    bottom = Math.max(bottom, Number(node.y) + FIT_PAD.bottom);
  }
  const { clientWidth: width, clientHeight: height } = container;
  const fit = clamp(Math.min(width / (right - left), height / (bottom - top), MAX_FIT_SCALE));
  // On a phone the whole network would be unreadable, so names stay legible from the left side; drag for the rest.
  const narrow = width < NARROW_WIDTH && fit < NARROW_SCALE;
  const scale = narrow ? NARROW_SCALE : fit;
  const position = narrow
    ? { x: left + width / 2 / scale, y: top + height / 2 / scale }
    : { x: (left + right) / 2, y: (top + bottom) / 2 };
  network.moveTo({ position, scale, animation: animate ? animation() : false });
};

const OPTIONS: Options = {
  autoResize: true,
  nodes: { chosen: false },
  edges: { chosen: false, selectionWidth: 0, hoverWidth: 0 },
  physics: { enabled: false },
  // Nodes stay where the layout put them, so the same data always looks the same; dragging pans the map.
  interaction: {
    hover: true,
    selectable: false,
    dragNodes: false,
    dragView: true,
    zoomView: true,
    tooltipDelay: 120,
    keyboard: false,
  },
};

export function AdminVisCanvas({
  nodes,
  edges,
  layoutKey,
  label,
  fitRequest,
  highlight,
  onNodeClick,
  onBlankClick,
  ref,
}: AdminVisCanvasProps) {
  const el = useRef<HTMLDivElement>(null);
  const vis = useRef<{ network: Network; nodes: DataSet<Node>; edges: DataSet<Edge>; DataSet: typeof DataSet } | null>(
    null,
  );
  const applied = useRef<string | null>(null);
  const fitted = useRef<object | null>(null);
  const initialDrawn = useRef(false);
  const handlers = useRef({ onNodeClick, onBlankClick });
  const drawing = useRef({ highlight });
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    handlers.current = { onNodeClick, onBlankClick };
  }, [onNodeClick, onBlankClick]);

  useEffect(() => {
    drawing.current = { highlight };
    vis.current?.network.redraw();
  }, [highlight]);

  useEffect(() => {
    let cancelled = false;
    let network: Network | null = null;
    const build = (mod: typeof import('vis-network/standalone')) => {
      if (cancelled || !el.current) return;
      const container = el.current;
      const data = { nodes: new mod.DataSet<Node>(), edges: new mod.DataSet<Edge>() };
      network = new mod.Network(container, data, OPTIONS);
      // The company list view is the keyboard path, so the canvas frame is not a tab stop.
      container.querySelector<HTMLElement>('.vis-network')?.setAttribute('tabindex', '-1');
      const net = network;
      net.on('click', (params: { pointer: { DOM: { x: number; y: number } } }) => {
        const id = net.getNodeAt(params.pointer.DOM);
        if (id !== undefined) handlers.current.onNodeClick(String(id));
        else handlers.current.onBlankClick();
      });
      net.on('hoverNode', () => (container.style.cursor = 'pointer'));
      net.on('blurNode', () => (container.style.cursor = ''));
      net.on('zoom', () => {
        const scale = net.getScale();
        if (scale !== clamp(scale)) net.moveTo({ scale: clamp(scale) });
      });
      vis.current = { network: net, ...data, DataSet: mod.DataSet };
      setReady(true);
    };
    import('vis-network/standalone').then(build).catch((error: unknown) => {
      if (!cancelled) setLoadError(error);
    });
    return () => {
      cancelled = true;
      network?.destroy();
      vis.current = null;
      applied.current = null;
    };
  }, [attempt]);

  useEffect(() => {
    const v = vis.current;
    if (!ready || !v) return;
    if (applied.current !== layoutKey) {
      applied.current = layoutKey;
      // vis retains the original renderer, so read the highlight when it draws.
      type Render = (args: Record<string, unknown>) => unknown;
      const withHighlight = nodes.map((n) => {
        const render = (n as { ctxRenderer?: Render }).ctxRenderer;
        return render
          ? {
              ...n,
              ctxRenderer: (args: Record<string, unknown>) => render({ ...args, highlight: drawing.current.highlight }),
            }
          : n;
      });
      v.nodes = new v.DataSet<Node>(withHighlight);
      v.edges = new v.DataSet<Edge>(edges);
      v.network.setData({ nodes: v.nodes, edges: v.edges });
    } else {
      const edgeIds = new Set(edges.map((edge) => edge.id));
      v.edges.remove(v.edges.getIds().filter((id) => !edgeIds.has(id)));
      v.nodes.update(
        nodes.map((n) => Object.fromEntries(Object.entries(n).filter(([key]) => key !== 'ctxRenderer')) as Node),
      );
      v.edges.update(edges);
    }

    const initial = !initialDrawn.current;
    const searchFit = fitRequest && fitted.current !== fitRequest.token ? fitRequest : null;
    if ((!initial && !searchFit) || !el.current || !nodes.length) return;
    fitTo(v.network, v.nodes, el.current, searchFit?.ids, false);
    if (searchFit) fitted.current = searchFit.token;
    const measureDraw = () => {
      if (initial) {
        initialDrawn.current = true;
        performance.measure('admin-map:initial-display', { start: 0 });
      }
      if (searchFit) performance.measure('admin-map:search-display', { start: searchFit.startedAt });
    };
    v.network.once('afterDrawing', measureDraw);
    v.network.redraw();
    return () => v.network.off('afterDrawing', measureDraw);
  }, [ready, nodes, edges, layoutKey, fitRequest]);

  useImperativeHandle(ref, () => ({
    zoomBy: (factor) => {
      const net = vis.current?.network;
      if (net) net.moveTo({ scale: clamp(net.getScale() * factor), animation: animation() });
    },
    focus: (id, coveredFrom) => {
      const net = vis.current?.network;
      if (!net || !vis.current?.nodes.get(id) || !el.current) return;
      const box = el.current.getBoundingClientRect();
      const covered = coveredFrom === undefined ? 0 : Math.max(0, box.right - coveredFrom);
      // Centre in the part left uncovered; when nearly all is covered (a phone), centre in the whole map.
      const x = covered < box.width * 0.6 ? -covered / 2 : 0;
      net.focus(id, { scale: Math.max(net.getScale(), 0.9), offset: { x, y: 0 }, animation: animation() });
    },
  }));

  return (
    <>
      <div ref={el} role="img" aria-label={label} style={{ position: 'absolute', inset: 0 }} />
      {loadError !== null && (
        <CanvasLoadError
          error={loadError}
          onRetry={() => {
            setLoadError(null);
            setAttempt((n) => n + 1);
          }}
        />
      )}
    </>
  );
}
