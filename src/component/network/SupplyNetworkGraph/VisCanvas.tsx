'use client';

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import type { DataSet, Edge, Network, Node, Options } from 'vis-network/standalone';

import { CanvasLoadError } from '@/shared/ui/CanvasLoadError';

export type VisCanvasHandle = { zoomBy: (factor: number) => void };

type VisCanvasProps = {
  nodes: Node[];
  edges: Edge[];
  layoutKey: string;
  wheelZoom: boolean;
  onNodeClick: (id: string) => void;
  onBlankClick?: () => void;
  trackId?: string | null;
  onTrack?: (position: { x: number; y: number } | null) => void;
  ref?: Ref<VisCanvasHandle>;
};

const MIN_SCALE = 0.2;
const MAX_SCALE = 2;
const clamp = (scale: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
const CAPTION = { x: 70, y: 56 };
const NARROW_WIDTH = 600;
const NARROW_SCALE = 0.6;
const MARGIN = { x: 16, top: 28, bottom: 16 };
const fitView = (net: Network, nodes: DataSet<Node>) => {
  const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  for (const n of nodes.get()) {
    const b = net.getBoundingBox(n.id!);
    box.left = Math.min(box.left, b.left - CAPTION.x);
    box.right = Math.max(box.right, b.right + CAPTION.x);
    box.top = Math.min(box.top, b.top - (Number(n.y) < -1 ? CAPTION.y : 0));
    box.bottom = Math.max(box.bottom, b.bottom + (Number(n.y) < -1 ? 0 : CAPTION.y));
  }
  const { clientWidth, clientHeight } = (net as unknown as { body: { container: HTMLElement } }).body.container;
  const scale = Math.min(
    (clientWidth - MARGIN.x * 2) / (box.right - box.left),
    (clientHeight - MARGIN.top - MARGIN.bottom) / (box.bottom - box.top),
  );
  // A phone-width canvas keeps names readable and centred on your company; dragging sideways shows the rest.
  const fit = clamp(Math.min(Math.max(scale, clientWidth < NARROW_WIDTH ? NARROW_SCALE : 0), 1.2));
  net.moveTo({
    position: { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 - (MARGIN.top - MARGIN.bottom) / 2 / fit },
    scale: fit,
  });
};

const OPTIONS: Options = {
  autoResize: true,
  nodes: { borderWidth: 2, chosen: false },
  edges: { width: 2, smooth: false, chosen: false, selectionWidth: 0, hoverWidth: 0 },
  physics: { enabled: false },
  interaction: {
    hover: true,
    selectable: false,
    dragNodes: true,
    dragView: true,
    zoomView: true,
    tooltipDelay: 150,
    keyboard: false,
  },
};

export function VisCanvas({
  nodes,
  edges,
  layoutKey,
  wheelZoom,
  onNodeClick,
  onBlankClick,
  trackId = null,
  onTrack,
  ref,
}: VisCanvasProps) {
  const el = useRef<HTMLDivElement>(null);
  const vis = useRef<{ network: Network; nodes: DataSet<Node>; edges: DataSet<Edge>; DataSet: typeof DataSet } | null>(
    null,
  );
  const applied = useRef<string | null>(null);
  const userMoved = useRef(false);
  const onClick = useRef(onNodeClick);
  const onBlank = useRef(onBlankClick);
  const track = useRef({ id: trackId, notify: onTrack, last: '' });
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    onClick.current = onNodeClick;
    onBlank.current = onBlankClick;
  }, [onNodeClick, onBlankClick]);

  useEffect(() => {
    track.current = { id: trackId, notify: onTrack, last: '' };
    vis.current?.network.redraw();
  }, [trackId, onTrack]);

  useEffect(() => {
    let cancelled = false;
    let network: Network | null = null;
    const build = (mod: typeof import('vis-network/standalone')) => {
      if (cancelled || !el.current) return;
      const container = el.current;
      const data = { nodes: new mod.DataSet<Node>(), edges: new mod.DataSet<Edge>() };
      network = new mod.Network(container, data, OPTIONS);
      // vis makes its frame a tab stop for its own keyboard handling, which is off; the company list is the keyboard path.
      container.querySelector<HTMLElement>('.vis-network')?.setAttribute('tabindex', '-1');
      const net = network;
      net.on('click', (params: { pointer: { DOM: { x: number; y: number } } }) => {
        const id = net.getNodeAt(params.pointer.DOM);
        if (id !== undefined) onClick.current(String(id));
        else onBlank.current?.();
      });
      net.on('afterDrawing', () => {
        const { id, notify, last } = track.current;
        if (!notify) return;
        const at = id !== null && vis.current?.nodes.get(id) ? net.getPositions([id])[id] : undefined;
        const dom = at ? net.canvasToDOM(at) : null;
        const next = dom ? { x: Math.round(dom.x), y: Math.round(dom.y) } : null;
        const key = next ? `${next.x},${next.y}` : 'none';
        if (key === last) return;
        track.current.last = key;
        notify(next);
      });
      net.on('hoverNode', () => (container.style.cursor = 'pointer'));
      net.on('blurNode', () => (container.style.cursor = ''));
      net.on('resize', () => {
        if (!userMoved.current && vis.current?.nodes.length) fitView(net, vis.current.nodes);
      });
      net.on('dragEnd', () => (userMoved.current = true));
      net.on('zoom', () => {
        userMoved.current = true;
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
    if (!ready || !v || nodes.length === 0) return;
    if (applied.current !== layoutKey) {
      const measure = applied.current === null ? 'supply-map:render-initial' : 'supply-map:render-update';
      const start = performance.now();
      applied.current = layoutKey;
      userMoved.current = false;
      v.nodes = new v.DataSet<Node>(nodes);
      v.edges = new v.DataSet<Edge>(edges);
      v.network.setData({ nodes: v.nodes, edges: v.edges });
      v.network.once('afterDrawing', () => {
        fitView(v.network, v.nodes);
        performance.measure(measure, { start });
      });
      return;
    }
    const edgeIds = new Set(edges.map((edge) => edge.id));
    v.edges.remove(v.edges.getIds().filter((id) => !edgeIds.has(id)));
    v.nodes.update(nodes.map((n) => ({ ...n, x: undefined, y: undefined })));
    v.edges.update(edges);
  }, [ready, nodes, edges, layoutKey]);

  useEffect(() => {
    if (ready) vis.current?.network.setOptions({ interaction: { zoomView: wheelZoom } });
  }, [ready, wheelZoom]);

  useImperativeHandle(ref, () => ({
    zoomBy: (factor) => {
      const net = vis.current?.network;
      userMoved.current = true;
      if (net)
        net.moveTo({
          scale: clamp(net.getScale() * factor),
          animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? false
            : { duration: 200, easingFunction: 'easeInOutQuad' },
        });
    },
  }));

  return (
    <>
      <div ref={el} style={{ position: 'absolute', inset: 0 }} />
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
