import simpleGit from 'simple-git';

/**
 * Gets the list of changed files from git diff.
 * Free tier: Simple git diff against baseline ref.
 */
async function getChangedFiles({
  gitRef,
  projectRoot,
}: {
  gitRef: string;
  projectRoot: string;
}): Promise<string[]> {
  const git = simpleGit(projectRoot);

  try {
    // Get diff between current HEAD and the baseline ref
    const diffSummary = await git.diffSummary([gitRef, 'HEAD']);

    // Extract changed file paths
    const changedFiles = diffSummary.files.map(file => file.file);

    return changedFiles;
  } catch {
    // If ref doesn't exist or other git error, return empty array
    // This allows the tool to work even if git history is incomplete
    return [];
  }
}

export default getChangedFiles;
