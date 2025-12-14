import fs from "fs";
import type { StoryData } from "../types";

type StoryDataIndex = {
  entries?: Record<string, StoryData>;
  stories?: Record<string, StoryData>;
};

/**
 * Reads the Storybook index file and returns story entries, excluding docs.
 * @returns StoryData[] list of snapshot-able stories from the Storybook index
 */
function getStoryData({
  indexPath,
}: {
  indexPath: string;
}): StoryData[] {
  const hasStorybookIndex = fs.existsSync(indexPath);

  if (!hasStorybookIndex) {
    throw new Error(
      `${indexPath} not found. Run \`yarn build-storybook\` or \`npm run storybook:build\` first.`,
    );
  }

  // Load the Storybook index produced by build-storybook
  const storyDataIndex = JSON.parse(
    fs.readFileSync(indexPath, "utf8"),
  ) as StoryDataIndex;

  // Filter out docs-only entries; we only want snapshot stories
  const storyDataEntries = Object.values(
    storyDataIndex.entries || storyDataIndex.stories || {},
  );
  const storyData = storyDataEntries.filter((entry) => entry.type !== "docs");

  return storyData;
}

export default getStoryData;

