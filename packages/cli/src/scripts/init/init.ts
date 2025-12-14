import chefVizInit from '@vizstro/core/src/chefVizInit';

/**
 * Initialize Vizstro in the project.
 * Chef Viz opens the kitchen and lays out all ingredients.
 */
async function init(): Promise<void> {
  try {
    await chefVizInit({});
    console.log('✔ Vizstro initialized successfully');
    console.log('Config file created at vizstro.config.json');
    console.log('Default baselines folder created.');
  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

export default init;
