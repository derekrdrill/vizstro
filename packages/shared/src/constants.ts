import path from "path";

// Timeouts (in milliseconds)
const VIZSTRO_VISIBILITY_TIMEOUT = 10000;
const VIZSTRO_NETWORK_IDLE_TIMEOUT = 10000;
const VIZSTRO_IMAGE_LOAD_TIMEOUT = 10000;

// Snapshot comparison thresholds
const VIZSTRO_MAX_DIFF_PIXEL_RATIO = 0.01;
const VIZSTRO_SNAPSHOT_THRESHOLD = 0.01;

// File patterns
const VIZSTRO_DIFF_FILE_SUFFIX = "-diff.png";
const VIZSTRO_ACTUAL_FILE_SUFFIX = "-actual.png";
const VIZSTRO_EXPECTED_FILE_SUFFIX = "-expected.png";
const VIZSTRO_PLATFORM_SUFFIXES = ["linux", "darwin", "win32"];

// File names
const VIZSTRO_DIFFS_JSON_FILENAME = "diffs.json";
const VIZSTRO_STORY_INDEX_CACHE_FILENAME = "story-index-cache.json";

// Paths relative to report app (for web serving)
const VIZSTRO_RESULTS_SUBPATH = "test-results";

// Selectors
const VIZSTRO_ROOT_SELECTOR = "#root";
const VIZSTRO_BODY_SELECTOR = "body";

// Storybook iframe URL template
const getStorybookIframeUrl = ({
  storyId,
  port = 6006,
}: {
  storyId: string;
  port?: number;
}) => `http://localhost:${port}/iframe.html?id=${storyId}&viewMode=story`;

export {
  VIZSTRO_ACTUAL_FILE_SUFFIX,
  VIZSTRO_BODY_SELECTOR,
  VIZSTRO_DIFFS_JSON_FILENAME,
  VIZSTRO_DIFF_FILE_SUFFIX,
  VIZSTRO_EXPECTED_FILE_SUFFIX,
  VIZSTRO_IMAGE_LOAD_TIMEOUT,
  VIZSTRO_MAX_DIFF_PIXEL_RATIO,
  VIZSTRO_NETWORK_IDLE_TIMEOUT,
  VIZSTRO_PLATFORM_SUFFIXES,
  VIZSTRO_RESULTS_SUBPATH,
  VIZSTRO_ROOT_SELECTOR,
  VIZSTRO_SNAPSHOT_THRESHOLD,
  VIZSTRO_STORY_INDEX_CACHE_FILENAME,
  VIZSTRO_VISIBILITY_TIMEOUT,
  getStorybookIframeUrl,
};
