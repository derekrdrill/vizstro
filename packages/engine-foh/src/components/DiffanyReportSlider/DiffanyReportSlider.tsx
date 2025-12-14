'use client';

import { useState } from 'react';

const INITIAL_SLIDER_VALUE = 50;

type DiffanyReportSliderProps = {
  actual: string;
  expected: string;
};

export default function DiffanyReportSlider({ actual, expected }: DiffanyReportSliderProps) {
  const [value, setValue] = useState(INITIAL_SLIDER_VALUE);

  return (
    <div className='slider-container'>
      <div className='slider'>
        <img alt='Expected' className='slider-img slider-img-expected' src={expected} />
        <img
          alt='Actual'
          className='slider-img slider-img-actual'
          src={actual}
          style={{ clipPath: `inset(0 ${100 - value}% 0 0)` }}
        />
      </div>
      <input
        className='slider-input'
        max='100'
        min='0'
        onChange={event => setValue(Number(event.target.value))}
        type='range'
        value={value}
      />
    </div>
  );
}
