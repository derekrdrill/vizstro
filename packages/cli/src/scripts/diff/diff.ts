import { getBistroMode } from '@vizstro/core/dist/chefVizConfig.js';
import tessDiff from '@vizstro/engine-boh/dist/tessDiff/index.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';

type DiffOptions = {
  port?: string;
  update?: boolean;
  bistroMode?: boolean;
};

/**
 * Run visual regression diff.
 * Sous Tess & Diffany work together to compare and present differences.
 */
async function diff(options: DiffOptions): Promise<void> {
  try {
    const port = options.port ? Number(options.port) : undefined;
    const update = options.update || false;
    const bistroMode = getBistroMode({ cliOverride: options.bistroMode });

    console.log(
      bistroFormatter.start({
        bistroMode,
        character: 'tess',
        message: update ? 'Updating snapshots...' : 'Running visual regression tests...',
      }),
    );

    const results = await tessDiff({
      bistroMode,
      port,
      update,
    });

    const passedCount = results.filter(result => result.passed).length;
    const failedCount = results.length - passedCount;

    console.log(
      bistroFormatter.end({
        bistroMode,
        character: 'tess',
        message: `${passedCount} passed, ${failedCount} failed out of ${results.length} total`,
      }),
    );

    if (failedCount > 0) {
      console.log('\nFailed tests:');
      results
        .filter(result => !result.passed)
        .forEach(result => {
          console.log(`  - ${result.storyName || result.storyId}`);
          if (result.error) {
            console.log(`    Error: ${result.error}`);
          }
        });
      process.exit(1);
    }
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

export default diff;
