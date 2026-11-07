/**
 * Diff entry for the report UI.
 * Matches the structure expected by the report app.
 */
export type DiffEntry = {
  actual?: string | null;
  diff?: string | null;
  diffRatio?: number | null;
  error?: string | null;
  expected?: string | null;
  /** true = run could not compare (error to fix); false = visual change to review. */
  isError?: boolean;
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
  errored: number;
  generatedAt: string | null;
  passed: number;
  removed: number;
  total: number;
};

/**
 * Report UI preferences emitted alongside diffs.json (report-config.json).
 */
export type ReportConfig = {
  defaultCollapsed: boolean;
  groupByHierarchy: boolean;
};

/**
 * Data inlined into the static export by the CLI so the report renders without
 * a network fetch (works served or opened directly as a file).
 */
export type InlineReportData = {
  diffs?: DiffEntry[];
  meta?: ReportMeta | null;
  reportConfig?: ReportConfig | null;
};
