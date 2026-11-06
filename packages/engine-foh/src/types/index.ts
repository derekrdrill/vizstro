/**
 * Diff entry for the report UI.
 * Matches the structure expected by the report app.
 */
export type DiffEntry = {
  actual?: string | null;
  diff?: string | null;
  diffRatio?: number | null;
  expected?: string | null;
  label: string;
  pixelsChanged?: number | null;
  storyId: string | null;
  storyName: string | null;
  storyTitle: string | null;
  type: 'new' | 'changed' | 'removed';
};

/**
 * Run metadata emitted alongside diffs.json.
 */
export type ReportMeta = {
  added: number;
  branch: string | null;
  changed: number;
  failed: number;
  generatedAt: string | null;
  passed: number;
  removed: number;
  total: number;
};
