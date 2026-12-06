type ReporterTestOutcome = 'added' | 'changed' | 'errored' | 'passed';

type ReporterTestResult = {
  attachments?: { name?: string; path?: string }[];
  errors?: { message?: string; value?: string }[];
  status?: string;
};

/**
 * Classifies a finished Playwright test so the CLI can distinguish:
 *   added   — new story, no baseline yet
 *   changed — pixel mismatch vs baseline
 *   errored — infra failure: timeout, crash, element missing
 * A screenshot comparison ALWAYS emits expected/actual/diff image attachments;
 * their presence is the definitive signal of a pixel change. An infra error
 * never gets that far. We avoid matching on Playwright's mismatch wording
 * because it changes between versions. During baseline capture there is no
 * comparison, so any non-pass is an error.
 *
 * Serialized into the generated CommonJS reporter via `toString()`, so it must
 * stay self-contained: no imports, closures, or references to module scope.
 */
function classifyOutcome({
  isUpdate,
  result,
}: {
  isUpdate: boolean;
  result: ReporterTestResult;
}): ReporterTestOutcome {
  if (result.status === 'passed') return 'passed';
  if (isUpdate) return 'errored';

  const detail = (result.errors || [])
    .map(error => (error && (error.message || error.value)) || '')
    .join('\n');

  // New story / missing baseline — a CHANGE (added), never an infra error.
  if (/VIZSTRO_NEW_STORY|snapshot doesn't exist/i.test(detail)) {
    return 'added';
  }

  const attachments = result.attachments || [];
  const hasComparisonImage = attachments.some(attachment => {
    const attachmentPath = (attachment && attachment.path) || '';
    const attachmentName = (attachment && attachment.name) || '';
    return (
      /(expected|actual|diff)\.png$/i.test(attachmentPath) ||
      /(expected|actual|diff)/i.test(attachmentName)
    );
  });
  if (hasComparisonImage) return 'changed';

  // Fallback: recognize the screenshot assertion by its (version-dependent) text.
  const looksLikeMismatch =
    /tohavescreenshot|screenshot comparison failed|pixels .*are different/i.test(detail);
  return looksLikeMismatch ? 'changed' : 'errored';
}

export type { ReporterTestOutcome, ReporterTestResult };

export default classifyOutcome;
