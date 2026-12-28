import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installAndroidRipple } from './androidRipple';

function touchPointer(target: EventTarget, x: number, y: number) {
  const event = new MouseEvent('pointerdown', {
    bubbles: true,
    cancelable: true,
    button: 0,
    clientX: x,
    clientY: y,
  });
  Object.defineProperties(event, {
    pointerType: { value: 'touch' },
    pointerId: { value: 1 },
    isPrimary: { value: true },
  });
  target.dispatchEvent(event);
  return event;
}

describe('installAndroidRipple', () => {
  let dispose: () => void;
  let action: HTMLButtonElement;

  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = `
      <div class="app-shell is-mobile-app">
        <button id="action"><span id="label">Compose</span></button>
      </div>`;
    action = document.querySelector<HTMLButtonElement>('#action')!;
    vi.spyOn(action, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 20, 100, 48));
    dispose = installAndroidRipple();
  });

  afterEach(() => {
    dispose();
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('adds a ripple at the touch point and cleans it up after the animation', () => {
    touchPointer(action.querySelector('#label')!, 60, 40);

    const ripple = action.querySelector<HTMLElement>('.ui-ripple');
    expect(ripple).not.toBeNull();
    expect(action.classList.contains('ui-ripple-host')).toBe(true);
    expect(ripple?.style.getPropertyValue('--ui-ripple-x')).toBe('50px');
    expect(ripple?.style.getPropertyValue('--ui-ripple-y')).toBe('20px');
    expect(ripple?.style.getPropertyValue('--ui-ripple-size')).toMatch(/px$/);

    ripple!.dispatchEvent(new Event('animationend'));
    expect(action.querySelector('.ui-ripple')).toBeNull();
    expect(action.classList.contains('ui-ripple-host')).toBe(false);
  });

  it('ignores mouse input, disabled controls, and non-mobile shells', () => {
    const mouse = new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 30, clientY: 30 });
    Object.defineProperties(mouse, { pointerType: { value: 'mouse' }, isPrimary: { value: true } });
    action.dispatchEvent(mouse);
    expect(action.querySelector('.ui-ripple')).toBeNull();

    action.setAttribute('aria-disabled', 'true');
    touchPointer(action, 30, 30);
    expect(action.querySelector('.ui-ripple')).toBeNull();
    action.removeAttribute('aria-disabled');

    const shell = document.querySelector('.app-shell')!;
    shell.classList.remove('is-mobile-app');
    touchPointer(action, 30, 30);
    expect(action.querySelector('.ui-ripple')).toBeNull();
  });

  it('skips the ink pulse when reduced motion is preferred', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })));
    touchPointer(action, 30, 30);
    expect(action.querySelector('.ui-ripple')).toBeNull();
    vi.unstubAllGlobals();
  });
});
