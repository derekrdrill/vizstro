import fs from 'fs';
import path from 'path';
import generateReport from '@vizstro/engine-boh/src/diffanyReport';

/**
 * Open the generated interactive diff report.
 * Diffany presents the findings in an elegant, interactive format.
 */
async function report(): Promise<void> {
  try {
    // Generate diffs.json
    await generateReport({});

    // Build and serve the Next.js report app
    const reportAppPath = path.join(__dirname, '../../../../engine-foh');
    const reportAppExists = fs.existsSync(reportAppPath);

    if (!reportAppExists) {
      console.error('Report app not found. Please build the report app first.');
      process.exit(1);
    }

    // For MVP, we'll just build and output instructions
    // In the future, we can serve it automatically
    console.log('Report generated! Build the report app with:');
    console.log(`  cd ${reportAppPath}`);
    console.log('  pnpm build');
    console.log('  pnpm start');
  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

export default report;
