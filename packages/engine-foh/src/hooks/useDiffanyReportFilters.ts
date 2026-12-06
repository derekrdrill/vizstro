'use client';

import { startTransition, useMemo, useState } from 'react';
import type { DiffEntry } from '../types';

export type DiffCategory = 'changed' | 'errored' | 'new' | 'removed';

export const categoryOf = ({ entry }: { entry: DiffEntry }): DiffCategory => {
  const isError =
    typeof entry.isError === 'boolean'
      ? entry.isError
      : !entry.actual && !entry.diff && !entry.expected;
  return isError ? 'errored' : entry.type;
};

const haystackOf = ({ entry }: { entry: DiffEntry }): string =>
  `${entry.label} ${entry.storyTitle ?? ''} ${entry.storyName ?? ''}`.toLowerCase();

/**
 * Client-side search/filter state for the report gallery. Returns the derived
 * (filtered, alphabetically ordered) entries plus the controls to drive a toolbar.
 */
export default function useDiffanyReportFilters({ diffs }: { diffs: DiffEntry[] }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<Set<DiffCategory>>(new Set());

  const counts = useMemo(() => {
    const base: Record<DiffCategory, number> = { changed: 0, errored: 0, new: 0, removed: 0 };
    for (const entry of diffs) base[categoryOf({ entry })] += 1;
    return base;
  }, [diffs]);

  // Defer the gallery recompute so chip presses stay snappy; the gallery
  // crossfade (DiffanyReportGallery) handles the visual soften.
  const toggleCategory = ({ category }: { category: DiffCategory }) => {
    startTransition(() => {
      setActive(previous => {
        const next = new Set(previous);
        if (next.has(category)) next.delete(category);
        else next.add(category);
        return next;
      });
    });
  };

  const clearFilters = () => {
    startTransition(() => {
      setActive(new Set());
      setQuery('');
    });
  };

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const matches = diffs.filter(entry => {
      const matchesCategory = active.size === 0 || active.has(categoryOf({ entry }));
      const matchesQuery =
        normalizedQuery === '' || haystackOf({ entry }).includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });

    return [...matches].sort((a, b) => (a.label || '').localeCompare(b.label || ''));
  }, [active, diffs, query]);

  const isFiltering = query.trim() !== '' || active.size > 0;

  return {
    active,
    clearFilters,
    counts,
    filtered,
    isFiltering,
    query,
    setQuery,
    toggleCategory,
  };
}
