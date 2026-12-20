/**
 * Sends a small copy of a product image to the visible basket button, then
 * gives the button a little bounce. Purely decorative: skipped when the person
 * prefers reduced motion or when there is nothing to animate from or to.
 */
export function flyToBasket(source: Element | null | undefined) {
  if (typeof window === 'undefined' || !source) return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const target = [...document.querySelectorAll<HTMLElement>('[data-basket-target]')].find(
    (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden',
  );
  if (!target || typeof target.animate !== 'function') return;

  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (!from.width || !to.width) return;

  const size = Math.min(72, from.width * 0.6);
  const ghost = document.createElement('div');
  const img = source instanceof HTMLImageElement ? source.currentSrc || source.src : '';
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${from.left + from.width / 2 - size / 2}px`,
    top: `${from.top + from.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '999px',
    background: img ? `#829b65 center / cover no-repeat url("${img.replace(/"/g, '%22')}")` : '#829b65',
    boxShadow: '0 8px 24px #1c412d40',
    zIndex: '60',
    pointerEvents: 'none',
  } satisfies Partial<CSSStyleDeclaration>);
  ghost.setAttribute('aria-hidden', 'true');
  document.body.appendChild(ghost);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const flight = ghost.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.35 - 60}px) scale(0.7)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.2)`, opacity: 0.4 },
    ],
    { duration: 650, easing: 'cubic-bezier(0.45, 0, 0.2, 1)' },
  );
  const done = () => {
    ghost.remove();
    target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], {
      duration: 320,
      easing: 'ease-out',
    });
  };
  flight.onfinish = done;
  flight.oncancel = () => ghost.remove();
}
