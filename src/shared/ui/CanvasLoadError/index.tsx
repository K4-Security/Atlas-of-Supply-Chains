'use client';

import { ErrorState } from '../ErrorState';
import styles from './CanvasLoadError.module.css';

/** Covers a graph canvas whose library could not be downloaded, without taking down the rest of the page. */
export function CanvasLoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className={styles.cover}>
      <ErrorState error={error} ns="common" onRetry={onRetry} />
    </div>
  );
}
