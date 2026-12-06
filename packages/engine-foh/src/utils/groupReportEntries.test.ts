import { describe, expect, it } from 'vitest';
import {
  addedEntry,
  allEntries,
  changedEntry,
  removedEntry,
} from '../components/_fixtures/diffEntries';
import type { DiffEntry } from '../types';
import groupReportEntries from './groupReportEntries';

describe('groupReportEntries', () => {
  it('groups by storyTitle path and sorts alphabetically', () => {
    const groups = groupReportEntries({ entries: allEntries });

    expect(groups.map(group => group.path)).toEqual([
      'Components/Button',
      'Components/Card',
      'Overlays/Modal',
    ]);
    expect(groups[0].segments).toEqual(['Components', 'Button']);
    expect(groups[0].items).toEqual([changedEntry, addedEntry]);
    expect(groups[1].items).toEqual([removedEntry]);
  });

  it('preserves incoming order within a group', () => {
    const first = { ...changedEntry, label: 'A', storyId: 'a' };
    const second = { ...addedEntry, label: 'B', storyId: 'b' };
    const groups = groupReportEntries({ entries: [second, first] });

    expect(groups).toHaveLength(1);
    expect(groups[0].items.map(entry => entry.storyId)).toEqual(['b', 'a']);
  });

  it('puts entries without a storyTitle into Ungrouped', () => {
    const orphan: DiffEntry = {
      ...changedEntry,
      label: 'orphan',
      storyId: 'orphan',
      storyTitle: null,
    };
    const blank: DiffEntry = {
      ...changedEntry,
      label: 'blank',
      storyId: 'blank',
      storyTitle: '   ',
    };

    const groups = groupReportEntries({ entries: [orphan, blank] });

    expect(groups).toEqual([
      {
        items: [orphan, blank],
        path: 'Ungrouped',
        segments: ['Ungrouped'],
      },
    ]);
  });

  it('trims path segments and ignores empty pieces', () => {
    const entry: DiffEntry = {
      ...changedEntry,
      storyTitle: ' Pages // Photos / ',
    };

    const groups = groupReportEntries({ entries: [entry] });

    expect(groups[0].path).toBe('Pages/Photos');
    expect(groups[0].segments).toEqual(['Pages', 'Photos']);
  });
});
