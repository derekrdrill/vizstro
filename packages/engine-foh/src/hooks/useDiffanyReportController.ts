'use client';

import { useEffect, useState } from 'react';
import type { DiffEntry, InlineReportData, ReportConfig, ReportMeta } from '../types';

const DIFFS_PATH = './diffs.json';
const META_PATH = './report-meta.json';
const CONFIG_PATH = './report-config.json';

const DEFAULT_REPORT_CONFIG: ReportConfig = {
  defaultCollapsed: false,
  groupByHierarchy: true,
};

const sortDiffs = (items: DiffEntry[]): DiffEntry[] => {
  const rank: Record<string, number> = { changed: 1, new: 0, removed: 2 };
  return [...items].sort((a, b) => {
    const rA = rank[a.type] ?? 3;
    const rB = rank[b.type] ?? 3;
    if (rA !== rB) return rA - rB;
    return (a.label || '').localeCompare(b.label || '');
  });
};

const readInlineData = (): InlineReportData | null => {
  if (typeof window === 'undefined') return null;
  const data = (window as unknown as { __VIZSTRO__?: InlineReportData }).__VIZSTRO__;
  return data && Array.isArray(data.diffs) ? data : null;
};

export default function useDiffanyReportController() {
  const [diffs, setDiffs] = useState<DiffEntry[]>([]);
  const [meta, setMeta] = useState<ReportMeta | null>(null);
  const [reportConfig, setReportConfig] = useState<ReportConfig>(DEFAULT_REPORT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Preferred path: data inlined into the HTML by the CLI (no fetch needed,
    // so the report works when served or opened directly as a file).
    const inline = readInlineData();
    if (inline) {
      setDiffs(sortDiffs(inline.diffs ?? []));
      setMeta(inline.meta ?? null);
      setReportConfig({ ...DEFAULT_REPORT_CONFIG, ...inline.reportConfig });
      setLoading(false);
      return;
    }

    // Fallback: fetch the JSON artifacts (works when served over HTTP).
    const getReportData = async () => {
      try {
        const res = await fetch(DIFFS_PATH);
        if (!res.ok) {
          throw new Error('Failed to load diffs.json');
        }

        setDiffs(sortDiffs(await res.json()));

        // Metadata and config are best-effort; the report still renders without them.
        try {
          const metaRes = await fetch(META_PATH);
          if (metaRes.ok) setMeta((await metaRes.json()) as ReportMeta);
        } catch {
          // Ignore missing metadata.
        }
        try {
          const configRes = await fetch(CONFIG_PATH);
          if (configRes.ok) {
            setReportConfig({ ...DEFAULT_REPORT_CONFIG, ...(await configRes.json()) });
          }
        } catch {
          // Ignore missing config; defaults apply.
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load diffs';
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    getReportData();
  }, []);

  return { diffs, error, loading, meta, reportConfig };
}
