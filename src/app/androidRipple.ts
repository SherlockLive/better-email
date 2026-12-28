const rippleTargetSelector = [
  'button',
  'summary',
  '.mobile-mailbox-row',
  '.message-card',
  '.thread-card',
].join(',');

const FALLBACK_CLEANUP_MS = 1000;

/**
 * Material touch ripple for the Android shell.
 *
 * This is the release state of the M3 state layer: a small ink pulse at the
 * pointer, clipped by the control, then faded out. Pointer handling never
 * prevents scrolling/clicking; mouse input and reduced-motion stay untouched
 * (desktop keeps hover/press feedback only). The control opts in implicitly
 * when it lives inside `.app-shell.is-mobile-app`.
 */
export function installAndroidRipple() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return () => {};

  const handleDown = (event: PointerEvent) => {
    if (event.isPrimary === false || event.button !== 0) return;
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const target = event.target instanceof Element
      ? event.target.closest<HTMLElement>(rippleTargetSelector)
      : null;
    if (!target || !target.closest('.app-shell.is-mobile-app')) return;
    if (target.hasAttribute('data-no-ripple')
      || target.matches(':disabled, [aria-disabled="true"], [aria-busy="true"]')
      || target.closest('[inert]')) return;

    const rect = target.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = Math.min(Math.max(event.clientX - rect.left, 0), rect.width);
    const y = Math.min(Math.max(event.clientY - rect.top, 0), rect.height);
    const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));

    const host = target;
    host.classList.add('ui-ripple-host');
    const ripple = document.createElement('span');
    ripple.className = 'ui-ripple';
    ripple.setAttribute('aria-hidden', 'true');
    ripple.style.setProperty('--ui-ripple-x', `${x}px`);
    ripple.style.setProperty('--ui-ripple-y', `${y}px`);
    ripple.style.setProperty('--ui-ripple-size', `${radius * 2}px`);

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      ripple.remove();
      if (!host.querySelector('.ui-ripple')) host.classList.remove('ui-ripple-host');
    };
    ripple.addEventListener('animationend', cleanup, { once: true });
    host.appendChild(ripple);
    window.setTimeout(cleanup, FALLBACK_CLEANUP_MS);
  };

  document.addEventListener('pointerdown', handleDown, { capture: true, passive: true });
  return () => {
    document.removeEventListener('pointerdown', handleDown, true);
  };
}
