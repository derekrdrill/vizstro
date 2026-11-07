import { getBistroMode, getReportConfig } from '@vizstro/core/dist/chefVizConfig.js';
import writeDiffReport from '@vizstro/engine-boh/dist/tessDiff/helpers/writeDiffReport/writeDiffReport.js';
import tessDiff from '@vizstro/engine-boh/dist/tessDiff/index.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';
import { colors, printHeader, SYMBOLS } from '@vizstro/shared/dist/utils/stageRenderer.js';
import type {
  DiffEntry,
  ReportMeta,
} from '@vizstro/engine-boh/dist/tessDiff/helpers/writeDiffReport/writeDiffReport.js';
import copyReportApp from '../report/copyReportApp.js';

function pluralize({ count, word }: { count: number; word: string }): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

/**
 * Summary vocabulary is deliberate:
 * - CHANGED (amber ●): a visual difference to review — not an error.
 * - ERRORED (red ✗): the run couldn't compare — must be fixed.
 * - passed (green ✓): matched the baseline.
 */
function printSummary({ entries, meta }: { entries: DiffEntry[]; meta: ReportMeta }): void {
  const changeCount = meta.added + meta.changed + meta.removed;
  const errorCount = meta.errored;

  process.stdout.write('\n');

  if (meta.total === 0) {
    process.stdout.write(`${colors.yellow(SYMBOLS.bullet)} No stories were found to compare.\n`);
    return;
  }

  if (changeCount === 0 && errorCount === 0) {
    process.stdout.write(
      `${colors.green(SYMBOLS.success)} ${colors.bold('All components match')} ${colors.dim(`(${meta.passed}/${meta.total})`)}\n`,
    );
    return;
  }

  if (changeCount > 0) {
    process.stdout.write(
      `${colors.yellow(SYMBOLS.bullet)} ${colors.bold(`${pluralize({ count: changeCount, word: 'component' })} changed`)} ${colors.dim(`(${meta.passed}/${meta.total} unchanged)`)}\n`,
    );
  }
  if (errorCount > 0) {
    process.stdout.write(
      `${colors.red(SYMBOLS.failure)} ${colors.bold(`${pluralize({ count: errorCount, word: 'component' })} errored`)}\n`,
    );
  }

  process.stdout.write('\n');
  for (const entry of entries) {
    const symbol = entry.isError ? colors.red(SYMBOLS.failure) : colors.yellow(SYMBOLS.bullet);
    const detail = entry.error ? ` ${colors.dim(`— ${entry.error}`)}` : '';
    process.stdout.write(`  ${symbol} ${entry.label}${detail}\n`);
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
