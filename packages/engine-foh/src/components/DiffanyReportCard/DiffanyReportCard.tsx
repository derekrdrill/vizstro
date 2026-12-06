'use client';

import { useEffect, useId, useRef, useState } from 'react';
import useLightbox from '../../hooks/useLightbox';
import type { DiffEntry } from '../../types';
import DiffanyReportError from '../DiffanyReportError/DiffanyReportError';
import DiffanyReportExpandControl from '../DiffanyReportExpandControl/DiffanyReportExpandControl';
import DiffanyReportImage from '../DiffanyReportImage/DiffanyReportImage';
import DiffanyReportSlider from '../DiffanyReportSlider/DiffanyReportSlider';

// The preview stage adapts to each component's natural aspect ratio (so tall
// page-sized stories get vertical room) but is clamped so nothing is absurdly
// wide or tall, and capped by `max-height` in CSS. The chosen aspect is applied
// to the whole card, so it stays constant across all tabs (no resize-on-switch).
const MIN_STAGE_ASPECT = 0.5;
const MAX_STAGE_ASPECT = 2.5;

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
  const [stageAspect, setStageAspect] = useState<number | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const idBase = useId();
  const { open } = useLightbox();

  // Preload a representative image to learn the component's natural aspect ratio
  // once, independent of which tab is active.
  const primarySrc = diff.actual || diff.expected || diff.diff || null;
  useEffect(() => {
    if (!primarySrc) return;
    const image = new Image();
    const handleLoad = () => {
      const { naturalHeight, naturalWidth } = image;
      if (naturalWidth > 0 && naturalHeight > 0) {
        const ratio = naturalWidth / naturalHeight;
        setStageAspect(Math.min(MAX_STAGE_ASPECT, Math.max(MIN_STAGE_ASPECT, ratio)));
      }
    };
    image.addEventListener('load', handleLoad);
    image.src = `/${primarySrc}`;
    return () => image.removeEventListener('load', handleLoad);
  }, [primarySrc]);

  const badge = diff.isError
    ? { className: 'diff-badge-errored', text: 'Errored' }
    : diff.type === 'new'
      ? { className: 'diff-badge-new', text: 'Added' }
      : diff.type === 'removed'
        ? { className: 'diff-badge-removed', text: 'Removed' }
        : { className: 'diff-badge-updated', text: 'Changed' };

  const isRemoved = diff.type === 'removed';
  const isNew = diff.type === 'new';
  const hasSingleTabOnly = isNew || isRemoved;
  const availableTabs = hasSingleTabOnly ? [TABS[0]] : TABS;

  // True infra errors only (isError). Added/removed/changed always render as
  // visual deltas — even if media is sparse — never the error panel.
  const hasAnyMedia = Boolean(diff.expected || diff.actual || diff.diff);
  const showErrorPanel = Boolean(diff.isError) && !hasAnyMedia;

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
  const singleImageSrc = isRemoved ? diff.expected : diff.actual;
  const shouldShowSingleImage = isSideBySide && hasSingleTabOnly && Boolean(singleImageSrc);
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

  const openLightbox = () => {
    if (shouldShowSingleImage && singleImageSrc) {
      open({
        alt: isRemoved ? 'Baseline (removed)' : 'Actual',
        kind: 'image',
        src: `/${singleImageSrc}`,
      });
      return;
    }
    if (isSlider && diff.actual && diff.expected) {
      open({
        actual: `/${diff.actual}`,
        expected: `/${diff.expected}`,
        kind: 'slider',
        label: `${diff.label} · Slider`,
      });
      return;
    }
    if (isDiff && diff.diff) {
      open({ alt: 'Diff', kind: 'image', src: `/${diff.diff}` });
      return;
    }
    if (isExpected && diff.expected) {
      open({ alt: 'Expected', kind: 'image', src: `/${diff.expected}` });
      return;
    }
    if (isActual && diff.actual) {
      open({ alt: 'Actual', kind: 'image', src: `/${diff.actual}` });
      return;
    }
    if (shouldShowSideBySide && diff.actual && diff.expected) {
      open({
        actual: `/${diff.actual}`,
        expected: `/${diff.expected}`,
        kind: 'side',
        label: `${diff.label} · Side-by-side`,
      });
    }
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

      {showErrorPanel ? (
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
            <div
              className='diff-stage'
              style={{ '--stage-aspect': stageAspect ?? undefined } as React.CSSProperties}
            >
              <DiffanyReportExpandControl onExpand={openLightbox} />
              {shouldShowSingleImage && singleImageSrc && (
                <div className='single-image-block'>
                  <div className='side-label'>{isRemoved ? 'Baseline (removed)' : 'Actual'}</div>
                  <DiffanyReportImage
                    alt={isRemoved ? 'Baseline (removed)' : 'Actual'}
                    src={`/${singleImageSrc}`}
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
