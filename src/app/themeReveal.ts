import { flushSync } from 'react-dom';

export type ThemeRevealOrigin = { x: number; y: number };

type ViewTransitionLike = {
  finished: Promise<void>;
  ready: Promise<void>;
  updateCallbackDone: Promise<void>;
  skipTransition: () => void;
};

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void | Promise<void>) => ViewTransitionLike;
};

/**
 * Android ViewAnimationUtils.createCircularReveal, in the browser.
 *
 * The theme update runs inside a View Transition so the new palette is
 * captured as the incoming snapshot. A clip-path animation then uncovers it
 * from the control that was pressed. Browsers without View Transitions, and
 * users who prefer reduced motion, get the existing instant palette swap.
 */
export function runThemeReveal(origin: ThemeRevealOrigin, update: () => void): void {
  const doc = document as ViewTransitionDocument;
  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!doc.startViewTransition || prefersReducedMotion) {
    update();
    return;
  }

  const root = document.documentElement;
  const distanceX = Math.max(origin.x, window.innerWidth - origin.x);
  const distanceY = Math.max(origin.y, window.innerHeight - origin.y);
  root.style.setProperty('--ui-theme-reveal-x', `${origin.x}px`);
  root.style.setProperty('--ui-theme-reveal-y', `${origin.y}px`);
  root.style.setProperty('--ui-theme-reveal-radius', `${Math.hypot(distanceX, distanceY)}px`);

  try {
    doc.startViewTransition(() => {
      flushSync(update);
    });
  } catch {
    // A browser can expose the method but reject a call (for example while
    // another transition owns the document). The palette change still lands.
    update();
  }
}
