'use client';

import { useEffect, useRef } from 'react';
import type { LightboxPayload } from '../../hooks/useLightbox';
import useZoomPan from '../../hooks/useZoomPan';
import cn from '../../utils/cn';
import DiffanyReportLightboxScaleInput from '../DiffanyReportLightboxScaleInput/DiffanyReportLightboxScaleInput';
import DiffanyReportSlider, {
  type SliderSurfaceCursor,
} from '../DiffanyReportSlider/DiffanyReportSlider';

type DiffanyReportLightboxProps = {
  onClose: () => void;
  payload: LightboxPayload;
};

const captionOf = ({ payload }: { payload: LightboxPayload }): string => {
  if (payload.kind === 'image') return payload.alt;
  return payload.label;
};

const resolveSurfaceCursor = ({
  canZoomIn,
  isPanning,
  isSpaceHeld,
  isZoomed,
}: {
  canZoomIn: boolean;
  isPanning: boolean;
  isSpaceHeld: boolean;
  isZoomed: boolean;
}): SliderSurfaceCursor => {
  if (isPanning) return 'grabbing';
  if (isSpaceHeld && isZoomed) return 'grab';
  if (canZoomIn && !isSpaceHeld) return 'zoom-in';
  return 'default';
};

export default function DiffanyReportLightbox({ onClose, payload }: DiffanyReportLightboxProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const {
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
  } = useZoomPan();

  const caption = captionOf({ payload });
  const isSliderView = payload.kind === 'slider';
  const surfaceCursor = resolveSurfaceCursor({ canZoomIn, isPanning, isSpaceHeld, isZoomed });

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (event.key === '+' || event.key === '=') zoomIn();
      else if (event.key === '-' || event.key === '_') zoomOut();
      else if (event.key === '0') reset();
    };
    document.addEventListener('keydown', onKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, reset, zoomIn, zoomOut]);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      onWheel({
        clientX: event.clientX,
        clientY: event.clientY,
        deltaY: event.deltaY,
        stage: node.getBoundingClientRect(),
      });
    };
    node.addEventListener('wheel', handleWheel, { passive: false });
    return () => node.removeEventListener('wheel', handleWheel);
  }, [onWheel]);

  const onBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  const btnClassName = cn(
    'inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm font-semibold',
    'min-w-9 cursor-pointer transition-colors outline-none',
    'text-[var(--text-primary)] bg-[var(--surface-raised)] border border-[var(--border-subtle)]',
    'hover:enabled:bg-[var(--surface-inset)] disabled:opacity-40 disabled:cursor-not-allowed',
    'focus-visible:shadow-[0_0_0_2px_var(--accent-strong)]',
  );

  return (
    <div
      aria-label={`${caption} — zoomable preview`}
      aria-modal='true'
      className='fixed inset-0 z-50 flex flex-col bg-[rgba(2,6,23,0.86)] backdrop-blur-[6px]'
      onClick={onBackdropClick}
      role='dialog'
    >
      <div
        className={cn(
          'flex items-center justify-between gap-4 px-5 py-3',
          'bg-[rgba(11,17,32,0.6)] border-b border-[var(--border-subtle)]',
        )}
      >
        <span className='text-sm font-medium truncate text-[var(--text-muted)]' title={caption}>
          {caption}
        </span>
        <div className='flex items-center gap-2'>
          <button
            aria-label='Zoom out'
            className={btnClassName}
            disabled={!canZoomOut}
            onClick={zoomOut}
            type='button'
          >
            −
          </button>
          <DiffanyReportLightboxScaleInput onCommit={setScalePercent} scale={scale} />
          <button
            aria-label='Zoom in'
            className={btnClassName}
            disabled={!canZoomIn}
            onClick={zoomIn}
            type='button'
          >
            +
          </button>
          <button
            aria-label='Reset zoom'
            className={btnClassName}
            disabled={!isTransformed}
            onClick={reset}
            type='button'
          >
            Reset
          </button>
          <button
            aria-label='Close preview'
            className={cn(btnClassName, 'text-[var(--text-muted)]')}
            onClick={onClose}
            ref={closeRef}
            type='button'
          >
            ✕
          </button>
        </div>
      </div>

      <p className='px-5 py-1.5 text-xs m-0 text-[var(--text-muted)] border-b border-[var(--border-subtle)]'>
        {isSliderView
          ? 'Drag the handle to compare · click anywhere else to zoom in · Space + drag to pan'
          : 'Click a spot to zoom in · ⌥-click to zoom out · hold Space + drag to pan · or type a %'}
      </p>

      <div
        className={cn(
          'relative flex-1 flex items-center justify-center overflow-hidden touch-none',
          {
            'cursor-default': surfaceCursor === 'default',
            'cursor-grab': surfaceCursor === 'grab',
            'cursor-grabbing': surfaceCursor === 'grabbing',
            'cursor-zoom-in': surfaceCursor === 'zoom-in',
          },
        )}
        onPointerCancel={onPointerUp}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        ref={stageRef}
      >
        <div
          className='flex items-center justify-center max-h-full max-w-full origin-center will-change-transform'
          style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}
        >
          {payload.kind === 'image' && (
            <img
              alt={payload.alt}
              className='max-h-[80vh] max-w-[90vw] object-contain select-none'
              draggable={false}
              src={payload.src}
            />
          )}

          {payload.kind === 'side' && (
            <div className='grid grid-cols-2 gap-3 max-h-[80vh] max-w-[92vw]'>
              <div className='relative flex flex-col items-center gap-2 overflow-hidden min-w-0'>
                <div className='text-xs font-semibold uppercase tracking-wide shrink-0 text-[var(--text-muted)]'>
                  Expected
                </div>
                <img
                  alt='Expected'
                  className='max-h-[calc(80vh-1.75rem)] max-w-full object-contain select-none'
                  draggable={false}
                  src={payload.expected}
                />
              </div>
              <div className='relative flex flex-col items-center gap-2 overflow-hidden min-w-0'>
                <div className='text-xs font-semibold uppercase tracking-wide shrink-0 text-[var(--text-muted)]'>
                  Actual
                </div>
                <img
                  alt='Actual'
                  className='max-h-[calc(80vh-1.75rem)] max-w-full object-contain select-none'
                  draggable={false}
                  src={payload.actual}
                />
              </div>
            </div>
          )}

          {payload.kind === 'slider' && (
            <div className='w-[min(92vw,1100px)] h-[min(80vh,720px)]'>
              <DiffanyReportSlider
                actual={payload.actual}
                expected={payload.expected}
                handleOnly
                showLegend
                surfaceCursor={surfaceCursor}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
