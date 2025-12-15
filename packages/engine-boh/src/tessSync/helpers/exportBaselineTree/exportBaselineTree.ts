import { spawn } from 'child_process';

/**
 * Exports the baseline git reference to a temp directory using git archive.
 * Matches: git -C "${REPO_ROOT}" archive "${BASELINE_REF}" | tar -x -C "${TMP_DIR}"
 * Uses spawn instead of execSync to allow spinner animation during the operation.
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
  return new Promise((resolve, reject) => {
    // Use git archive piped to tar extract (matches bash behavior exactly)
    // Spawn allows the event loop to continue, so spinners can animate
    const gitArchive = spawn('git', ['archive', baselineRef], {
      cwd: projectRoot,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const tarExtract = spawn('tar', ['-x', '-C', tmpDir], {
      cwd: projectRoot,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    // Pipe git archive output to tar extract
    if (gitArchive.stdout && tarExtract.stdin) {
      gitArchive.stdout.pipe(tarExtract.stdin);
    }
    gitArchive.stderr?.pipe(process.stderr);

    let errorOutput = '';

    tarExtract.stderr?.on('data', data => {
      errorOutput += data.toString();
    });

    // When git archive finishes, close tar's stdin
    gitArchive.on('close', code => {
      if (code !== 0) {
        reject(new Error(`git archive failed with code ${code}`));
      } else if (tarExtract.stdin) {
        tarExtract.stdin.end();
      }
    });

    tarExtract.on('close', code => {
      if (code !== 0) {
        if (errorOutput) {
          console.error(errorOutput);
        }
        reject(new Error(`tar extract failed with code ${code}`));
      } else {
        resolve();
      }
    });

    gitArchive.on('error', error => {
      reject(error);
    });

    tarExtract.on('error', error => {
      reject(error);
    });
  });
}

export default exportBaselineTree;
