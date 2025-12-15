import fs from 'fs';
import path from 'path';
import simpleGit from 'simple-git';

/**
 * Result of baseline git status validation.
 */
type BaselineGitStatusResult = {
  isTracked: boolean;
  trackedFiles: string[];
  message: string;
  shouldFail: boolean;
};

/**
 * Gets validated baseline git status.
 * Always warns if tracked (in both CI and local), but allows continuation.
 * Users can choose to track baselines if they want, though it's not recommended.
 */
async function getValidatedBaselineGitStatus({
  baselineDir,
  projectRoot = process.cwd(),
}: {
  baselineDir: string;
  projectRoot?: string;
}): Promise<BaselineGitStatusResult> {
  const fullBaselinePath = path.resolve(projectRoot, baselineDir);

  // Check if baseline directory exists
  const baselineExists = fs.existsSync(fullBaselinePath);
  if (!baselineExists) {
    return {
      isTracked: false,
      message: 'Baseline directory does not exist (this is OK for first-time setup)',
      shouldFail: false,
      trackedFiles: [],
    };
  }

  // Check if baseline directory is tracked by git
  const git = simpleGit(projectRoot);
  const trackedFiles = await getTrackedBaselineFiles({ baselineDir: fullBaselinePath, git });

  const hasTrackedFiles = trackedFiles.length > 0;
  // Never fail - always warn but allow continuation (defensive, not restrictive)
  const shouldFail = false;

  if (hasTrackedFiles) {
    const fileList = trackedFiles.slice(0, 5).join(', ');
    const moreFiles = trackedFiles.length > 5 ? ` and ${trackedFiles.length - 5} more` : '';
    const message =
      `⚠️  WARNING: Baseline files are tracked by git.\n\n` +
      `Local baselines should typically remain local-only (gitignored).\n` +
      `CI baselines (GitHub artifacts, S3, or Vizstro Cloud) are the recommended source of truth.\n\n` +
      `Tracked files: ${fileList}${moreFiles}\n\n` +
      `If you want to untrack them:\n` +
      `1. Remove from git: git rm -r --cached ${baselineDir}\n` +
      `2. Ensure .gitignore contains: ${baselineDir}/\n` +
      `3. Commit the removal\n\n` +
      `Continuing with tracked baselines...`;

    return {
      isTracked: true,
      message,
      shouldFail,
      trackedFiles,
    };
  }

  return {
    isTracked: false,
    message: 'Baseline directory is not tracked by git (recommended)',
    shouldFail: false,
    trackedFiles: [],
  };
}

/**
 * Gets list of baseline files that are tracked by git.
 */
async function getTrackedBaselineFiles({
  baselineDir,
  git,
}: {
  baselineDir: string;
  git: ReturnType<typeof simpleGit>;
}): Promise<string[]> {
  try {
    // Get relative path from git root
    const gitRoot = await git.revparse(['--show-toplevel']);
    const relativeBaselineDir = path.relative(gitRoot, baselineDir);

    // Check if any files in baseline directory are tracked
    const trackedFiles = await git.raw(['ls-files', relativeBaselineDir]);

    if (!trackedFiles || trackedFiles.trim().length === 0) {
      return [];
    }

    return trackedFiles
      .trim()
      .split('\n')
      .filter((file: string) => file.length > 0);
  } catch {
    // If git command fails, assume not tracked (safer default)
    return [];
  }
}

export default getValidatedBaselineGitStatus;
export type { BaselineGitStatusResult };
