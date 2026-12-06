import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import useZoomPan, { MAX_SCALE, MIN_SCALE } from './useZoomPan';

const stageRect = {
  bottom: 400,
  height: 400,
  left: 0,
  right: 400,
  toJSON: () => ({}),
  top: 0,
  width: 400,
  x: 0,
  y: 0,
} as DOMRect;

const createStageElement = (): HTMLElement => {
  const element = document.createElement('div');
  element.getBoundingClientRect = () => stageRect;
  element.setPointerCapture = vi.fn();
  element.releasePointerCapture = vi.fn();
  element.hasPointerCapture = vi.fn().mockReturnValue(true);
  return element;
};

const pointerEvent = ({
  altKey = false,
  clientX = 200,
  clientY = 200,
  pointerId = 1,
  target,
}: {
  altKey?: boolean;
  clientX?: number;
  clientY?: number;
  pointerId?: number;
  target?: HTMLElement;
}): React.PointerEvent<HTMLElement> => {
  const currentTarget = createStageElement();

  return {
    altKey,
    clientX,
    clientY,
    currentTarget,
    pointerId,
    target: target ?? currentTarget,
  } as unknown as React.PointerEvent<HTMLElement>;
};

describe('useZoomPan', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('zooms in and out via toolbar controls and resets', () => {
    const { result } = renderHook(() => useZoomPan());

    expect(result.current.scale).toBe(MIN_SCALE);
    expect(result.current.canZoomOut).toBe(false);
    expect(result.current.isTransformed).toBe(false);

    act(() => {
      result.current.zoomIn();
    });

    expect(result.current.scale).toBeCloseTo(1.25);
    expect(result.current.canZoomOut).toBe(true);
    expect(result.current.isZoomed).toBe(true);
    expect(result.current.isTransformed).toBe(true);

    act(() => {
      result.current.zoomOut();
    });

    expect(result.current.scale).toBe(MIN_SCALE);
    expect(result.current.offset).toEqual({ x: 0, y: 0 });

    act(() => {
      result.current.setScalePercent({ percent: 250 });
    });
    expect(result.current.scale).toBeCloseTo(2.5);

    act(() => {
      result.current.setScalePercent({ percent: Number.NaN });
    });
    expect(result.current.scale).toBeCloseTo(2.5);

    act(() => {
      result.current.setScalePercent({ percent: 50 });
    });
    expect(result.current.scale).toBe(MIN_SCALE);

    act(() => {
      result.current.setScalePercent({ percent: 9999 });
      result.current.reset();
    });
    expect(result.current.scale).toBe(MIN_SCALE);
    expect(result.current.canZoomIn).toBe(true);
  });

  it('clamps absolute zoom to MAX_SCALE', () => {
    const { result } = renderHook(() => useZoomPan());

    act(() => {
      result.current.setScalePercent({ percent: MAX_SCALE * 100 + 500 });
    });

    expect(result.current.scale).toBe(MAX_SCALE);
    expect(result.current.canZoomIn).toBe(false);
  });

  it('tracks Space for pan mode and clears on blur', () => {
    const { result } = renderHook(() => useZoomPan());

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    });
    expect(result.current.isSpaceHeld).toBe(true);

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));
    });
    expect(result.current.isSpaceHeld).toBe(false);

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
      window.dispatchEvent(new Event('blur'));
    });
    expect(result.current.isSpaceHeld).toBe(false);
  });

  it('ignores Space while typing in an input', () => {
    const { result } = renderHook(() => useZoomPan());
    const input = document.createElement('input');

    act(() => {
      const event = new KeyboardEvent('keydown', { bubbles: true, code: 'Space' });
      Object.defineProperty(event, 'target', { value: input });
      window.dispatchEvent(event);
    });

    expect(result.current.isSpaceHeld).toBe(false);
  });

  it('click-to-zoom on pointer up and alt-click zooms out', () => {
    const { result } = renderHook(() => useZoomPan());

    act(() => {
      result.current.onPointerDown(pointerEvent({}));
      result.current.onPointerUp(pointerEvent({}));
    });
    expect(result.current.scale).toBeCloseTo(1.25);

    act(() => {
      result.current.onPointerDown(pointerEvent({}));
      result.current.onPointerUp(pointerEvent({ altKey: true }));
    });
    expect(result.current.scale).toBe(MIN_SCALE);
  });

  it('wheel zooms toward the cursor', () => {
    const { result } = renderHook(() => useZoomPan());

    act(() => {
      result.current.onWheel({
        clientX: 200,
        clientY: 200,
        deltaY: -100,
        stage: stageRect,
      });
    });

    expect(result.current.scale).toBeGreaterThan(MIN_SCALE);
  });

  it('Space + drag pans when zoomed and skips click-zoom on up', () => {
    const { result } = renderHook(() => useZoomPan());

    act(() => {
      result.current.setScalePercent({ percent: 200 });
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    });

    act(() => {
      result.current.onPointerDown(pointerEvent({ clientX: 100, clientY: 100 }));
    });
    expect(result.current.isPanning).toBe(true);

    act(() => {
      result.current.onPointerMove(pointerEvent({ clientX: 140, clientY: 160 }));
    });
    expect(result.current.offset).toEqual({ x: 40, y: 60 });

    const scaleBeforeUp = result.current.scale;
    act(() => {
      result.current.onPointerUp(pointerEvent({ clientX: 140, clientY: 160 }));
    });

    expect(result.current.isPanning).toBe(false);
    expect(result.current.scale).toBe(scaleBeforeUp);
  });

  it('ignores pointer down on lightbox no-pan targets', () => {
    const { result } = renderHook(() => useZoomPan());
    const handle = document.createElement('div');
    handle.setAttribute('data-lightbox-no-pan', '');
    document.body.appendChild(handle);

    act(() => {
      result.current.onPointerDown(pointerEvent({ target: handle }));
    });

    expect(result.current.isPanning).toBe(false);
    expect(result.current.scale).toBe(MIN_SCALE);
    handle.remove();
  });
});
