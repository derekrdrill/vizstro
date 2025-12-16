import fs from 'fs';
import path from 'path';
import type { StoryData } from '../types.js';

type StoryDataIndex = {
  entries?: Record<string, StoryData>;
  stories?: Record<string, StoryData>;
};

/**
 * Reads the Storybook index file and returns story entries, excluding docs.
 */
function getStoryData({ indexPath }: { indexPath: string }): StoryData[] {
  const normalizedPath = path.resolve(indexPath);

  if (!fs.existsSync(normalizedPath)) {
    throw new Error(
      `Storybook index not found at ${normalizedPath}. Run \`yarn build-storybook\` or \`npm run storybook:build\` first.`,
    );
  }

  const stats = fs.statSync(normalizedPath);
  if (!stats.isFile()) {
    throw new Error(
      `${normalizedPath} is a directory, not a file. Expected path to index.json file.`,
    );
  }

  const fileContent = fs.readFileSync(normalizedPath, 'utf8');
  const storyDataIndex = JSON.parse(fileContent) as StoryDataIndex;

  // Filter out docs-only entries; we only want snapshot stories
  const storyDataEntries = Object.values(storyDataIndex.entries || storyDataIndex.stories || {});
  const storyData = storyDataEntries.filter(entry => entry.type !== 'docs');

  return storyData;
}

export default getStoryData;
