import { getBistroMode } from '@vizstro/core/src/chefVizConfig';
import chefVizInit from '@vizstro/core/src/chefVizInit';
import bistroFormatter from '@vizstro/shared/src/utils/bistroFormatter';

/**
 * Initialize Vizstro in the project.
 * Chef Viz opens the kitchen and lays out all ingredients.
 */
async function init(): Promise<void> {
  try {
    const bistroMode = getBistroMode({});

    console.log(
      bistroFormatter.start({
        bistroMode,
        character: 'chef',
        message: 'Opening the kitchen and laying out all ingredients...',
      }),
    );

    await chefVizInit({});

    console.log(
      bistroFormatter.end({
        bistroMode,
        character: 'chef',
        message: 'Vizstro initialized successfully',
      }),
    );
    console.log(
      bistroFormatter.middle({
        bistroMode,
        message: 'Config file created at vizstro.config.json',
      }),
    );
    console.log(
      bistroFormatter.middle({
        bistroMode,
        message: 'Default baselines folder created',
      }),
    );
  } catch (error) {
    const bistroMode = getBistroMode({});
    console.error(
      bistroFormatter.error({
        bistroMode,
        character: 'chef',
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    process.exit(1);
  }
}

export default init;
