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

const SINGLE_IMAGE_WIDTH = 760;
const SINGLE_IMAGE_MAX_WIDTH = '92vw';
const SIDE_IMAGE_WIDTH = 400;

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

  const isSideBySide = effectiveActiveTab === TAB.SIDE_BY_SIDE;
  const isDiff = effectiveActiveTab === TAB.DIFF;
  const isExpected = effectiveActiveTab === TAB.EXPECTED;
  const isActual = effectiveActiveTab === TAB.ACTUAL;
  const isSlider = effectiveActiveTab === TAB.SLIDER;
  const shouldShowSingleImage = isSideBySide && hasSingleTabOnly;
  const shouldShowSideBySide = isSideBySide && !hasSingleTabOnly;

  const isCentered = isDiff || isExpected || isActual;
  const contentClassName = ['tab-content', isCentered ? 'centered' : ''].filter(Boolean).join(' ');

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
        <div className='tab-btn-bar'>
          {availableTabs.map(tab => (
            <button
              className={`tab-btn ${effectiveActiveTab === tab.key ? 'tab-btn-active' : ''}`}
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              type='button'
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}
      <div className={contentClassName}>
        {shouldShowSingleImage && (
          <div className='single-image-block'>
            <div className='side-label'>{isRemoved ? 'Baseline (removed)' : 'Actual'}</div>
            <DiffanyReportImage
              alt={isRemoved ? 'Baseline (removed)' : 'Actual'}
              maxWidth={SINGLE_IMAGE_MAX_WIDTH}
              src={`/${isRemoved ? diff.expected : diff.actual}`}
              width={SINGLE_IMAGE_WIDTH}
            />
          </div>
        )}
        {shouldShowSideBySide && (
          <div className='side-by-side'>
            <div className='side-cell'>
              <div className='side-label'>Expected</div>
              {hasExpectedImage && (
                <DiffanyReportImage
                  alt='Expected'
                  maxWidth='48vw'
                  src={`/${diff.expected}`}
                  width={SIDE_IMAGE_WIDTH}
                />
              )}
            </div>
            <div className='side-cell'>
              <div className='side-label'>Actual</div>
              <DiffanyReportImage
                alt='Actual'
                maxWidth='48vw'
                src={`/${diff.actual}`}
                width={SIDE_IMAGE_WIDTH}
              />
            </div>
          </div>
        )}
        {!hasSingleTabOnly && (
          <>
            {isDiff && diff.diff && (
              <DiffanyReportImage
                alt='Diff'
                maxWidth={SINGLE_IMAGE_MAX_WIDTH}
                src={`/${diff.diff}`}
                width={SINGLE_IMAGE_WIDTH}
              />
            )}
            {isExpected && diff.expected && (
              <DiffanyReportImage
                alt='Expected'
                maxWidth={SINGLE_IMAGE_MAX_WIDTH}
                src={`/${diff.expected}`}
                width={SINGLE_IMAGE_WIDTH}
              />
            )}
            {isActual && diff.actual && (
              <DiffanyReportImage
                alt='Actual'
                maxWidth={SINGLE_IMAGE_MAX_WIDTH}
                src={`/${diff.actual}`}
                width={SINGLE_IMAGE_WIDTH}
              />
            )}
            {isSlider && diff.actual && diff.expected && (
              <DiffanyReportSlider actual={`/${diff.actual}`} expected={`/${diff.expected}`} />
            )}
          </>
        )}
      </div>
    </div>
  );
}
