import { spawn, type ChildProcess } from 'child_process';

function startStorybookServer({
  port,
  projectRoot,
}: {
  port: number;
  projectRoot: string;
}): ChildProcess {
  const serverProc = spawn('npx', ['http-server', 'storybook-static', '-p', port.toString()], {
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
