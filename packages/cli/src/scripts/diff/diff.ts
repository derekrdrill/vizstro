import { getBistroMode } from '@vizstro/core/dist/chefVizConfig.js';
import tessDiff from '@vizstro/engine-boh/dist/tessDiff/index.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';

async function diff(): Promise<void> {
  try {
    const bistroMode = getBistroMode({});

    console.log(
      bistroFormatter.start({
        bistroMode,
        character: 'tess',
        message: 'Running visual regression tests...',
      }),
    );

    const results = await tessDiff({});

    const passedCount = results.filter(r => r.passed).length;
    const failedCount = results.length - passedCount;

    if (passedCount === results.length && results.length > 0) {
      console.log('✅ No visual diffs detected for any story.');
    }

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
        .filter(r => !r.passed)
        .forEach(r => {
          console.log(`  - ${r.storyName || r.storyId}`);
          if (r.error) {
            console.log(`    Error: ${r.error}`);
          }
        });
      process.exit(1);
    }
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

export default diff;
