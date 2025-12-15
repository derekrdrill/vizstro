import fs from 'fs';
import path from 'path';
import { getBistroMode } from '@vizstro/core/dist/chefVizConfig.js';
import generateReport from '@vizstro/engine-boh/dist/diffanyReport/index.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';

/**
 * Open the generated interactive diff report.
 * Diffany presents the findings in an elegant, interactive format.
 */
async function report(): Promise<void> {
  try {
    const bistroMode = getBistroMode({});

    console.log(
      bistroFormatter.start({
        bistroMode,
        character: 'diffany',
        message: 'Preparing findings for presentation...',
      }),
    );

    // Generate diffs.json
    await generateReport({ bistroMode });

    // Build and serve the Next.js report app
    const reportAppPath = path.join(__dirname, '../../../../engine-foh');
    const reportAppExists = fs.existsSync(reportAppPath);

    if (!reportAppExists) {
      console.error(
        bistroFormatter.error({
          bistroMode,
          character: 'diffany',
          message: 'Report app not found. Please build the report app first.',
        }),
      );
      process.exit(1);
    }

    console.log(
      bistroFormatter.end({
        bistroMode,
        character: 'diffany',
        message: 'Report generated successfully',
      }),
    );

    // For MVP, we'll just build and output instructions
    // In the future, we can serve it automatically
    console.log(
      bistroFormatter.middle({
        bistroMode,
        message: 'Build the report app with:',
      }),
    );
    console.log(
      bistroFormatter.middle({
        bistroMode,
        message: `  cd ${reportAppPath}`,
      }),
    );
    console.log(
      bistroFormatter.middle({
        bistroMode,
        message: '  pnpm build',
      }),
    );
    console.log(
      bistroFormatter.middle({
        bistroMode,
        message: '  pnpm start',
      }),
    );
  } catch (error) {
    const bistroMode = getBistroMode({});
    console.error(
      bistroFormatter.error({
        bistroMode,
        character: 'diffany',
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    process.exit(1);
  }
}

export default report;
