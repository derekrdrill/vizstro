import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';

async function buildStorybook({
  bistroMode,
  projectRoot,
}: {
  bistroMode: boolean;
  projectRoot: string;
}): Promise<void> {
  const staticDir = path.join(projectRoot, 'storybook-static');
  if (fs.existsSync(staticDir)) {
    fs.rmSync(staticDir, { force: true, recursive: true });
  }

  console.log(
    bistroFormatter.middle({
      bistroMode,
      emoji: '🔨',
      message: 'Building Storybook...',
    }),
  );

  try {
    execSync('npm run storybook:build', { cwd: projectRoot, stdio: 'inherit' });
  } catch {
    try {
      execSync('yarn storybook:build', { cwd: projectRoot, stdio: 'inherit' });
    } catch {
      throw new Error('Failed to build Storybook. Make sure a storybook:build script exists.');
    }
  }
}

export default buildStorybook;
