import { getBistroMode } from '@vizstro/core/dist/chefVizConfig.js';
import tessSync from '@vizstro/engine-boh/dist/tessSync/index.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';

async function sync({
  branch,
}: {
  branch?: string;
} = {}): Promise<void> {
  try {
    const bistroMode = getBistroMode({});

    console.log(
      bistroFormatter.start({
        bistroMode,
        character: 'tess',
        message: 'Bringing in fresh ingredients from storage...',
      }),
    );

    await tessSync({ baselineRef: branch });

    console.log(
      bistroFormatter.end({
        bistroMode,
        character: 'tess',
        message: 'Baselines synced successfully',
      }),
    );
  } catch (error) {
    const bistroMode = getBistroMode({});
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
