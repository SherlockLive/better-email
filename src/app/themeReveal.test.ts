import { afterEach, describe, expect, it, vi } from 'vitest';
import { runThemeReveal } from './themeReveal';

type TransitionDocument = {
  startViewTransition?: (update: () => void | Promise<void>) => unknown;
};

function stubTransition() {
  const transition = {
    finished: Promise.resolve(),
    ready: Promise.resolve(),
    updateCallbackDone: Promise.resolve(),
    skipTransition: vi.fn(),
  };
  const start = vi.fn((update: () => void | Promise<void>) => {
    void update();
    return transition;
  });
  (document as unknown as TransitionDocument).startViewTransition = start;
  return start;
}

describe('runThemeReveal', () => {
  afterEach(() => {
    delete (document as unknown as TransitionDocument).startViewTransition;
    document.documentElement.style.removeProperty('--ui-theme-reveal-x');
    document.documentElement.style.removeProperty('--ui-theme-reveal-y');
    document.documentElement.style.removeProperty('--ui-theme-reveal-radius');
    vi.unstubAllGlobals();
  });

  it('updates the theme immediately when View Transitions are unavailable', () => {
    const update = vi.fn();
    runThemeReveal({ x: 20, y: 30 }, update);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('starts a View Transition from the pressed control and sets the reveal origin', () => {
    const start = stubTransition();
    const update = vi.fn();
    runThemeReveal({ x: 40, y: 60 }, update);
    expect(start).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(1);
    expect(document.documentElement.style.getPropertyValue('--ui-theme-reveal-x')).toBe('40px');
    expect(document.documentElement.style.getPropertyValue('--ui-theme-reveal-y')).toBe('60px');
    expect(document.documentElement.style.getPropertyValue('--ui-theme-reveal-radius')).toMatch(/px$/);
  });

  it('skips the reveal when reduced motion is preferred', () => {
    const start = stubTransition();
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })));
    const update = vi.fn();
    runThemeReveal({ x: 40, y: 60 }, update);
    expect(start).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledTimes(1);
  });
});
