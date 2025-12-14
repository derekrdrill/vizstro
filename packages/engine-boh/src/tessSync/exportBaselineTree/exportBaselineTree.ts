import { execSync } from "child_process";

/**
 * Exports the baseline git reference to a temp directory using git archive.
 * Matches: git -C "${REPO_ROOT}" archive "${BASELINE_REF}" | tar -x -C "${TMP_DIR}"
 */
async function exportBaselineTree({
  projectRoot,
  baselineRef,
  tmpDir,
}: {
  projectRoot: string;
  baselineRef: string;
  tmpDir: string;
}): Promise<void> {
  console.log(`[vizstro-baseline] Exporting ${baselineRef} to ${tmpDir}`);

  // Use git archive piped to tar extract (matches bash behavior exactly)
  execSync(`git archive ${baselineRef} | tar -x -C "${tmpDir}"`, {
    cwd: projectRoot,
    stdio: "inherit",
  });
}

export default exportBaselineTree;

