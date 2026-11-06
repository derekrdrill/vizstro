'use client';

import { useState } from 'react';
import type { DiffEntry } from '../../types';
import DiffanyReportImage from '../DiffanyReportImage/DiffanyReportImage';
import DiffanyReportSlider from '../DiffanyReportSlider/DiffanyReportSlider';

const TAB = {
  ACTUAL: 'actual',
  DIFF: 'diff',
  EXPECTED: 'expected',
  SIDE_BY_SIDE: 'side',
  SLIDER: 'slider',
} as const;

const TABS = [
  { key: TAB.SIDE_BY_SIDE, label: 'Side-by-side' },
  { key: TAB.DIFF, label: 'Diff' },
  { key: TAB.EXPECTED, label: 'Expected' },
  { key: TAB.ACTUAL, label: 'Actual' },
  { key: TAB.SLIDER, label: 'Slider' },
] as const;

type DiffanyReportCardProps = {
  diff: DiffEntry;
};

export default function DiffanyReportCard({ diff }: DiffanyReportCardProps) {
  const [activeTab, setActiveTab] = useState<string>(TAB.SIDE_BY_SIDE);

  const badge =
    diff.type === 'new'
      ? { className: 'diff-badge-new', text: 'Added' }
      : diff.type === 'removed'
        ? { className: 'diff-badge-removed', text: 'Removed' }
        : { className: 'diff-badge-updated', text: 'Updated' };

  const isRemoved = diff.type === 'removed';
  const isNew = diff.type === 'new' || (!diff.expected && !diff.diff && !diff.actual);
  const hasSingleTabOnly = isNew || isRemoved;
  const availableTabs = hasSingleTabOnly ? [TABS[0]] : TABS;

  const effectiveActiveTab = hasSingleTabOnly ? TAB.SIDE_BY_SIDE : activeTab;
  const activeIndex = Math.max(
    0,
    availableTabs.findIndex(tab => tab.key === effectiveActiveTab),
  );

  const isSideBySide = effectiveActiveTab === TAB.SIDE_BY_SIDE;
  const isDiff = effectiveActiveTab === TAB.DIFF;
  const isExpected = effectiveActiveTab === TAB.EXPECTED;
  const isActual = effectiveActiveTab === TAB.ACTUAL;
  const isSlider = effectiveActiveTab === TAB.SLIDER;
  const shouldShowSingleImage = isSideBySide && hasSingleTabOnly;
  const shouldShowSideBySide = isSideBySide && !hasSingleTabOnly;

  const hasExpectedImage = Boolean(diff.expected);

  return (
    <div className='diff-block'>
      <div className='diff-label-row'>
        <span className={`diff-badge ${badge.className}`}>{badge.text}</span>
        <div className='diff-label' title={diff.label}>
          {diff.label}
        </div>
      </div>
      {!hasSingleTabOnly && (
        <div
          className='segmented'
          style={{ '--segment-count': availableTabs.length } as React.CSSProperties}
        >
          <span
            aria-hidden='true'
            className='segmented-indicator'
            style={{ transform: `translateX(${activeIndex * 100}%)` }}
          />
          {availableTabs.map(tab => (
            <button
              className={`segmented-btn ${effectiveActiveTab === tab.key ? 'segmented-btn-active' : ''}`}
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              type='button'
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}
      <div className='tab-content'>
        <div className='diff-stage'>
          {shouldShowSingleImage && (
            <div className='single-image-block'>
              <div className='side-label'>{isRemoved ? 'Baseline (removed)' : 'Actual'}</div>
              <DiffanyReportImage
                alt={isRemoved ? 'Baseline (removed)' : 'Actual'}
                src={`/${isRemoved ? diff.expected : diff.actual}`}
              />
            </div>
          )}
          {shouldShowSideBySide && (
            <div className='side-by-side'>
              <div className='side-cell'>
                <div className='side-label'>Expected</div>
                {hasExpectedImage && (
                  <DiffanyReportImage alt='Expected' src={`/${diff.expected}`} />
                )}
              </div>
              <div className='side-cell'>
                <div className='side-label'>Actual</div>
                <DiffanyReportImage alt='Actual' src={`/${diff.actual}`} />
              </div>
            </div>
          )}
          {!hasSingleTabOnly && (
            <>
              {isDiff && diff.diff && (
                <div className='diff-stage-inner'>
                  <DiffanyReportImage alt='Diff' src={`/${diff.diff}`} />
                </div>
              )}
              {isExpected && diff.expected && (
                <div className='diff-stage-inner'>
                  <DiffanyReportImage alt='Expected' src={`/${diff.expected}`} />
                </div>
              )}
              {isActual && diff.actual && (
                <div className='diff-stage-inner'>
                  <DiffanyReportImage alt='Actual' src={`/${diff.actual}`} />
                </div>
              )}
              {isSlider && diff.actual && diff.expected && (
                <DiffanyReportSlider actual={`/${diff.actual}`} expected={`/${diff.expected}`} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
