/** Puts focus on the page title when a closed guide leaves nothing focused, so keyboard users start from the page top. */
export function focusPageTitle() {
  requestAnimationFrame(() => {
    if (document.activeElement && document.activeElement !== document.body) return;
    const title = document.querySelector<HTMLElement>('h1');
    if (!title) return;
    title.setAttribute('tabindex', '-1');
    title.focus({ preventScroll: true });
  });
}
