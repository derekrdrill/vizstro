'use client';

import { DiffanyReportCard, DiffanyReportHeader, DiffanyReportStatCard } from '../components';
import useDiffanyReportController from '../hooks/useDiffanyReportController';

/**
 * Diffany the Expo's Report - Main page
 * Presents visual regression test findings in an elegant, interactive format.
 */
// A diff with no comparable media is an error (run couldn't compare), not a change.
function isErrorEntry(diff: {
  actual?: string | null;
  diff?: string | null;
  expected?: string | null;
  isError?: boolean;
}): boolean {
  if (typeof diff.isError === 'boolean') return diff.isError;
  return !diff.actual && !diff.diff && !diff.expected;
}

export default function ReportPage() {
  const { diffs, error, loading, meta } = useDiffanyReportController();

  const hasDiffs = diffs.length > 0;
  const changeDiffs = diffs.filter(diff => !isErrorEntry(diff));

  const newCount = meta?.added ?? changeDiffs.filter(diff => diff.type === 'new').length;
  const changedCount = meta?.changed ?? changeDiffs.filter(diff => diff.type === 'changed').length;
  const removedCount = meta?.removed ?? changeDiffs.filter(diff => diff.type === 'removed').length;
  const errorCount = meta?.errored ?? diffs.filter(isErrorEntry).length;
  const totalCount = meta?.total ?? diffs.length;
  const changeCount = newCount + changedCount + removedCount;

  const isLoading = loading;
  const hasError = !loading && !!error;
  const isEmpty = !loading && !error && !hasDiffs;
  const shouldShowDiffs = !loading && !error && hasDiffs;
  const shouldShowStats = !loading && !error;
  const hasErroredStories = errorCount > 0;

  return (
    <div className='app'>
      <DiffanyReportHeader changeCount={changeCount} errorCount={errorCount} meta={meta} />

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
              label='Changed'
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
            {hasErroredStories && (
              <DiffanyReportStatCard
                accentClassName='stat-card-errored'
                count={errorCount}
                label='Errored'
              />
            )}
          </div>
        )}

        <div aria-busy={isLoading} className='gallery'>
          {isLoading && <p className='centered muted'>Loading diffs…</p>}
          {hasError && (
            <p className='centered error' role='alert'>
              Error: {error}
            </p>
          )}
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
