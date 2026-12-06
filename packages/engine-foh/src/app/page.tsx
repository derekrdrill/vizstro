'use client';

import { useState } from 'react';
import {
  DiffanyReportCard,
  DiffanyReportGallery,
  DiffanyReportGroup,
  DiffanyReportHeader,
  DiffanyReportStatCard,
  DiffanyReportToolbar,
} from '../components';
import type { BulkToggle } from '../components/DiffanyReportGroup/DiffanyReportGroup';
import useDiffanyReportController from '../hooks/useDiffanyReportController';
import useDiffanyReportFilters from '../hooks/useDiffanyReportFilters';
import groupReportEntries from '../utils/groupReportEntries';

/**
 * Diffany the Expo's Report - Main page
 * Presents visual regression test findings in an elegant, interactive format.
 */
export default function ReportPage() {
  const { diffs, error, loading, meta, reportConfig } = useDiffanyReportController();
  const { active, clearFilters, counts, filtered, isFiltering, query, setQuery, toggleCategory } =
    useDiffanyReportFilters({ diffs });

  const hasDiffs = diffs.length > 0;

  // Stats reflect the whole run (never the active filter).
  const changedCount = meta?.changed ?? counts.changed;
  const newCount = meta?.added ?? counts.new;
  const removedCount = meta?.removed ?? counts.removed;
  const errorCount = meta?.errored ?? counts.errored;
  const totalCount = meta?.total ?? diffs.length;
  const changeCount = newCount + changedCount + removedCount;

  const isLoading = loading;
  const hasError = !loading && !!error;
  const isEmpty = !loading && !error && !hasDiffs;
  const shouldShowDiffs = !loading && !error && hasDiffs;
  const shouldShowStats = !loading && !error;
  const hasErroredStories = errorCount > 0;

  const [bulkToggle, setBulkToggle] = useState<BulkToggle | null>(null);
  const expandAll = () =>
    setBulkToggle(previous => ({ open: true, version: (previous?.version ?? 0) + 1 }));
  const collapseAll = () =>
    setBulkToggle(previous => ({ open: false, version: (previous?.version ?? 0) + 1 }));

  const hasResults = filtered.length > 0;
  const shouldGroup = reportConfig.groupByHierarchy;
  const groups = shouldGroup ? groupReportEntries({ entries: filtered }) : null;
  // Show expand/collapse whenever grouping is on and snapshots are in view —
  // including during search, and even if results land in a single folder.
  const showGroupControls = Boolean(shouldGroup && hasResults);
  // Stable across search keystrokes; only chip toggles trigger the gallery fade.
  const filterTransitionKey = [...active].sort().join('|');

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

        {shouldShowDiffs && (
          <DiffanyReportToolbar
            active={active}
            counts={counts}
            isFiltering={isFiltering}
            matchCount={filtered.length}
            onClear={clearFilters}
            onCollapseAll={showGroupControls ? collapseAll : undefined}
            onExpandAll={showGroupControls ? expandAll : undefined}
            onQueryChange={setQuery}
            onToggle={toggleCategory}
            query={query}
          />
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

          {shouldShowDiffs && (
            <DiffanyReportGallery transitionKey={filterTransitionKey}>
              {!hasResults ? (
                <div className='empty-state'>
                  <h2 className='empty-state-title'>No matches</h2>
                  <p className='empty-state-subtitle muted'>
                    No components match your search or filters.
                  </p>
                  <button className='report-clear' onClick={clearFilters} type='button'>
                    Clear filters
                  </button>
                </div>
              ) : shouldGroup && groups ? (
                groups.map(group => (
                  <DiffanyReportGroup
                    bulk={bulkToggle}
                    defaultCollapsed={reportConfig.defaultCollapsed}
                    group={group}
                    key={group.path}
                  />
                ))
              ) : (
                filtered.map(diff => <DiffanyReportCard diff={diff} key={diff.label} />)
              )}
            </DiffanyReportGallery>
          )}
        </div>
      </main>
    </div>
  );
}
