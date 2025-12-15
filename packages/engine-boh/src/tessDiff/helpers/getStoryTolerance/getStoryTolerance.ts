import type { StoryTolerance } from '../../types/index.js';

type StoryToleranceOverrides = Record<string, StoryTolerance>;

/**
 * Story-specific tolerance overrides for flaky or image-heavy stories.
 */
const STORY_TOLERANCE_OVERRIDES: StoryToleranceOverrides = {
  'recipes-recipescoveruploader--with-cover': {
    // Allow slightly higher pixel drift for image-heavy cover story
    maxDiffPixelRatio: 0.05,
    settleMs: 400,
    threshold: 0.02,
  },
};

/**
 * Gets tolerance settings for a specific story.
 */
function getStoryTolerance({ storyId }: { storyId: string }): StoryTolerance {
  return STORY_TOLERANCE_OVERRIDES[storyId] || {};
}

export default getStoryTolerance;
