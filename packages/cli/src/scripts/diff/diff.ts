import { getBistroMode, getReportConfig } from '@vizstro/core/dist/chefVizConfig.js';
import writeDiffReport from '@vizstro/engine-boh/dist/tessDiff/helpers/writeDiffReport/writeDiffReport.js';
import tessDiff from '@vizstro/engine-boh/dist/tessDiff/index.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';
import { printHeader } from '@vizstro/shared/dist/utils/stageRenderer.js';
import copyReportApp from '../report/copyReportApp.js';
import printSummary from './_helpers/printSummary/printSummary.js';

async function diff(): Promise<void> {
  try {
    const projectRoot = process.cwd();
    const bistroMode = getBistroMode({ projectRoot });

    printHeader({ subtitle: 'visual diff', title: 'Vizstro' });
    console.log(
      bistroFormatter.start({
        bistroMode,
        character: 'tess',
        message: 'Checking your components for visual changes...',
      }),
    );
    process.stdout.write('\n');

    const results = await tessDiff({ projectRoot });
    const reportConfig = getReportConfig({ projectRoot });
    const { entries, meta } = writeDiffReport({ projectRoot, reportConfig, results });
    copyReportApp({ projectRoot });

    printSummary({ entries, meta });

    // Both changes and errors are blocking signals for CI (gate), even though
    // they're framed differently to the reader.
    const changeCount = meta.added + meta.changed + meta.removed;
    if (changeCount > 0 || meta.errored > 0) {
      process.exit(1);
    }
  } catch (error) {
    const bistroMode = getBistroMode({});
    process.stdout.write('\n');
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
