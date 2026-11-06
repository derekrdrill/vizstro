import { getBistroMode } from '@vizstro/core/dist/chefVizConfig.js';
import writeDiffReport from '@vizstro/engine-boh/dist/tessDiff/helpers/writeDiffReport/writeDiffReport.js';
import tessDiff from '@vizstro/engine-boh/dist/tessDiff/index.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';
import copyReportApp from '../report/copyReportApp.js';

async function diff(): Promise<void> {
  try {
    const projectRoot = process.cwd();
    const bistroMode = getBistroMode({ projectRoot });

    console.log(
      bistroFormatter.start({
        bistroMode,
        character: 'tess',
        message: 'Running visual regression tests...',
      }),
    );

    const results = await tessDiff({ projectRoot });
    writeDiffReport({ projectRoot, results });
    copyReportApp({ projectRoot });

    const passedCount = results.filter(r => r.passed).length;
    const failedCount = results.length - passedCount;

    console.log(
      bistroFormatter.end({
        bistroMode,
        character: 'tess',
        message: `${passedCount} passed, ${failedCount} failed out of ${results.length} total`,
      }),
    );

    if (failedCount === 0 && results.length > 0) {
      console.log('✅ No visual diffs detected.');
      return;
    }

    if (failedCount > 0) {
      console.log('\nFailed stories:');
      results
        .filter(r => !r.passed)
        .forEach(r => {
          const label =
            r.storyTitle && r.storyName
              ? `${r.storyTitle} › ${r.storyName}`
              : r.storyTitle || r.storyName || r.storyId;
          const detail = r.error ? ` — ${r.error}` : '';
          console.log(`  • ${label}${detail}`);
        });
      console.log('\nView report: viz report');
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
