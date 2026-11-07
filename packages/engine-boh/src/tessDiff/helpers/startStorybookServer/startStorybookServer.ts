import { spawn, type ChildProcess } from 'child_process';

// npx is an `npx.cmd` shim on Windows; use the right name for shell-less spawn.
const NPX_BIN = process.platform === 'win32' ? 'npx.cmd' : 'npx';

function startStorybookServer({
  port,
  projectRoot,
}: {
  port: number;
  projectRoot: string;
}): ChildProcess {
  const serverProc = spawn(NPX_BIN, ['http-server', 'storybook-static', '-p', port.toString()], {
    cwd: projectRoot,
    detached: false,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  if (process.env.DEBUG_VIZSTRO) {
    serverProc.stdout?.on('data', data => {
      process.stdout.write(`[DEBUG SB STDOUT] ${data.toString()}`);
    });
    serverProc.stderr?.on('data', data => {
      process.stderr.write(`[DEBUG SB STDERR] ${data.toString()}`);
    });
  }

  return serverProc;
}

export default startStorybookServer;
