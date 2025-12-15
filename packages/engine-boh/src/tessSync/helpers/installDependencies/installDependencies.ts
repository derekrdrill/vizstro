import { execSync } from 'child_process';

/**
 * Installs dependencies in the temp tree.
 * Suppresses verbose output, only shows errors.
 */
async function installDependencies({ tmpDir }: { tmpDir: string }): Promise<void> {
  try {
    execSync('yarn install --frozen-lockfile --non-interactive', {
      cwd: tmpDir,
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

export default installDependencies;
