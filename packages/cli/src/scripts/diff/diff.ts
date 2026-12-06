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
 * Summary vocabulary / glyphs (no emoji):
 * - ADDED   (blue   +): new story, no baseline yet
 * - CHANGED (amber  •): pixel mismatch to review
 * - REMOVED (orange -): baseline with no matching story
 * - ERRORED (red    ✗): infra failure — must be fixed
 * - passed  (green  ✓): matched the baseline
 * Colors match the Diffany report tokens.
 */
function entryKindLabel({ entry }: { entry: DiffEntry }): string {
  if (entry.isError) return 'errored';
  if (entry.type === 'new') return 'added';
  if (entry.type === 'removed') return 'removed';
  return 'changed';
}

function entrySymbol({ entry }: { entry: DiffEntry }): string {
  if (entry.isError) return colors.red(SYMBOLS.failure);
  if (entry.type === 'new') return colors.blue(SYMBOLS.added);
  if (entry.type === 'removed') return colors.orange(SYMBOLS.removed);
  return colors.yellow(SYMBOLS.bullet);
}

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

  const lines: string[] = [];
  if (meta.added > 0) {
    lines.push(
      `${colors.blue(SYMBOLS.added)} ${colors.bold(`${pluralize({ count: meta.added, word: 'component' })} added`)}`,
    );
  }
  if (meta.changed > 0) {
    lines.push(
      `${colors.yellow(SYMBOLS.bullet)} ${colors.bold(`${pluralize({ count: meta.changed, word: 'component' })} changed`)}`,
    );
  }
  if (meta.removed > 0) {
    lines.push(
      `${colors.orange(SYMBOLS.removed)} ${colors.bold(`${pluralize({ count: meta.removed, word: 'component' })} removed`)}`,
    );
  }
  if (errorCount > 0) {
    lines.push(
      `${colors.red(SYMBOLS.failure)} ${colors.bold(`${pluralize({ count: errorCount, word: 'component' })} errored`)}`,
    );
  }
  const unchanged = colors.dim(`(${meta.passed}/${meta.total} unchanged)`);
  if (lines.length > 0) {
    lines[lines.length - 1] = `${lines[lines.length - 1]} ${unchanged}`;
  }
  for (const line of lines) {
    process.stdout.write(`${line}\n`);
  }

  process.stdout.write('\n');
  for (const entry of entries) {
    const symbol = entrySymbol({ entry });
    const kind = entryKindLabel({ entry });
    const detail = entry.error
      ? ` ${colors.dim(`— ${entry.error}`)}`
      : ` ${colors.dim(`— ${kind}`)}`;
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
