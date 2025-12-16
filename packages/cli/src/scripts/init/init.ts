import { getBistroMode } from '@vizstro/core/dist/chefVizConfig.js';
import chefVizInit from '@vizstro/core/dist/chefVizInit.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';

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
