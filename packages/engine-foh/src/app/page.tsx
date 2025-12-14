'use client';

import { DiffanyReportCard, DiffanyReportSummaryItem } from '../components';
import useDiffanyReportController from '../hooks/useDiffanyReportController';

/**
 * Diffany the Expo's Report - Main page
 * Presents visual regression test findings in an elegant, interactive format.
 */
export default function ReportPage() {
  const { diffs, error, loading } = useDiffanyReportController();

  const hasDiffs = diffs.length > 0;
  const newCount = diffs.filter(diff => diff.type === 'new').length;
  const changedCount = diffs.filter(diff => diff.type === 'changed').length;
  const removedCount = diffs.filter(diff => diff.type === 'removed').length;
  const subtitle = loading || !hasDiffs ? '' : 'Visual changes detected';

  const isLoading = loading;
  const hasError = !loading && !!error;
  const isEmpty = !loading && !error && !hasDiffs;
  const shouldShowDiffs = !loading && !error && hasDiffs;
  const hasNew = newCount > 0;
  const hasChanged = changedCount > 0;
  const hasRemoved = removedCount > 0;
  const shouldShowSummary = !loading && hasDiffs;
  const hasAnySummary = hasNew || hasChanged || hasRemoved;

  return (
    <div className='app'>
      <h1 className='page-title'>Diffany the Expo&apos;s Report</h1>
      <h3 className='page-subtitle'>{subtitle}</h3>
      {shouldShowSummary && hasAnySummary && (
        <div className='summary-list'>
          {hasNew && (
            <DiffanyReportSummaryItem
              count={newCount}
              dotClassName='summary-dot-add'
              itemClassName='summary-add'
              label='Added'
            />
          )}
          {hasChanged && (
            <DiffanyReportSummaryItem
              count={changedCount}
              dotClassName='summary-dot-update'
              itemClassName='summary-update'
              label='Updated'
            />
          )}
          {hasRemoved && (
            <DiffanyReportSummaryItem
              count={removedCount}
              dotClassName='summary-dot-remove'
              itemClassName='summary-remove'
              label='Removed'
            />
          )}
        </div>
      )}
      <div className='gallery'>
        {isLoading && <p className='centered'>Loading diffs…</p>}
        {hasError && <p className='centered error'>Error: {error}</p>}
        {isEmpty && <p className='centered'>No diffs found.</p>}
        {shouldShowDiffs && diffs.map(diff => <DiffanyReportCard diff={diff} key={diff.label} />)}
      </div>
    </div>
  );
}
