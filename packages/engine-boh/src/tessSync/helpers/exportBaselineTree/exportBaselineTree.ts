import { execSync } from 'child_process';

/**
 * Exports the baseline git reference to a temp directory using git archive.
 * Matches: git -C "${REPO_ROOT}" archive "${BASELINE_REF}" | tar -x -C "${TMP_DIR}"
 */
async function exportBaselineTree({
  baselineRef,
  projectRoot,
  tmpDir,
}: {
  projectRoot: string;
  baselineRef: string;
  tmpDir: string;
}): Promise<void> {
  // Use git archive piped to tar extract (matches bash behavior exactly)
  // Suppress verbose output
  try {
    execSync(`git archive ${baselineRef} | tar -x -C "${tmpDir}"`, {
      cwd: projectRoot,
      stdio: 'pipe', // Suppress verbose output
    });
  } catch (error) {
    // On error, show the output
    if (error instanceof Error && 'stdout' in error) {
      const stdout = (error as { stdout?: Buffer }).stdout;
      const stderr = (error as { stderr?: Buffer }).stderr;
      if (stdout) {
        console.error(stdout.toString());
      }
      if (stderr) {
        console.error(stderr.toString());
      }
    }
    throw error;
  }
}

export default exportBaselineTree;
