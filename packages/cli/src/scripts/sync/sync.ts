import tessSync from '@vizstro/engine-boh/src/tessSync';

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

    // TODO: Add bistro mode formatter when implemented
    if (options.bistroMode) {
      console.log('👨‍🍳 Chef Viz: Sous Tess is bringing in fresh ingredients...');
    }

    await tessSync({
      baselineRef,
      skipStatusCheck,
      storybookPort,
    });

    if (options.bistroMode) {
      console.log('👨‍🍳 Chef Viz: Baselines synced successfully!');
    } else {
      console.log('✔ Baselines synced successfully');
    }
  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

export default sync;
