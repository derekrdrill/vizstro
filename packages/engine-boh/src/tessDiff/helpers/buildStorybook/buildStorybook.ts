import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { colors, createStage } from '@vizstro/shared/dist/utils/stageRenderer.js';

type CommandResult = { code: number | null; output: string };

function runCaptured({
  command,
  projectRoot,
}: {
  command: string;
  projectRoot: string;
}): Promise<CommandResult> {
  const debug = Boolean(process.env.DEBUG_VIZSTRO);

  return new Promise(resolve => {
    const proc = spawn(command, {
      cwd: projectRoot,
      shell: true,
      stdio: debug ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    });

    let output = '';
    if (!debug) {
      proc.stdout?.on('data', (data: Buffer) => {
        output += data.toString();
      });
      proc.stderr?.on('data', (data: Buffer) => {
        output += data.toString();
      });
    }

    proc.on('error', () => resolve({ code: 1, output }));
    proc.on('close', code => resolve({ code, output }));
  });
}

function printCapturedLogs({ output }: { output: string }): void {
  const trimmed = output.trim();
  if (!trimmed) return;
  process.stdout.write(`\n${colors.dim('Storybook build logs:')}\n`);
  process.stdout.write(`${trimmed}\n\n`);
}

async function buildStorybook({ projectRoot }: { projectRoot: string }): Promise<void> {
  const staticDir = path.join(projectRoot, 'storybook-static');
  if (fs.existsSync(staticDir)) {
    fs.rmSync(staticDir, { force: true, recursive: true });
  }

  const stage = createStage({ label: 'Building Storybook' });

  // Try npm first, then yarn as a fallback for projects that use it.
  let result = await runCaptured({ command: 'npm run storybook:build', projectRoot });
  if (result.code !== 0) {
    const fallback = await runCaptured({ command: 'yarn storybook:build', projectRoot });
    if (fallback.code === 0) {
      result = fallback;
    } else {
      stage.fail('build failed');
      printCapturedLogs({ output: fallback.output || result.output });
      throw new Error(
        'Failed to build Storybook. Ensure a "storybook:build" script exists (see logs above).',
      );
    }
  }

  stage.succeed();
}

export default buildStorybook;
