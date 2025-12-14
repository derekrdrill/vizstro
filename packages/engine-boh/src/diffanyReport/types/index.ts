/**
 * Diff entry for the report UI.
 * Matches the structure expected by the report app.
 */
type DiffEntry = {
  actual?: string | null;
  diff?: string | null;
  expected?: string | null;
  label: string;
  storyId: string | null;
  storyName: string | null;
  storyTitle: string | null;
  type: 'new' | 'changed' | 'removed';
};

export type { DiffEntry };
