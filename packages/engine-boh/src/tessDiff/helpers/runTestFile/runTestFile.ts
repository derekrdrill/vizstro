import { spawn } from 'child_process';
import fs from 'fs';
import fsPromises from 'fs/promises';
import path from 'path';
import type { StoryData } from '@vizstro/shared/dist/types.js';
import type { DiffResult } from '../../types/index.js';

/**
 * Callback type for real-time test progress updates.
 */
type ProgressCallback = (result: { passed: boolean; storyId: string; storyName?: string }) => void;

/**
 * Types for Playwright JSON reporter output.
 */
interface PlaywrightTestResult {
  status: 'passed' | 'failed' | 'skipped';
  attachments?: Array<{ name: string; path: string }>;
}

interface PlaywrightSpec {
  tests?: PlaywrightTestResult[];
}

interface PlaywrightSuite {
  specs?: PlaywrightSpec[];
}

interface PlaywrightJsonOutput {
  errors?: unknown[];
  suites?: PlaywrightSuite[];
}

/**
 * Runs a Playwright test file and parses the results.
 * Returns diff results for each story test.
 * Supports real-time progress callbacks for streaming results.
 */
async function runTestFile({
  baselineDir,
  onProgress,
  port,
  projectRoot,
  stories,
  testFile,
  update,
  workers,
}: {
  baselineDir: string;
  onProgress?: ProgressCallback;
  port: number;
  projectRoot: string;
  stories: StoryData[];
  testFile: string;
  update: boolean;
  workers: number;
}): Promise<DiffResult[]> {
  return new Promise((resolve, reject) => {
    // Verify test file exists
    if (!fs.existsSync(testFile)) {
      reject(new Error(`Test file not found: ${testFile}`));
      return;
    }

    // For update mode, watch filesystem for snapshot creation (more reliable than parsing output)
    let fileWatcher: fs.FSWatcher | null = null;
    const watchedSnapshots = new Set<string>();

    // Setup filesystem watching for update mode
    if (update && onProgress) {
      // Ensure baseline directory exists
      fsPromises
        .mkdir(baselineDir, { recursive: true })
        .then(() => {
          // Watch for new snapshot files being created
          fileWatcher = fs.watch(baselineDir, (eventType, filename) => {
            if (eventType === 'rename' && filename && filename.endsWith('.png')) {
              const snapshotPath = path.join(baselineDir, filename);

              // Wait a bit to ensure file is fully written, then check
              setTimeout(async () => {
                try {
                  const stats = await fsPromises.stat(snapshotPath);
                  if (stats.isFile() && !watchedSnapshots.has(filename)) {
                    watchedSnapshots.add(filename);

                    // Extract story ID from filename (e.g., "pages-home--default.png" -> "pages-home--default")
                    const storyId = filename.replace('.png', '');
                    const story = stories.find(s => s.id === storyId);

                    if (story) {
                      onProgress({
                        passed: true,
                        storyId: story.id,
                        storyName: story.name,
                      });
                    }
                  }
                } catch {
                  // File might not exist yet or was deleted, ignore
                }
              }, 100);
            }
          });
        })
        .catch(() => {
          // If directory creation fails, continue without watching
        });
    }

    // Copy test file to project root so Playwright can find it
    // This ensures the test file is in the same directory structure as the project
    const testFileInProject = path.join(projectRoot, 'vizstro.visual.test.js');
    // Only copy if file doesn't exist or source is newer (small optimization)
    const needsCopy =
      !fs.existsSync(testFileInProject) ||
      fs.statSync(testFile).mtimeMs > fs.statSync(testFileInProject).mtimeMs;
    if (needsCopy) {
      fs.copyFileSync(testFile, testFileInProject);
    }

    // Create minimal config file (needed for snapshotDir)
    // Use JavaScript instead of TypeScript to avoid compilation delay
    const configFile = path.join(projectRoot, 'playwright.config.vizstro.js');
    const configContent = `module.exports = {
  testDir: ${JSON.stringify(projectRoot)},
  testMatch: 'vizstro.visual.test.js',
  snapshotDir: ${JSON.stringify(baselineDir)},
  workers: ${workers},
};
`;

    // Only write config if it doesn't exist or content changed (small optimization)
    const needsConfig =
      !fs.existsSync(configFile) || fs.readFileSync(configFile, 'utf8') !== configContent;
    if (needsConfig) {
      fs.writeFileSync(configFile, configContent);
    }

    // Run Playwright test with JSON reporter
    const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    const resultsFile = path.join(projectRoot, 'playwright-results.json');

    // Use both list and json reporters: list for real-time progress, json for final results
    // Note: We can't use --quiet as it suppresses list reporter output
    // Set PYTHONUNBUFFERED=1 and ensure stdout is not buffered for real-time output
    const proc = spawn(
      npx,
      [
        'playwright',
        'test',
        '--config',
        configFile,
        '--reporter=list',
        '--reporter=json',
        `--output=${resultsFile}`,
        `--workers=${workers}`,
      ],
      {
        cwd: projectRoot, // Run from project root to resolve node_modules
        env: {
          ...process.env,
          // Force unbuffered output
          FORCE_COLOR: '0', // Disable color codes that might interfere
          // Ensure unbuffered output for real-time streaming
          NODE_NO_WARNINGS: '1', // Suppress Node warnings that might interfere
          NODE_PATH: path.join(projectRoot, 'node_modules'), // Help resolve @vizstro packages
          PLAYWRIGHT_SNAPSHOT_DIR: baselineDir,
          VIZSTRO_BASELINE_DIR: baselineDir,
          VIZSTRO_PROJECT_ROOT: projectRoot,
          VIZSTRO_STORY_INDEX_PATH: path.join(projectRoot, 'storybook-static', 'index.json'),
          VIZSTRO_STORYBOOK_PORT: String(port || 6006),
          VIZSTRO_UPDATE: update ? 'true' : 'false',
        },
        // Ensure output is not buffered
        shell: false,
        stdio: ['ignore', 'pipe', 'pipe'], // Explicitly pipe stdout/stderr
      },
    );

    // Ensure stdout is not buffered
    if (proc.stdout) {
      proc.stdout.setEncoding('utf8');
    }
    if (proc.stderr) {
      proc.stderr.setEncoding('utf8');
    }

    let stdout = '';
    let stderr = '';
    const completedTests = new Set<string>();
    let lineBuffer = ''; // Buffer for incomplete lines
    let spinnerCleared = false; // Track if spinner has been cleared

    proc.stdout?.on('data', data => {
      const output = data.toString();
      stdout += output;

      // Clear spinner on first data chunk (before parsing) to avoid interference
      if (onProgress && !spinnerCleared) {
        spinnerCleared = true;
        // Call onProgress with a special flag to clear spinner
        // We'll use a dummy result to trigger the clear
        onProgress({
          passed: true,
          storyId: '__clear_spinner__',
          storyName: undefined,
        });
      }

      // Parse list reporter output for real-time progress
      // List reporter outputs lines like:
      // "Running 67 tests using 3 workers"
      // "  ✓ Visual Regression Tests > Pages/Home - Default (123ms)"
      // "  × Visual Regression Tests > App/Header - Default (456ms)"
      if (onProgress) {
        // Combine buffer with new output and split by lines
        const fullOutput = lineBuffer + output;
        const lines = fullOutput.split('\n');

        // Keep the last incomplete line in buffer for next chunk
        lineBuffer = lines.pop() || '';

        // Process complete lines
        for (const line of lines) {
          // Match list reporter output patterns (more flexible matching)
          // Handles various formats Playwright might use:
          // - "  ✓ Visual Regression Tests > Title - Name (123ms)"
          // - "✓ Title - Name (123ms)"
          // - "  × Visual Regression Tests > Title - Name (456ms)"
          const passMatch = line.match(
            /[✓✔]\s+(?:Visual Regression Tests\s*>\s*)?(.+?)\s+\((\d+)ms\)/,
          );
          const failMatch = line.match(
            /[×✗]\s+(?:Visual Regression Tests\s*>\s*)?(.+?)\s+\((\d+)ms\)/,
          );

          if (passMatch || failMatch) {
            const testTitle = (passMatch || failMatch)?.[1]?.trim();
            if (testTitle && !completedTests.has(testTitle)) {
              completedTests.add(testTitle);

              // Find matching story by title
              // Test titles are in format: "Title - Name" or just "Name"
              const story = stories.find(
                s =>
                  testTitle === `${s.title || s.id} - ${s.name || s.id}` ||
                  testTitle === `${s.title} - ${s.name}` ||
                  testTitle === s.name ||
                  testTitle === s.id ||
                  testTitle.includes(s.id),
              );

              if (story) {
                onProgress({
                  passed: !!passMatch,
                  storyId: story.id,
                  storyName: story.name,
                });
              }
            }
          }
        }
      }
    });

    proc.stderr?.on('data', data => {
      stderr += data.toString();
    });

    proc.on('close', async code => {
      try {
        // Only show Playwright output if there are actual errors
        if (stderr && stderr.trim()) {
          console.error('\n⚠️  Playwright Error Output:');
          console.error(stderr);
        }

        // Only show stdout if there are actual test failures or errors
        // The JSON reporter outputs JSON to stdout, but we only want to show it on errors
        // In update mode, exit code 0 is expected (all tests pass)
        // In diff mode, non-zero exit code means tests failed
        if (stdout && stdout.trim()) {
          // Only show output if exit code is non-zero (tests failed)
          if (code !== 0) {
            // Try to parse JSON to check for actual errors
            try {
              const output = stdout.trim();
              const jsonOutput = JSON.parse(output) as PlaywrightJsonOutput;

              // Check if there are actual errors in the JSON output
              const hasErrors = jsonOutput.errors && jsonOutput.errors.length > 0;
              const hasFailedTests = jsonOutput.suites?.some((suite: PlaywrightSuite) =>
                suite.specs?.some((spec: PlaywrightSpec) =>
                  spec.tests?.some((test: PlaywrightTestResult) => test.status === 'failed'),
                ),
              );

              if (hasErrors || hasFailedTests) {
                console.error('\n⚠️  Playwright Output:');
                // Limit output to avoid overwhelming the console
                const truncated = output.length > 2000 ? output.substring(0, 2000) + '...' : output;
                console.error(truncated);
              }
            } catch {
              // If JSON parsing fails, it might be an error message, so show it
              console.error('\n⚠️  Playwright Output:');
              const output = stdout.trim();
              const truncated = output.length > 2000 ? output.substring(0, 2000) + '...' : output;
              console.error(truncated);
            }
          }
          // If code === 0, don't show output (tests passed successfully)
        }

        // If Playwright failed to run, log the error
        // In update mode, exit code 0 is expected (all tests should pass)
        // In diff mode, non-zero exit is expected if tests fail
        if (code !== 0) {
          // If there's no results file, something went wrong with test execution
          if (!fs.existsSync(resultsFile)) {
            const errorMsg = `Playwright test execution failed with exit code ${code}. Test file: ${testFile}`;
            console.error(`\n❌ ${errorMsg}`);
            if (stderr) {
              console.error('Error details:', stderr);
            }
            reject(new Error(errorMsg));
            return;
          }
        }

        // Parse results from Playwright's JSON output
        const results = await parseTestResults({
          baselineDir,
          projectRoot,
          resultsFile,
          stories,
          update,
        });

        // Clean up temporary files
        try {
          if (fs.existsSync(resultsFile)) {
            fs.unlinkSync(resultsFile);
          }
          if (fs.existsSync(configFile)) {
            fs.unlinkSync(configFile);
          }
          if (fs.existsSync(testFileInProject)) {
            fs.unlinkSync(testFileInProject);
          }
        } catch {
          // Ignore cleanup errors
        }

        // Close file watcher if it was opened
        if (fileWatcher) {
          fileWatcher.close();
        }

        resolve(results);
      } catch (error) {
        reject(error);
      }
    });

    proc.on('error', error => {
      if (fileWatcher) {
        fileWatcher.close();
      }
      reject(error);
    });
  });
}

/**
 * Parses Playwright test results from JSON output.
 */
async function parseTestResults({
  baselineDir,
  projectRoot,
  resultsFile,
  stories,
  update,
}: {
  baselineDir: string;
  projectRoot: string;
  resultsFile: string;
  stories: StoryData[];
  update: boolean;
}): Promise<DiffResult[]> {
  const results: DiffResult[] = [];
  const testResultsDir = path.join(projectRoot, 'test-results');

  if (update) {
    // In update mode, just check if snapshots were saved
    for (const story of stories) {
      const snapshotPath = path.join(baselineDir, `${story.id}.png`);
      const passed = fs.existsSync(snapshotPath);
      if (!passed) {
        // Log which snapshots are missing for debugging
        console.warn(`Snapshot not found for ${story.id}: ${snapshotPath}`);
      }
      results.push({
        passed,
        storyId: story.id,
        storyName: story.name,
        ...(passed ? {} : { error: `Snapshot was not saved to ${snapshotPath}` }),
      });
    }
    return results;
  }

  // In diff mode, parse Playwright's JSON results
  if (!fs.existsSync(resultsFile)) {
    // If no results file, assume all failed
    for (const story of stories) {
      results.push({
        error: 'Test results not found',
        passed: false,
        storyId: story.id,
        storyName: story.name,
      });
    }
    return results;
  }

  const resultsData = JSON.parse(fs.readFileSync(resultsFile, 'utf8')) as PlaywrightJsonOutput;
  const testResults = new Map<
    string,
    { passed: boolean; attachments?: Array<{ path: string; name: string }> }
  >();

  // Map test results by story ID
  for (const suite of resultsData.suites || []) {
    const firstSpec = suite.specs?.[0];
    if (!firstSpec?.tests) {
      continue;
    }

    for (const test of firstSpec.tests) {
      const testTitle = test.title || '';
      // Extract story ID from test title (format: "Title - Name" or just "Name")
      const storyMatch = stories.find(
        s =>
          testTitle.includes(s.id) ||
          testTitle === `${s.title || s.id} - ${s.name || s.id}` ||
          testTitle === s.name ||
          testTitle === s.id,
      );

      if (storyMatch) {
        testResults.set(storyMatch.id, {
          attachments: test.results?.[0]?.attachments || [],
          passed: test.status === 'passed',
        });
      }
    }
  }

  // Build results array
  for (const story of stories) {
    const testResult = testResults.get(story.id);
    const expectedPath = path.join(baselineDir, `${story.id}.png`);

    if (!testResult) {
      results.push({
        error: 'Test result not found',
        expectedPath,
        passed: false,
        storyId: story.id,
        storyName: story.name,
      });
      continue;
    }

    if (testResult.passed) {
      results.push({
        expectedPath,
        passed: true,
        storyId: story.id,
        storyName: story.name,
      });
    } else {
      // Find actual and diff images from attachments
      let actualPath: string | undefined;
      let diffPath: string | undefined;

      for (const attachment of testResult.attachments || []) {
        if (attachment.name === 'expected' || attachment.name.includes('actual')) {
          actualPath = attachment.path;
        }
        if (attachment.name === 'diff' || attachment.name.includes('diff')) {
          diffPath = attachment.path;
        }
      }

      // Fallback: look in test-results directory
      if (!actualPath) {
        const possibleActual = path.join(testResultsDir, `${story.id}-actual.png`);
        if (fs.existsSync(possibleActual)) {
          actualPath = possibleActual;
        }
      }
      if (!diffPath) {
        const possibleDiff = path.join(testResultsDir, `${story.id}-diff.png`);
        if (fs.existsSync(possibleDiff)) {
          diffPath = possibleDiff;
        }
      }

      results.push({
        actualPath,
        diffPath,
        expectedPath,
        passed: false,
        storyId: story.id,
        storyName: story.name,
      });
    }
  }

  return results;
}

export default runTestFile;
