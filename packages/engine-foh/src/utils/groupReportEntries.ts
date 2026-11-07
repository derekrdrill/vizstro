import type { DiffEntry } from '../types';

export type ReportGroup = {
  items: DiffEntry[];
  /** Full Storybook title path, e.g. "Pages/Photos/PageRoot". */
  path: string;
  /** Path split into breadcrumb segments, e.g. ["Pages", "Photos", "PageRoot"]. */
  segments: string[];
};

const SEPARATOR = '/';
const UNGROUPED = 'Ungrouped';

const segmentsOf = ({ entry }: { entry: DiffEntry }): string[] => {
  const title = (entry.storyTitle ?? '').trim();
  if (!title) return [UNGROUPED];
  const parts = title
    .split(SEPARATOR)
    .map(part => part.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [UNGROUPED];
};

/**
 * Groups entries into one flat row per Storybook title path. Each group keeps
 * its full breadcrumb (so the folder/layer is always explicit without nesting)
 * and preserves the incoming entry order within the group. Groups are ordered
 * alphabetically by path so related folders cluster predictably.
 */
export default function groupReportEntries({ entries }: { entries: DiffEntry[] }): ReportGroup[] {
  const groups = new Map<string, ReportGroup>();

  for (const entry of entries) {
    const segments = segmentsOf({ entry });
    const path = segments.join(SEPARATOR);
    const existing = groups.get(path);
    if (existing) {
      existing.items.push(entry);
    } else {
      groups.set(path, { items: [entry], path, segments });
    }
  }

  return [...groups.values()].sort((a, b) => a.path.localeCompare(b.path));
}
