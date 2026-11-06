'use client';

import { DiffanyReportCard, DiffanyReportHeader, DiffanyReportStatCard } from '../components';
import useDiffanyReportController from '../hooks/useDiffanyReportController';

/**
 * Diffany the Expo's Report - Main page
 * Presents visual regression test findings in an elegant, interactive format.
 */
export default function ReportPage() {
  const { diffs, error, loading, meta } = useDiffanyReportController();

  const hasDiffs = diffs.length > 0;
  const newCount = meta?.added ?? diffs.filter(diff => diff.type === 'new').length;
  const changedCount = meta?.changed ?? diffs.filter(diff => diff.type === 'changed').length;
  const removedCount = meta?.removed ?? diffs.filter(diff => diff.type === 'removed').length;
  const totalCount = meta?.total ?? diffs.length;

  const isLoading = loading;
  const hasError = !loading && !!error;
  const isEmpty = !loading && !error && !hasDiffs;
  const shouldShowDiffs = !loading && !error && hasDiffs;
  const shouldShowStats = !loading && !error;

  return (
    <div className='app'>
      <DiffanyReportHeader hasFailures={hasDiffs} meta={meta} />

      <main className='report-main'>
        {shouldShowStats && (
          <div className='stat-grid'>
            <DiffanyReportStatCard
              accentClassName='stat-card-total'
              count={totalCount}
              label='Stories'
            />
            <DiffanyReportStatCard
              accentClassName='stat-card-changed'
              count={changedCount}
              label='Updated'
            />
            <DiffanyReportStatCard
              accentClassName='stat-card-added'
              count={newCount}
              label='Added'
            />
            <DiffanyReportStatCard
              accentClassName='stat-card-removed'
              count={removedCount}
              label='Removed'
            />
          </div>
        )}

        <div className='gallery'>
          {isLoading && <p className='centered muted'>Loading diffs…</p>}
          {hasError && <p className='centered error'>Error: {error}</p>}
          {isEmpty && (
            <div className='empty-state'>
              <span aria-hidden='true' className='empty-state-icon'>
                ✓
              </span>
              <h2 className='empty-state-title'>All clear</h2>
              <p className='empty-state-subtitle muted'>
                No visual differences detected in this run.
              </p>
            </div>
          )}
          {shouldShowDiffs && diffs.map(diff => <DiffanyReportCard diff={diff} key={diff.label} />)}
        </div>
      </main>
    </div>
  );
}
