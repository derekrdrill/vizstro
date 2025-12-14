import tessDiff from '@vizstro/engine-boh/src/tessDiff';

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

    // TODO: Add bistro mode formatter when implemented
    if (options.bistroMode) {
      console.log('👨‍🍳 Chef Viz: Sous Tess is running visual tests...');
    } else {
      console.log('Running visual regression tests...');
    }

    const results = await tessDiff({
      port,
      update,
    });

    const passedCount = results.filter(result => result.passed).length;
    const failedCount = results.length - passedCount;

    if (options.bistroMode) {
      console.log(
        `👨‍🍳 Chef Viz: Tests complete! ${passedCount} passed, ${failedCount} failed out of ${results.length} total`,
      );
    } else {
      console.log(
        `Tests complete: ${passedCount} passed, ${failedCount} failed out of ${results.length} total`,
      );
    }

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
    console.error('Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

export default diff;
