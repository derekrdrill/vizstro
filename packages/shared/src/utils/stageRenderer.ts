/**
 * Dependency-free, TTY-aware output helpers that give Vizstro its own staged
 * CLI experience (spinners, live component lists, branded summaries) instead of
 * leaking raw Storybook/Playwright output.
 *
 * In non-TTY environments (CI, piped output) animations are disabled and each
 * update is emitted as a single plain line so logs stay readable.
 */

const SPINNER_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
const SPINNER_INTERVAL_MS = 80;

const SYMBOLS = {
  arrow: '▸',
  bullet: '•',
  failure: '✗',
  pending: '◦',
  success: '✓',
} as const;

const isInteractive = (): boolean => Boolean(process.stdout.isTTY) && !process.env.CI;
const useColor = (): boolean => Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;

function paint({ code, text }: { code: string; text: string }): string {
  if (!useColor()) return text;
  return `\u001b[${code}m${text}\u001b[0m`;
}

const colors = {
  bold: (text: string) => paint({ code: '1', text }),
  cyan: (text: string) => paint({ code: '36', text }),
  dim: (text: string) => paint({ code: '2', text }),
  green: (text: string) => paint({ code: '32', text }),
  red: (text: string) => paint({ code: '31', text }),
  yellow: (text: string) => paint({ code: '33', text }),
};

function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function clearLine(): void {
  process.stdout.write('\r\u001b[2K');
}

type Stage = {
  fail: (detail?: string) => void;
  note: (text: string) => void;
  succeed: (detail?: string) => void;
};

/**
 * A single long-running step with a spinner + elapsed time. The elapsed timer
 * doubles as a heartbeat so slow steps (e.g. Storybook build) never look stuck.
 */
function createStage({ label }: { label: string }): Stage {
  const start = Date.now();
  const interactive = isInteractive();
  let frameIndex = 0;
  let subLabel = '';
  let timer: ReturnType<typeof setInterval> | undefined;

  const composeLabel = (): string => (subLabel ? `${label} ${colors.dim(`· ${subLabel}`)}` : label);

  const render = (): void => {
    frameIndex = (frameIndex + 1) % SPINNER_FRAMES.length;
    const elapsed = formatDuration(Date.now() - start);
    clearLine();
    process.stdout.write(
      `${colors.cyan(SPINNER_FRAMES[frameIndex])} ${composeLabel()} ${colors.dim(elapsed)}`,
    );
  };

  if (interactive) {
    render();
    timer = setInterval(render, SPINNER_INTERVAL_MS);
  } else {
    process.stdout.write(`${colors.dim(SYMBOLS.arrow)} ${label}\n`);
  }

  const finish = ({
    detail,
    icon,
    paintIcon,
  }: {
    detail?: string;
    icon: string;
    paintIcon: (t: string) => string;
  }): void => {
    if (timer) clearInterval(timer);
    const duration = formatDuration(Date.now() - start);
    const detailText = detail ? ` ${colors.dim(`— ${detail}`)}` : '';
    const line = `${paintIcon(icon)} ${label}${detailText} ${colors.dim(duration)}`;
    if (interactive) clearLine();
    process.stdout.write(`${line}\n`);
  };

  return {
    fail: (detail?: string) => finish({ detail, icon: SYMBOLS.failure, paintIcon: colors.red }),
    note: (text: string) => {
      subLabel = text;
      if (!interactive) return;
    },
    succeed: (detail?: string) =>
      finish({ detail, icon: SYMBOLS.success, paintIcon: colors.green }),
  };
}

// Each finished item is one of three outcomes: it matched (passed), it has a
// visual CHANGE to review (amber •), or it ERRORED before we could compare
// (red ✗). Keeping these distinct lets the live list mirror the final summary.
type ProgressOutcome = 'passed' | 'changed' | 'errored';

type ProgressList = {
  done: () => void;
  item: (args: { durationMs?: number; label: string; outcome: ProgressOutcome }) => void;
};

// Per-run wording for the non-passing outcomes. During a diff a non-match is a
// CHANGE to review; during baseline capture a non-pass is a genuine failure.
type ProgressFraming = { changeLabel?: string; errorLabel?: string };

/**
 * A live, streaming list of items (e.g. components) that prints each result as
 * it completes while keeping a running counter pinned at the bottom.
 */
function createProgressList({
  framing,
  title,
  total,
}: {
  framing?: ProgressFraming;
  title: string;
  total: number;
}): ProgressList {
  const interactive = isInteractive();
  const changeLabel = framing?.changeLabel ?? 'changed';
  const errorLabel = framing?.errorLabel ?? 'failed';
  let completed = 0;
  let changedCount = 0;
  let erroredCount = 0;
  let frameIndex = 0;
  let timer: ReturnType<typeof setInterval> | undefined;

  const renderStatus = (): void => {
    if (!interactive) return;
    frameIndex = (frameIndex + 1) % SPINNER_FRAMES.length;
    clearLine();
    const counter = colors.dim(`(${completed}/${total})`);
    const tallies: string[] = [];
    if (changedCount > 0) tallies.push(colors.yellow(`${changedCount} ${changeLabel}`));
    if (erroredCount > 0) tallies.push(colors.red(`${erroredCount} ${errorLabel}`));
    const summary = tallies.length > 0 ? ` ${tallies.join(' ')}` : '';
    process.stdout.write(
      `${colors.cyan(SPINNER_FRAMES[frameIndex])} ${title} ${counter}${summary}`,
    );
  };

  if (interactive) {
    renderStatus();
    timer = setInterval(renderStatus, SPINNER_INTERVAL_MS);
  } else {
    process.stdout.write(`${colors.dim(SYMBOLS.arrow)} ${title} ${colors.dim(`(${total})`)}\n`);
  }

  const paintItem = (
    outcome: ProgressOutcome,
  ): { icon: string; paint: (text: string) => string } => {
    if (outcome === 'passed') return { icon: SYMBOLS.success, paint: colors.green };
    if (outcome === 'changed') return { icon: SYMBOLS.bullet, paint: colors.yellow };
    return { icon: SYMBOLS.failure, paint: colors.red };
  };

  return {
    done: () => {
      if (timer) clearInterval(timer);
      if (interactive) clearLine();
    },
    item: ({ durationMs, label, outcome }) => {
      completed += 1;
      if (outcome === 'changed') changedCount += 1;
      if (outcome === 'errored') erroredCount += 1;
      const { icon, paint } = paintItem(outcome);
      const duration = durationMs != null ? ` ${colors.dim(formatDuration(durationMs))}` : '';
      const line = `  ${paint(icon)} ${label}${duration}`;
      if (interactive) clearLine();
      process.stdout.write(`${line}\n`);
      renderStatus();
    },
  };
}

function printHeader({ subtitle, title }: { subtitle?: string; title: string }): void {
  const sub = subtitle ? ` ${colors.dim(`· ${subtitle}`)}` : '';
  process.stdout.write(`\n${colors.bold(colors.cyan(`◆ ${title}`))}${sub}\n\n`);
}

export {
  colors,
  createProgressList,
  createStage,
  formatDuration,
  isInteractive,
  printHeader,
  SYMBOLS,
};
