'use client';

import { useLayoutEffect, useRef, useState } from 'react';

import styles from './HeroScene.module.css';

type Branch = { key: string; d: string };

/** Measures laid-out cards in the browser to anchor branch paths. Stacked layouts omit the overlay. */
export function HeroBranches() {
  const ref = useRef<SVGSVGElement>(null);
  const [branches, setBranches] = useState<Branch[]>([]);

  useLayoutEffect(() => {
    const svg = ref.current;
    const scene = svg?.parentElement;
    if (!svg || !scene) return;

    const draw = () => {
      const hub = scene.querySelector('[data-hub]');
      if (!hub || getComputedStyle(svg).display === 'none') {
        setBranches([]);
        return;
      }
      const box = scene.getBoundingClientRect();
      const h = hub.getBoundingClientRect();
      const end = { x: h.left + h.width / 2 - box.left, y: h.top + h.height / 2 - box.top };
      const next = [...scene.querySelectorAll<HTMLElement>('[data-chain]')].flatMap((chain) => {
        const tier = chain.querySelector("[data-tier='1']")?.getBoundingClientRect();
        if (!tier) return [];
        const left = tier.left + tier.width / 2 - box.left < end.x;
        const start = { x: (left ? tier.right : tier.left) - box.left, y: tier.top + tier.height / 2 - box.top };
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const d = `M${start.x} ${start.y}C${start.x + dx * 0.75} ${start.y} ${end.x - dx * 0.15} ${end.y - dy * 0.55} ${end.x} ${end.y}`;
        return [{ key: chain.dataset.chain ?? '', d }];
      });
      setBranches(next);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(scene);
    // The panels rise into place; measure again once they have settled.
    scene.addEventListener('animationend', draw);
    return () => {
      observer.disconnect();
      scene.removeEventListener('animationend', draw);
    };
  }, []);

  return (
    <svg ref={ref} className={styles.branches} aria-hidden="true" focusable="false">
      {branches.map(({ key, d }, i) => (
        <g key={key} data-chain={key}>
          <path className={styles.branch} d={d} />
          <path className={styles.pulse} d={d} pathLength={100} style={{ animationDelay: `${i * 0.9}s` }} />
          <path className={styles.pulse} d={d} pathLength={100} style={{ animationDelay: `${i * 0.9 + 1.8}s` }} />
        </g>
      ))}
    </svg>
  );
}
