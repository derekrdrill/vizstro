import { getBistroMode } from '@vizstro/core/dist/chefVizConfig.js';
import writeDiffReport from '@vizstro/engine-boh/dist/tessDiff/helpers/writeDiffReport/writeDiffReport.js';
import tessDiff from '@vizstro/engine-boh/dist/tessDiff/index.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';
import { colors, printHeader, SYMBOLS } from '@vizstro/shared/dist/utils/stageRenderer.js';
import type { DiffResult } from '@vizstro/shared/dist/types.js';
import copyReportApp from '../report/copyReportApp.js';

function storyLabel({ result }: { result: DiffResult }): string {
  if (result.storyTitle && result.storyName) return `${result.storyTitle} › ${result.storyName}`;
  return result.storyTitle || result.storyName || result.storyId;
}

function printSummary({ results }: { results: DiffResult[] }): void {
  const passed = results.filter(result => result.passed).length;
  const failed = results.length - passed;

  process.stdout.write('\n');

  if (results.length === 0) {
    process.stdout.write(`${colors.yellow(SYMBOLS.bullet)} No stories were found to compare.\n`);
    return;
  }

  if (failed === 0) {
    process.stdout.write(
      `${colors.green(SYMBOLS.success)} ${colors.bold('All components match')} ${colors.dim(`(${passed}/${results.length})`)}\n`,
    );
    return;
  }

  process.stdout.write(
    `${colors.red(SYMBOLS.failure)} ${colors.bold(`${failed} component${failed === 1 ? '' : 's'} changed`)} ${colors.dim(`(${passed}/${results.length} unchanged)`)}\n\n`,
  );

  for (const result of results.filter(r => !r.passed)) {
    const detail = result.error ? ` ${colors.dim(`— ${result.error}`)}` : '';
    process.stdout.write(`  ${colors.red(SYMBOLS.failure)} ${storyLabel({ result })}${detail}\n`);
  }

  process.stdout.write(`\n${colors.dim('View the full report:')} ${colors.cyan('viz report')}\n`);
}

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
    writeDiffReport({ projectRoot, results });
    copyReportApp({ projectRoot });

    printSummary({ results });

    const failedCount = results.filter(result => !result.passed).length;
    if (failedCount > 0) {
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
