'use client';

import { useCallback, useRef, useState } from 'react';

const INITIAL_SLIDER_VALUE = 50;
const KEY_STEP = 2;
const EDGE_EPSILON = 0.5;

type DiffanyReportSliderProps = {
  actual: string;
  expected: string;
};

export default function DiffanyReportSlider({ actual, expected }: DiffanyReportSliderProps) {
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

  const handlePointerDown = ({
    clientX,
    currentTarget,
    pointerId,
  }: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    currentTarget.setPointerCapture(pointerId);
    updateFromClientX({ clientX });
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

  const sliderClassName = ['slider', 'slider-interactive', isDragging ? 'is-dragging' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div className='slider-container'>
      <div
        aria-label='Compare expected and actual'
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={Math.round(value)}
        className={sliderClassName}
        onKeyDown={handleKeyDown}
        onPointerCancel={handlePointerUp}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        ref={sliderRef}
        role='slider'
        tabIndex={0}
      >
        <img
          alt='Expected'
          className='slider-img slider-img-expected'
          draggable={false}
          src={expected}
        />
        <img
          alt='Actual'
          className='slider-img slider-img-actual'
          draggable={false}
          src={actual}
          style={{ clipPath: `inset(0 ${100 - value}% 0 0)` }}
        />

        {showDivider && (
          <div aria-hidden='true' className='slider-divider' style={{ left: `${value}%` }}>
            <span className='slider-handle'>
              <span className='slider-handle-arrow'>‹</span>
              <span className='slider-handle-arrow'>›</span>
            </span>
          </div>
        )}
      </div>

      {/* Legend lives below the image so labels never obscure the comparison.
          Position mirrors the stage: actual fills the left, expected the right. */}
      <div className='slider-legend'>
        <span className='slider-legend-item'>Actual</span>
        <span className='slider-legend-item'>Expected</span>
      </div>
    </div>
  );
}
