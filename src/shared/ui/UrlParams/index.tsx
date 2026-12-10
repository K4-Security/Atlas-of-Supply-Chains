'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

import { FOCUS_PARAM } from '@/shared/config/linkTarget';

/** Names the focused record and optional item and tab carried by a deep link. */
export type FocusParams = { id: string | null; item: string | null; tab?: string | null };

type UrlParamsProps = { onChange: (params: FocusParams) => void };

function Reader({ onChange }: UrlParamsProps) {
  const params = useSearchParams();
  const id = params.get(FOCUS_PARAM.id);
  const item = params.get(FOCUS_PARAM.item);
  const tab = params.get(FOCUS_PARAM.tab);
  useEffect(() => onChange({ id, item, tab }), [id, item, tab, onChange]);
  return null;
}

/**
 * Reports the current focus parameters without rendering visible content.
 *
 * @remarks
 * A Suspense boundary isolates the client search-parameter reader from its surrounding route.
 */
export function UrlParams({ onChange }: UrlParamsProps) {
  return (
    <Suspense fallback={null}>
      <Reader onChange={onChange} />
    </Suspense>
  );
}
