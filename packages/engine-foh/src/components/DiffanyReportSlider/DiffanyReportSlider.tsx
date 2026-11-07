'use client';

import { useCallback, useRef, useState } from 'react';
import cn from '../../utils/cn';

const INITIAL_SLIDER_VALUE = 50;
const KEY_STEP = 2;
const EDGE_EPSILON = 0.5;

export type SliderSurfaceCursor = 'default' | 'ew-resize' | 'grab' | 'grabbing' | 'zoom-in';

type DiffanyReportSliderProps = {
  actual: string;
  expected: string;
  /**
   * When true (lightbox), only the divider handle starts a slide so the rest of
   * the surface can zoom/pan. Card preview keeps full-surface wipe.
   */
  handleOnly?: boolean;
  /** Hide the under-image legend (lightbox uses its own caption when needed). */
  showLegend?: boolean;
  /** Optional cursor override so the lightbox can drive magnifier/hand on the surface. */
  surfaceCursor?: SliderSurfaceCursor;
};

export default function DiffanyReportSlider({
  actual,
  expected,
  handleOnly = false,
  showLegend = true,
  surfaceCursor,
}: DiffanyReportSliderProps) {
  const [value, setValue] = useState(INITIAL_SLIDER_VALUE);
  const [isDragging, setIsDragging] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);

  const updateFromClientX = useCallback(({ clientX }: { clientX: number }) => {
    const node = sliderRef.current;
    if (!node) return;

    const rect = node.getBoundingClientRect();
    const ratio = (clientX - rect.left) / rect.width;
    const next = Math.min(100, Math.max(0, ratio * 100));
    setValue(next);
  }, []);

  const beginDrag = ({
    clientX,
    currentTarget,
    pointerId,
  }: {
    clientX: number;
    currentTarget: HTMLElement;
    pointerId: number;
  }) => {
    setIsDragging(true);
    currentTarget.setPointerCapture(pointerId);
    updateFromClientX({ clientX });
  };

  const handleSurfacePointerDown = ({
    clientX,
    currentTarget,
    pointerId,
  }: React.PointerEvent<HTMLDivElement>) => {
    if (handleOnly) return;
    beginDrag({ clientX, currentTarget, pointerId });
  };

  const handleHandlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    beginDrag({
      clientX: event.clientX,
      currentTarget: event.currentTarget,
      pointerId: event.pointerId,
    });
  };

  const handlePointerMove = ({ clientX }: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateFromClientX({ clientX });
  };

  const handlePointerUp = ({ currentTarget, pointerId }: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(false);
    if (currentTarget.hasPointerCapture(pointerId)) {
      currentTarget.releasePointerCapture(pointerId);
    }
  };

  const handleKeyDown = ({ key }: React.KeyboardEvent<HTMLDivElement>) => {
    if (key === 'ArrowLeft') setValue(current => Math.max(0, current - KEY_STEP));
    if (key === 'ArrowRight') setValue(current => Math.min(100, current + KEY_STEP));
    if (key === 'Home') setValue(0);
    if (key === 'End') setValue(100);
  };

  const atExpectedEdge = value <= EDGE_EPSILON;
  const atActualEdge = value >= 100 - EDGE_EPSILON;
  const showDivider = !atExpectedEdge && !atActualEdge;

  const resolvedCursor = surfaceCursor ?? (handleOnly ? 'default' : 'ew-resize');

  return (
    <div className='w-full h-full box-border'>
      <div
        aria-label='Compare expected and actual'
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={Math.round(value)}
        className={cn(
          'relative w-full h-full overflow-hidden select-none border-0 rounded-none outline-none',
          'touch-none focus-visible:shadow-[0_0_0_2px_var(--accent-strong)]',
          {
            'cursor-default': resolvedCursor === 'default',
            'cursor-ew-resize': resolvedCursor === 'ew-resize',
            'cursor-grab': resolvedCursor === 'grab',
            'cursor-grabbing': resolvedCursor === 'grabbing',
            'cursor-zoom-in': resolvedCursor === 'zoom-in',
          },
        )}
        onKeyDown={handleKeyDown}
        onPointerCancel={handlePointerUp}
        onPointerDown={handleSurfacePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        ref={sliderRef}
        role='slider'
        tabIndex={0}
      >
        <img
          alt='Expected'
          className={cn(
            'absolute left-0 top-0 w-full !h-full object-contain box-border',
            'min-h-0 max-w-none border-0 rounded-none',
          )}
          draggable={false}
          src={expected}
        />
        <img
          alt='Actual'
          className={cn(
            'absolute left-0 top-0 w-full !h-full object-contain box-border',
            'min-h-0 max-w-none border-0 rounded-none',
          )}
          draggable={false}
          src={actual}
          style={{ clipPath: `inset(0 ${100 - value}% 0 0)` }}
        />

        {showDivider && (
          <div
            aria-hidden='true'
            className='absolute top-0 bottom-0 z-10 w-0 -translate-x-px cursor-ew-resize touch-none'
            data-lightbox-no-pan=''
            onPointerCancel={handlePointerUp}
            onPointerDown={handleHandlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            style={{
              borderLeft: '2px solid rgba(248, 250, 252, 0.9)',
              boxShadow: '0 0 0 1px rgba(2, 6, 23, 0.35)',
              left: `${value}%`,
            }}
          >
            {/* Explicit hit target (replaces ::before) so grab area stays wide. */}
            <span className='absolute top-0 bottom-0 -left-3.5 w-7 cursor-ew-resize' />
            <span
              className={cn(
                'absolute top-1/2 left-0 flex items-center justify-center rounded-full',
                'w-7 h-7 -translate-x-1/2 -translate-y-1/2 pointer-events-none',
                'bg-[rgba(248,250,252,0.55)] text-[rgba(11,17,32,0.85)]',
                'shadow-[0_2px_8px_rgba(2,6,23,0.3)] backdrop-blur-[2px]',
              )}
            >
              <span className='text-sm font-bold leading-none -mx-px'>‹</span>
              <span className='text-sm font-bold leading-none -mx-px'>›</span>
            </span>
          </div>
        )}
      </div>

      {showLegend && (
        <div className='flex items-center justify-between mt-2 px-1 text-xs font-medium text-[var(--text-muted)]'>
          <span className='uppercase tracking-wide'>Actual</span>
          <span className='uppercase tracking-wide'>Expected</span>
        </div>
      )}
    </div>
  );
}
