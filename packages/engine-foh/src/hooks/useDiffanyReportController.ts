'use client';

import { useEffect, useState } from 'react';
import type { DiffEntry, ReportMeta } from '../types';

const DIFFS_PATH = '/diffs.json';
const META_PATH = '/report-meta.json';

export default function useDiffanyReportController() {
  const [diffs, setDiffs] = useState<DiffEntry[]>([]);
  const [meta, setMeta] = useState<ReportMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sortDiffs = (items: DiffEntry[]): DiffEntry[] => {
    const rank: Record<string, number> = { changed: 1, new: 0, removed: 2 };
    return [...items].sort((a, b) => {
      const rA = rank[a.type] ?? 3;
      const rB = rank[b.type] ?? 3;
      if (rA !== rB) return rA - rB;
      return (a.label || '').localeCompare(b.label || '');
    });
  };

  useEffect(() => {
    const getDiffMetadata = async () => {
      try {
        const res = await fetch(DIFFS_PATH);
        if (!res.ok) {
          throw new Error('Failed to load diffs.json');
        }

        const data = await res.json();
        setDiffs(sortDiffs(data));

        // Metadata is best-effort; the report still renders without it.
        try {
          const metaRes = await fetch(META_PATH);
          if (metaRes.ok) {
            setMeta((await metaRes.json()) as ReportMeta);
          }
        } catch {
          // Ignore missing metadata.
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load diffs';
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    getDiffMetadata();
  }, []);

  return { diffs, error, loading, meta };
}
