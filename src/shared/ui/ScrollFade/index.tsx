'use client';

import { useLayoutEffect, useRef, type ReactElement } from 'react';

import styles from './ScrollFade.module.css';

type ScrollFadeProps = {
  children: ReactElement;
  className?: string;
  surface?: 'default' | 'subtle';
};

/** Wrap one scroll viewport so the fade stays above its bottom edge. */
export function ScrollFade({ children, className, surface = 'default' }: ScrollFadeProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    const viewport = root?.firstElementChild;
    if (!root || !(viewport instanceof HTMLElement)) return;

    const update = () => {
      const remaining = viewport.scrollHeight - viewport.clientHeight - Math.max(0, viewport.scrollTop);
      root.toggleAttribute('data-scroll-fade-visible', viewport.clientHeight > 0 && remaining > 1);
      // Keep the fade off native scrollbars, including left-side scrollbars.
      root.style.setProperty('--scroll-fade-left', `${viewport.clientLeft}px`);
      root.style.setProperty(
        '--scroll-fade-right',
        `${viewport.offsetWidth - viewport.clientWidth - viewport.clientLeft}px`,
      );
    };

    const resize = new ResizeObserver(update);
    const observeContent = () => {
      resize.disconnect();
      resize.observe(viewport);
      for (const child of viewport.children) resize.observe(child);
    };
    const mutation = new MutationObserver((records) => {
      if (records.some(({ target, type }) => target === viewport && type === 'childList')) observeContent();
      update();
    });

    observeContent();
    mutation.observe(viewport, { subtree: true, childList: true, characterData: true });
    viewport.addEventListener('scroll', update, { passive: true });
    update();

    return () => {
      viewport.removeEventListener('scroll', update);
      mutation.disconnect();
      resize.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      className={className ? `${styles.root} ${className}` : styles.root}
      data-scroll-fade-surface={surface}
    >
      {children}
    </div>
  );
}
