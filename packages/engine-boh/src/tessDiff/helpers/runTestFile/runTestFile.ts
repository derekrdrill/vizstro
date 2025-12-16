import { spawn } from 'child_process';
import fs from 'fs';
import fsPromises from 'fs/promises';
import path from 'path';
import type { StoryData } from '@vizstro/shared/dist/types.js';
import type { DiffResult } from '../../types/index.js';
import { computeVisualPaths } from '../visualPaths';

/**
 * Callback type for real-time test progress updates.
 */
type ProgressCallback = (result: { passed: boolean; storyId: string; storyName?: string }) => void;

/**
 * Types for Playwright JSON reporter output.
 */
interface PlaywrightTestResult {
  status: 'passed' | 'failed' | 'skipped' | 'unexpected';
  title?: string;
  results?: Array<{
    attachments?: Array<{ name: string; path: string }>;
    error?: {
      message?: string;
      stack?: string;
    };
  }>;
  error?: {
    message?: string;
    stack?: string;
  };
}

interface PlaywrightSpec {
  title?: string;
  tests?: PlaywrightTestResult[];
}

interface PlaywrightSuite {
  title?: string;
  specs?: PlaywrightSpec[];
  suites?: PlaywrightSuite[]; // Nested suites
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

    // Verify source test file exists and is actually a file
    if (!fs.existsSync(testFile)) {
      throw new Error(`Test file not found: ${testFile}`);
    }
    const testFileStats = fs.statSync(testFile);
    if (!testFileStats.isFile()) {
      throw new Error(`Test file path is a directory, not a file: ${testFile}`);
    }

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

    // Canonical paths from centralized config
    const {
      baselineDir: absoluteBaselineDir,
      snapshotPathTemplate,
      snapshotsDir,
      testResultsDir,
    } = computeVisualPaths(projectRoot);
    // Vizstro dir
    const vizstroDir = path.join(projectRoot, 'vizstro');
    fs.mkdirSync(vizstroDir, { recursive: true });
    // Ensure testResultsDir exists
    fs.mkdirSync(testResultsDir, { recursive: true });

    // Playwright automatically appends /{testFileName}-snapshots/ to snapshotDir
    // So if snapshotDir = baselineDir, Playwright looks in baselineDir/vizstro.visual.test.js-snapshots/
    // During sync, we now save to baselineDir/vizstro.visual.test.js-snapshots/${story.id}.png
    // So snapshotDir should be baselineDir
    if (!update && !fs.existsSync(snapshotsDir)) {
      throw new Error(
        `Snapshots directory not found: ${snapshotsDir}\n` +
          `Run 'viz sync' first to create baselines.`,
      );
    }

    // Check that snapshots exist
    if (!update) {
      const snapshotFiles = fs.existsSync(snapshotsDir)
        ? fs.readdirSync(snapshotsDir).filter(f => f.endsWith('.png'))
        : [];
      if (snapshotFiles.length === 0) {
        throw new Error(
          `No snapshot files found in: ${snapshotsDir}\n` +
            `Run 'viz sync' first to create baselines.`,
        );
      }
    }

    // Ensure the directory exists (create if needed, especially in update mode)
    if (!fs.existsSync(absoluteBaselineDir)) {
      fs.mkdirSync(absoluteBaselineDir, { recursive: true });
    }

    if (process.env.DEBUG_VIZSTRO) {
      const snapshotCount = fs.existsSync(snapshotsDir)
        ? fs.readdirSync(snapshotsDir).filter(f => f.endsWith('.png')).length
        : 0;
      console.log(
        `[DEBUG] Snapshot configuration:\n` +
          `  baselineDir: ${absoluteBaselineDir}\n` +
          `  snapshotDir (Playwright): ${snapshotsDir}\n` +
          `  Expected snapshot path: ${path.join(snapshotsDir, 'pages-home--default-darwin.png')}\n` +
          `  Snapshot files found: ${snapshotCount}`,
      );
    }

    // Playwright's snapshotPathTemplate uses these variables:
    // - {snapshotDir}: the snapshot directory (should be the actual snapshots dir, not parent)
    // - {arg}: the snapshot name argument (story.id in our case)
    // - {platform}: platform suffix (darwin, linux, win32)
    // - {ext}: file extension (.png)
    // Match the reference project: set snapshotDir to the actual snapshots directory
    const configContent = `module.exports = {
  testDir: ${JSON.stringify(projectRoot)},
  testMatch: 'vizstro.visual.test.js',
  snapshotDir: ${JSON.stringify(snapshotsDir)},
  snapshotPathTemplate: '${snapshotPathTemplate}',
  outputDir: ${JSON.stringify(testResultsDir)},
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
    // JSON reporter outputs to a file in the outputDir (set in config)
    const resultsFile = path.join(testResultsDir, 'results.json');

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
        // Always show Playwright error output when tests fail - critical for debugging
        if (code !== 0) {
          if (stderr && stderr.trim()) {
            console.error('\n⚠️  Playwright Error Output:');
            console.error(stderr);
          }
          // Also check if stdout contains non-JSON error messages
          if (stdout && stdout.trim()) {
            const stdoutStr = stdout.toString();
            // If stdout doesn't start with JSON, it might be error output
            if (!stdoutStr.trim().startsWith('{')) {
              console.error('\n⚠️  Playwright Output (non-JSON):');
              const truncated =
                stdoutStr.length > 2000 ? stdoutStr.substring(0, 2000) + '...' : stdoutStr;
              console.error(truncated);
            }
          }
        }

        // JSON reporter outputs to stdout - extract and save to file
        // Simple approach: find first { and last } in stdout
        if (stdout && stdout.trim()) {
          const stdoutStr = stdout.toString();
          const jsonStart = stdoutStr.indexOf('{');
          const jsonEnd = stdoutStr.lastIndexOf('}');

          if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
            const jsonStr = stdoutStr.substring(jsonStart, jsonEnd + 1);
            try {
              JSON.parse(jsonStr); // Validate it's valid JSON
              fs.writeFileSync(resultsFile, jsonStr, 'utf8');
            } catch (error) {
              if (process.env.DEBUG_VIZSTRO) {
                console.error(
                  `[DEBUG] Failed to parse JSON: ${error instanceof Error ? error.message : String(error)}`,
                );
              }
            }
          }
        }

        // Show Playwright error output if test failed
        if (code !== 0 && stderr && stderr.trim()) {
          console.error('\n⚠️  Playwright Error Output:');
          const truncated = stderr.length > 2000 ? stderr.substring(0, 2000) + '...' : stderr;
          console.error(truncated);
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
    // In update mode, check if snapshots were saved to the correct location
    // Snapshots are saved to baselineDir/vizstro.visual.test.js-snapshots/${story.id}-${platform}.png
    const testFileName = 'vizstro.visual.test.js';
    const snapshotsDir = path.join(baselineDir, `${testFileName}-snapshots`);
    // Get platform name (darwin, linux, win32) - must match what's used in visual.test.ts
    const platform =
      process.platform === 'darwin' ? 'darwin' : process.platform === 'win32' ? 'win32' : 'linux';

    for (const story of stories) {
      const snapshotPath = path.join(snapshotsDir, `${story.id}-${platform}.png`);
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

  // Verify resultsFile is actually a file, not a directory
  if (!fs.existsSync(resultsFile)) {
    throw new Error(`Results file not found: ${resultsFile}`);
  }
  const stats = fs.statSync(resultsFile);
  if (!stats.isFile()) {
    throw new Error(`Results path is a directory, not a file: ${resultsFile}`);
  }

  const resultsData = JSON.parse(fs.readFileSync(resultsFile, 'utf8')) as PlaywrightJsonOutput;
  const testResults = new Map<
    string,
    { passed: boolean; attachments?: Array<{ path: string; name: string }>; error?: string }
  >();

  if (process.env.DEBUG_VIZSTRO) {
    console.log(`[DEBUG] Parsing JSON results from ${resultsFile}`);
    console.log(`[DEBUG] Found ${resultsData.suites?.length || 0} top-level suites`);
    console.log(
      `[DEBUG] Sample story IDs: ${stories
        .slice(0, 3)
        .map(s => `${s.id} (title: "${s.title}", name: "${s.name}")`)
        .join(', ')}`,
    );
  }

  // Map test results by story ID
  // Playwright JSON structure: suites -> suites (nested) -> specs -> tests
  function walkSuites(suites: PlaywrightSuite[]): void {
    for (const suite of suites) {
      if (process.env.DEBUG_VIZSTRO) {
        console.log(
          `[DEBUG] Walking suite: ${suite.title || 'unnamed'}, specs: ${suite.specs?.length || 0}, nested suites: ${suite.suites?.length || 0}`,
        );
      }

      // Handle nested suites
      if (suite.suites && suite.suites.length > 0) {
        walkSuites(suite.suites);
      }

      // Handle specs in this suite
      for (const spec of suite.specs || []) {
        const specTitle = spec.title || '';

        if (process.env.DEBUG_VIZSTRO) {
          console.log(`[DEBUG] Walking spec: ${specTitle}, tests: ${spec.tests?.length || 0}`);
        }

        // Each spec can have multiple tests, but we match by spec title
        // The spec title is the test name (e.g., "Pages/Home - Default")
        for (const test of spec.tests || []) {
          if (process.env.DEBUG_VIZSTRO) {
            console.log(
              `[DEBUG] Parsing test result: specTitle="${specTitle}", testTitle="${test.title || ''}", status=${test.status}`,
            );
          }

          // Match spec title to story - simple exact match
          // Test titles are always: `${story.title} - ${story.name}`
          const storyMatch = stories.find(s => specTitle === `${s.title} - ${s.name}`);

          if (storyMatch) {
            // Extract error message if test failed
            const error = test.error || test.results?.[0]?.error;
            const errorMessage =
              error?.message ||
              (test.status === 'unexpected' ? 'Test threw an unexpected error' : undefined);

            if (process.env.DEBUG_VIZSTRO && errorMessage) {
              console.log(`[DEBUG] Test error for "${specTitle}": ${errorMessage}`);
              if (error?.stack) {
                console.log(`[DEBUG] Error stack: ${error.stack.substring(0, 500)}...`);
              }
            }

            testResults.set(storyMatch.id, {
              attachments: test.results?.[0]?.attachments || [],
              error: errorMessage,
              passed: test.status === 'passed',
            });

            if (process.env.DEBUG_VIZSTRO) {
              console.log(
                `[DEBUG] ✓ Matched spec "${specTitle}" to story "${storyMatch.id}" (status: ${test.status})`,
              );
            }
          } else if (process.env.DEBUG_VIZSTRO) {
            console.log(`[DEBUG] ✗ Could not match spec title "${specTitle}" to any story`);
          }
        }
      }
    }
  }

  walkSuites(resultsData.suites || []);

  if (process.env.DEBUG_VIZSTRO) {
    console.log(`[DEBUG] Parsed ${testResults.size} test results from JSON`);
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
        error: testResult.error,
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
