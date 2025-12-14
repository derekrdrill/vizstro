import { getBistroMode } from '@vizstro/core/src/chefVizConfig';
import tessSync from '@vizstro/engine-boh/src/tessSync';
import bistroFormatter from '@vizstro/shared/src/utils/bistroFormatter';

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
  try {
    const baselineRef = options.baselineRef || 'main';
    const storybookPort = options.port ? Number(options.port) : 6006;
    const skipStatusCheck = options.skipStatusCheck || false;
    const bistroMode = getBistroMode({ cliOverride: options.bistroMode });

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
    const bistroMode = getBistroMode({ cliOverride: options.bistroMode });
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
