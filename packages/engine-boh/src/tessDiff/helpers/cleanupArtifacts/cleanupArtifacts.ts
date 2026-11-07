import fs from 'fs';
import type { PlaywrightArtifacts } from '../../types/index.js';

function cleanupArtifacts({
  configFile,
  reporterFile,
  resultsFile,
  testFilePath,
}: PlaywrightArtifacts): void {
  const files = [configFile, reporterFile, resultsFile, testFilePath];
  for (const file of files) {
    if (file && fs.existsSync(file)) {
      try {
        fs.rmSync(file, { force: true, recursive: false });
      } catch {
        // Intentionally ignore cleanup failures.
      }
    }
  }
}

export default cleanupArtifacts;
