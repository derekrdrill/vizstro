'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const MIN_SCALE = 1;
const MAX_SCALE = 12;
/** Multiplicative step for +/- buttons and click-to-zoom (~25% each). */
const BUTTON_FACTOR = 1.25;
/** Wheel zoom feel — higher = snappier. Tuned for trackpads + mice. */
const WHEEL_FACTOR_PER_DELTA = 0.0022;

type Point = { x: number; y: number };
type DragState = {
  originX: number;
  originY: number;
  startX: number;
  startY: number;
};

const clampScale = ({ scale }: { scale: number }): number =>
  Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));

/**
 * Keep the content point under the cursor fixed while the scale changes —
 * this is what makes click/wheel zoom feel like "zoom into where I'm pointing".
 */
const offsetForFocalZoom = ({
  clientX,
  clientY,
  nextScale,
  offset,
  scale,
  stage,
}: {
  clientX: number;
  clientY: number;
  nextScale: number;
  offset: Point;
  scale: number;
  stage: DOMRect;
}): Point => {
  if (nextScale <= MIN_SCALE) return { x: 0, y: 0 };
  const cursorFromCenter = {
    x: clientX - (stage.left + stage.width / 2),
    y: clientY - (stage.top + stage.height / 2),
  };
  const ratio = nextScale / scale;
  return {
    x: cursorFromCenter.x - (cursorFromCenter.x - offset.x) * ratio,
    y: cursorFromCenter.y - (cursorFromCenter.y - offset.y) * ratio,
  };
};

const isTypingTarget = ({ target }: { target: EventTarget | null }): boolean => {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
};

/**
 * Lightbox zoom/pan — one meaning per cursor:
 * - Click → zoom in toward the point (⌥-click → zoom out). Magnifier cursor.
 * - Hold Space + drag → pan. Grab cursor only while Space is held.
 * - Wheel → zoom toward cursor.
 * - Toolbar can set an absolute percent.
 */
export default function useZoomPan() {
  const [scale, setScale] = useState(MIN_SCALE);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const dragState = useRef<DragState | null>(null);
  const scaleRef = useRef(scale);
  const offsetRef = useRef(offset);
  const spaceHeldRef = useRef(false);
  const isPanningRef = useRef(false);
  scaleRef.current = scale;
  offsetRef.current = offset;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat) return;
      if (isTypingTarget({ target: event.target })) return;
      event.preventDefault();
      spaceHeldRef.current = true;
      setIsSpaceHeld(true);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return;
      spaceHeldRef.current = false;
      setIsSpaceHeld(false);
      dragState.current = null;
      isPanningRef.current = false;
      setIsPanning(false);
    };
    const onBlur = () => {
      spaceHeldRef.current = false;
      setIsSpaceHeld(false);
      dragState.current = null;
      isPanningRef.current = false;
      setIsPanning(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const reset = useCallback(() => {
    setScale(MIN_SCALE);
    setOffset({ x: 0, y: 0 });
  }, []);

  const applyScaleAtPoint = useCallback(
    ({
      clientX,
      clientY,
      nextScale,
      stage,
    }: {
      clientX: number;
      clientY: number;
      nextScale: number;
      stage: DOMRect;
    }) => {
      const clamped = clampScale({ scale: nextScale });
      setOffset(
        offsetForFocalZoom({
          clientX,
          clientY,
          nextScale: clamped,
          offset: offsetRef.current,
          scale: scaleRef.current,
          stage,
        }),
      );
      setScale(clamped);
    },
    [],
  );

  const zoomByFactorAtPoint = useCallback(
    ({
      clientX,
      clientY,
      factor,
      stage,
    }: {
      clientX: number;
      clientY: number;
      factor: number;
      stage: DOMRect;
    }) => {
      applyScaleAtPoint({
        clientX,
        clientY,
        nextScale: scaleRef.current * factor,
        stage,
      });
    },
    [applyScaleAtPoint],
  );

  const zoomIn = useCallback(() => {
    setScale(current => clampScale({ scale: current * BUTTON_FACTOR }));
  }, []);

  const zoomOut = useCallback(() => {
    setScale(current => {
      const next = clampScale({ scale: current / BUTTON_FACTOR });
      if (next <= MIN_SCALE) setOffset({ x: 0, y: 0 });
      return next;
    });
  }, []);

  /** Absolute zoom from the toolbar percent field (keeps current pan). */
  const setScalePercent = useCallback(({ percent }: { percent: number }) => {
    if (!Number.isFinite(percent)) return;
    const next = clampScale({ scale: percent / 100 });
    setScale(next);
    if (next <= MIN_SCALE) setOffset({ x: 0, y: 0 });
  }, []);

  const onWheel = useCallback(
    ({
      clientX,
      clientY,
      deltaY,
      stage,
    }: {
      clientX: number;
      clientY: number;
      deltaY: number;
      stage: DOMRect;
    }) => {
      const factor = Math.exp(-deltaY * WHEEL_FACTOR_PER_DELTA);
      zoomByFactorAtPoint({ clientX, clientY, factor, stage });
    },
    [zoomByFactorAtPoint],
  );

  const onPointerDown = useCallback((event: React.PointerEvent<HTMLElement>) => {
    // Slider divider owns wipe; everything else is zoom/pan.
    if ((event.target as HTMLElement).closest('[data-lightbox-no-pan]')) return;

    event.currentTarget.setPointerCapture(event.pointerId);

    if (spaceHeldRef.current && scaleRef.current > MIN_SCALE) {
      dragState.current = {
        originX: offsetRef.current.x,
        originY: offsetRef.current.y,
        startX: event.clientX,
        startY: event.clientY,
      };
      isPanningRef.current = true;
      setIsPanning(true);
      return;
    }

    // Not panning — treat this press as a prospective click-to-zoom; resolve on up.
    isPanningRef.current = false;
    dragState.current = {
      originX: offsetRef.current.x,
      originY: offsetRef.current.y,
      startX: event.clientX,
      startY: event.clientY,
    };
  }, []);

  const onPointerMove = useCallback((event: React.PointerEvent<HTMLElement>) => {
    const drag = dragState.current;
    if (!drag || !isPanningRef.current) return;

    setOffset({
      x: drag.originX + (event.clientX - drag.startX),
      y: drag.originY + (event.clientY - drag.startY),
    });
  }, []);

  const onPointerUp = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const drag = dragState.current;
      const wasPanning = isPanningRef.current;
      dragState.current = null;
      isPanningRef.current = false;
      setIsPanning(false);

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      // Space-drag was a pan — don't also zoom. Space still held without a
      // drag also shouldn't zoom (Space is reserved for pan).
      if (!drag || wasPanning || spaceHeldRef.current) return;

      const stage = event.currentTarget.getBoundingClientRect();
      const factor = event.altKey ? 1 / BUTTON_FACTOR : BUTTON_FACTOR;
      zoomByFactorAtPoint({
        clientX: event.clientX,
        clientY: event.clientY,
        factor,
        stage,
      });
    },
    [zoomByFactorAtPoint],
  );

  const canZoomOut = scale > MIN_SCALE + 0.001;
  const canZoomIn = scale < MAX_SCALE - 0.001;
  const isTransformed = scale !== MIN_SCALE || offset.x !== 0 || offset.y !== 0;
  const isZoomed = scale > MIN_SCALE + 0.001;

  return {
    canZoomIn,
    canZoomOut,
    isPanning,
    isSpaceHeld,
    isTransformed,
    isZoomed,
    offset,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onWheel,
    reset,
    scale,
    setScalePercent,
    zoomIn,
    zoomOut,
  };
}

export { MAX_SCALE, MIN_SCALE };
