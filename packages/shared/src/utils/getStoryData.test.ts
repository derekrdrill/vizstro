import fs from 'fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Stats } from 'fs';
import getStoryData from './getStoryData.js';

vi.mock('fs');

const mockIndex = ({ index }: { index: object }) => {
  vi.mocked(fs.existsSync).mockReturnValue(true);
  vi.mocked(fs.statSync).mockReturnValue({ isFile: () => true } as Stats);
  vi.mocked(fs.readFileSync).mockReturnValue(JSON.stringify(index));
};

describe('getStoryData', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('returns story entries and drops docs entries', () => {
    mockIndex({
      index: {
        entries: {
          'button--docs': { id: 'button--docs', type: 'docs' },
          'button--primary': { id: 'button--primary', name: 'Primary', type: 'story' },
        },
      },
    });

    expect(getStoryData({ indexPath: '/sb/index.json' })).toEqual([
      { id: 'button--primary', name: 'Primary', type: 'story' },
    ]);
  });

  it('supports the legacy `stories` key', () => {
    mockIndex({ index: { stories: { 'card--default': { id: 'card--default' } } } });

    expect(getStoryData({ indexPath: '/sb/stories.json' })).toEqual([{ id: 'card--default' }]);
  });

  it('throws when the index file is missing', () => {
    vi.mocked(fs.existsSync).mockReturnValue(false);

    expect(() => getStoryData({ indexPath: '/sb/index.json' })).toThrow(
      /Storybook index not found/,
    );
  });

  it('throws when the path is a directory', () => {
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.statSync).mockReturnValue({ isFile: () => false } as Stats);

    expect(() => getStoryData({ indexPath: '/sb' })).toThrow(/is a directory/);
  });
});
