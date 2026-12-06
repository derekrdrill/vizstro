import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  addedEntry,
  allEntries,
  changedEntry,
  erroredEntry,
  removedEntry,
} from '../components/_fixtures/diffEntries';
import useDiffanyReportFilters, { categoryOf } from './useDiffanyReportFilters';

describe('categoryOf', () => {
  it('maps entry types and isError to categories', () => {
    expect(categoryOf({ entry: changedEntry })).toBe('changed');
    expect(categoryOf({ entry: addedEntry })).toBe('new');
    expect(categoryOf({ entry: removedEntry })).toBe('removed');
    expect(categoryOf({ entry: erroredEntry })).toBe('errored');
  });
});

describe('useDiffanyReportFilters', () => {
  it('exposes counts for every category', () => {
    const { result } = renderHook(() => useDiffanyReportFilters({ diffs: allEntries }));

    expect(result.current.counts).toEqual({
      changed: 1,
      errored: 1,
      new: 1,
      removed: 1,
    });
    expect(result.current.filtered).toHaveLength(4);
    expect(result.current.isFiltering).toBe(false);
  });

  it('toggleCategory filters and updates isFiltering', () => {
    const { result } = renderHook(() => useDiffanyReportFilters({ diffs: allEntries }));

    act(() => {
      result.current.toggleCategory({ category: 'new' });
    });

    expect(result.current.active.has('new')).toBe(true);
    expect(result.current.isFiltering).toBe(true);
    expect(result.current.filtered.map(entry => entry.storyId)).toEqual([
      'components-button--ghost',
    ]);

    act(() => {
      result.current.toggleCategory({ category: 'new' });
    });

    expect(result.current.active.size).toBe(0);
    expect(result.current.filtered).toHaveLength(4);
  });

  it('setQuery filters by label and sorts alphabetically', () => {
    const { result } = renderHook(() => useDiffanyReportFilters({ diffs: allEntries }));

    act(() => {
      result.current.setQuery('button');
    });

    expect(result.current.isFiltering).toBe(true);
    expect(result.current.filtered.map(entry => entry.label)).toEqual([
      'Button › Ghost',
      'Button › Primary',
    ]);
  });

  it('clearFilters resets query and chips', () => {
    const { result } = renderHook(() => useDiffanyReportFilters({ diffs: allEntries }));

    act(() => {
      result.current.toggleCategory({ category: 'changed' });
      result.current.setQuery('modal');
    });

    act(() => {
      result.current.clearFilters();
    });

    expect(result.current.query).toBe('');
    expect(result.current.active.size).toBe(0);
    expect(result.current.isFiltering).toBe(false);
    expect(result.current.filtered).toHaveLength(4);
  });
});
