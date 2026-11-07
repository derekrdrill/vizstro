'use client';

import { useId, useRef, useState } from 'react';
import type { DiffEntry } from '../../types';
import DiffanyReportError from '../DiffanyReportError/DiffanyReportError';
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

const NAV_KEYS = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];

type DiffanyReportCardProps = {
  diff: DiffEntry;
};

export default function DiffanyReportCard({ diff }: DiffanyReportCardProps) {
  const [activeTab, setActiveTab] = useState<string>(TAB.SIDE_BY_SIDE);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const idBase = useId();

  const badge =
    diff.type === 'new'
      ? { className: 'diff-badge-new', text: 'Added' }
      : diff.type === 'removed'
        ? { className: 'diff-badge-removed', text: 'Removed' }
        : { className: 'diff-badge-updated', text: 'Changed' };

  const isRemoved = diff.type === 'removed';
  const isNew = diff.type === 'new' || (!diff.expected && !diff.diff && !diff.actual);
  const hasSingleTabOnly = isNew || isRemoved;
  const availableTabs = hasSingleTabOnly ? [TABS[0]] : TABS;

  // A failed story with no comparable images is an infra/compare error, not a
  // visual diff — show a readable, copyable error instead of empty toggles.
  const hasAnyMedia = Boolean(diff.expected || diff.actual || diff.diff);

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

  const hasPixelMetric = diff.type === 'changed' && typeof diff.pixelsChanged === 'number';
  const pixelMetricLabel = hasPixelMetric
    ? `${diff.pixelsChanged!.toLocaleString()} px changed`
    : null;

  const panelId = `${idBase}-panel`;
  const tabId = (key: string) => `${idBase}-tab-${key}`;

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!NAV_KEYS.includes(event.key)) return;
    event.preventDefault();

    const count = availableTabs.length;
    let nextIndex = activeIndex;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (activeIndex + 1) % count;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (activeIndex - 1 + count) % count;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = count - 1;
    }

    setActiveTab(availableTabs[nextIndex].key);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div className='diff-block'>
      <div className='diff-label-row'>
        <span className={`diff-badge ${badge.className}`}>{badge.text}</span>
        <div className='diff-label' title={diff.label}>
          {diff.label}
        </div>
        {pixelMetricLabel && <span className='diff-metric'>{pixelMetricLabel}</span>}
      </div>

      {!hasAnyMedia ? (
        <DiffanyReportError
          label={diff.label}
          message={diff.error || 'This story failed but produced no comparable images.'}
        />
      ) : (
        <>
          {!hasSingleTabOnly && (
            <div
              aria-label='Comparison view'
              className='segmented'
              onKeyDown={onTabKeyDown}
              role='tablist'
              style={{ '--segment-count': availableTabs.length } as React.CSSProperties}
            >
              <span
                aria-hidden='true'
                className='segmented-indicator'
                style={{ transform: `translateX(${activeIndex * 100}%)` }}
              />
              {availableTabs.map((tab, index) => (
                <button
                  aria-controls={panelId}
                  aria-selected={effectiveActiveTab === tab.key}
                  className={`segmented-btn ${effectiveActiveTab === tab.key ? 'segmented-btn-active' : ''}`}
                  id={tabId(tab.key)}
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  ref={element => {
                    tabRefs.current[index] = element;
                  }}
                  role='tab'
                  tabIndex={effectiveActiveTab === tab.key ? 0 : -1}
                  type='button'
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
          <div
            aria-labelledby={tabId(effectiveActiveTab)}
            className='tab-content'
            id={panelId}
            role='tabpanel'
          >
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
                    <DiffanyReportSlider
                      actual={`/${diff.actual}`}
                      expected={`/${diff.expected}`}
                    />
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
