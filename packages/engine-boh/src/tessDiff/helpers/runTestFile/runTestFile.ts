import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import type { StoryData } from '@vizstro/shared/dist/types.js';
import type { DiffResult } from '../../types/index.js';

/**
 * Runs a Playwright test file and parses the results.
 * Returns diff results for each story test.
 */
async function runTestFile({
  baselineDir,
  port,
  projectRoot,
  stories,
  testFile,
  update,
  workers,
}: {
  baselineDir: string;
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

    // Copy test file to project root so Playwright can find it
    // This ensures the test file is in the same directory structure as the project
    const testFileInProject = path.join(projectRoot, 'vizstro.visual.test.js');
    fs.copyFileSync(testFile, testFileInProject);

    // Create minimal config file (needed for snapshotDir)
    const configFile = path.join(projectRoot, 'playwright.config.vizstro.ts');
    const configContent = `import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: ${JSON.stringify(projectRoot)},
  testMatch: 'vizstro.visual.test.js',
  snapshotDir: ${JSON.stringify(baselineDir)},
  workers: ${workers},
});
`;

    fs.writeFileSync(configFile, configContent);

    // Run Playwright test with JSON reporter
    const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    const resultsFile = path.join(projectRoot, 'playwright-results.json');

    const proc = spawn(
      npx,
      ['playwright', 'test', '--config', configFile, '--reporter=json', `--output=${resultsFile}`],
      {
        cwd: projectRoot, // Run from project root to resolve node_modules
        env: {
          ...process.env,
          NODE_PATH: path.join(projectRoot, 'node_modules'), // Help resolve @vizstro packages
          PLAYWRIGHT_SNAPSHOT_DIR: baselineDir,
          VIZSTRO_BASELINE_DIR: baselineDir,
          VIZSTRO_PROJECT_ROOT: projectRoot,
          VIZSTRO_STORY_INDEX_PATH: path.join(projectRoot, 'storybook-static', 'index.json'),
          VIZSTRO_STORYBOOK_PORT: String(port || 6006),
          VIZSTRO_UPDATE: update ? 'true' : 'false',
        },
        stdio: 'pipe',
      },
    );

    let stdout = '';
    let stderr = '';

    proc.stdout?.on('data', data => {
      stdout += data.toString();
    });

    proc.stderr?.on('data', data => {
      stderr += data.toString();
    });

    proc.on('close', async code => {
      try {
        // Always log errors for debugging (especially in update mode where we need to see what's wrong)
        if (stderr && stderr.trim()) {
          console.error('\n⚠️  Playwright Error Output:');
          console.error(stderr);
        }

        // In update mode, always show stdout to debug why snapshots aren't being saved
        if (update && stdout && stdout.trim()) {
          console.error('\n⚠️  Playwright Output (update mode):');
          console.error(stdout.substring(0, 2000)); // First 2000 chars
        } else if (stdout && stdout.trim()) {
          // In diff mode, only show if there are errors
          const output = stdout.trim();
          if (
            output.includes('Error') ||
            output.includes('error') ||
            output.includes('Failed') ||
            output.length < 1000
          ) {
            console.error('\n⚠️  Playwright Output:');
            console.error(output);
          }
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

        resolve(results);
      } catch (error) {
        reject(error);
      }
    });

    proc.on('error', error => {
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

  const resultsData = JSON.parse(fs.readFileSync(resultsFile, 'utf8'));
  const testResults = new Map<
    string,
    { passed: boolean; attachments?: Array<{ path: string; name: string }> }
  >();

  // Map test results by story ID
  for (const suite of resultsData.suites || []) {
    for (const test of suite.specs?.[0]?.tests || []) {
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
