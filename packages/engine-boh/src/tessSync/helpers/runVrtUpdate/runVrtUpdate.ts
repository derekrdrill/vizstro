import path from 'path';
import { readConfig } from '@vizstro/core/dist/chefVizConfig.js';
import tessDiff from '../../../tessDiff/index.js';

/**
 * Runs VRT update against the temp Storybook.
 * Uses Vizstro's tessDiff implementation with update flag.
 */
async function runVrtUpdate({
  bistroMode,
  originalProjectRoot,
  port,
  tmpDir,
}: {
  bistroMode: boolean;
  originalProjectRoot: string;
  port: number;
  tmpDir: string;
}): Promise<void> {
  // Read config from original project root
  const config = readConfig({ projectRoot: originalProjectRoot });

  // Calculate baseline directory in temp tree (mirrors the original structure)
  const baselineDirInTemp = path.join(tmpDir, config.baselineDir);

  // Use tessDiff with update flag to capture baselines
  // Pass the temp baselineDir explicitly so it saves to the temp location
  await tessDiff({
    baselineDir: baselineDirInTemp,
    bistroMode,
    port,
    projectRoot: tmpDir, // Use tmpDir for Storybook index, but baselineDir is explicit
    update: true, // Update mode: save snapshots instead of comparing
  });
}

export default runVrtUpdate;
