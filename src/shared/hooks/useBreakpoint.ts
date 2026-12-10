'use client';

import { useSyncExternalStore } from 'react';

import widths from '@/shared/config/breakpoint-widths.json';

export type Breakpoint = 'mobile' | keyof typeof widths;

const QUERIES = {
  compact: `(min-width: ${widths.compact}px)`,
  laptop: `(min-width: ${widths.laptop}px)`,
  desktop: `(min-width: ${widths.desktop}px)`,
} as const;

const getSnapshot = (): Breakpoint => {
  if (window.matchMedia(QUERIES.desktop).matches) return 'desktop';
  if (window.matchMedia(QUERIES.laptop).matches) return 'laptop';
  if (window.matchMedia(QUERIES.compact).matches) return 'compact';
  return 'mobile';
};

const subscribe = (onChange: () => void) => {
  const lists = Object.values(QUERIES).map((q) => window.matchMedia(q));
  lists.forEach((list) => list.addEventListener('change', onChange));
  return () => lists.forEach((list) => list.removeEventListener('change', onChange));
};

const getServerSnapshot = () => null;

/**
 * Subscribes to viewport breakpoint changes.
 *
 * @remarks
 * The server and initial hydration return null because the browser's media queries are unavailable to the server.
 *
 * @example Render a compact placeholder before the breakpoint is known
 *
 * ```tsx
 * const breakpoint = useBreakpoint();
 * return breakpoint === null ? <CompactPlaceholder /> : <ResponsiveContent breakpoint={breakpoint} />;
 * ```
 */
export const useBreakpoint = (): Breakpoint | null =>
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
