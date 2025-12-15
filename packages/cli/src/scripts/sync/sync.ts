import { getBistroMode } from '@vizstro/core/dist/chefVizConfig.js';
import tessSync from '@vizstro/engine-boh/dist/tessSync/index.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';

type SyncOptions = {
  baselineRef?: string;
  port?: string;
  skipStatusCheck?: boolean;
  bistroMode?: boolean;
};

/**
 * Sync baselines from main branch.
 * Sous Tess brings in fresh ingredients from storage.
 */
async function sync(options: SyncOptions): Promise<void> {
  // Store original project root before tessSync changes directories
  const projectRoot = process.cwd();
  let bistroMode: boolean;

  try {
    const baselineRef = options.baselineRef || 'main';
    const storybookPort = options.port ? Number(options.port) : 6006;
    const skipStatusCheck = options.skipStatusCheck || false;
    bistroMode = getBistroMode({ cliOverride: options.bistroMode, projectRoot });

    console.log(
      bistroFormatter.start({
        bistroMode,
        character: 'tess',
        message: 'Bringing in fresh ingredients from storage...',
      }),
    );

    await tessSync({
      baselineRef,
      bistroMode,
      skipStatusCheck,
      storybookPort,
    });

    console.log(
      bistroFormatter.end({
        bistroMode,
        character: 'tess',
        message: 'Baselines synced successfully',
      }),
    );
  } catch (error) {
    // Use stored projectRoot in case process.cwd() is invalid
    bistroMode = getBistroMode({ cliOverride: options.bistroMode, projectRoot });
    console.error(
      bistroFormatter.error({
        bistroMode,
        character: 'tess',
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    process.exit(1);
  }
}

export default sync;
