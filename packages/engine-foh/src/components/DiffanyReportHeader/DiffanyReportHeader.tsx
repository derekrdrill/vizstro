import type { ReportMeta } from '../../types';

type DiffanyReportHeaderProps = {
  changeCount: number;
  errorCount: number;
  meta: ReportMeta | null;
};

function resolveStatus({ changeCount, errorCount }: { changeCount: number; errorCount: number }): {
  className: string;
  label: string;
} {
  const hasChanges = changeCount > 0;
  const hasErrors = errorCount > 0;

  if (hasErrors && hasChanges) {
    return {
      className: 'status-pill-fail',
      label: `${changeCount} changed · ${errorCount} error${errorCount === 1 ? '' : 's'}`,
    };
  }
  if (hasErrors) {
    return {
      className: 'status-pill-fail',
      label: `${errorCount} error${errorCount === 1 ? '' : 's'}`,
    };
  }
  if (hasChanges) {
    return { className: 'status-pill-warn', label: `${changeCount} changed` };
  }
  return { className: 'status-pill-pass', label: 'All clear' };
}

function formatTimestamp({ iso }: { iso: string | null }): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    month: 'short',
  });
}

export default function DiffanyReportHeader({
  changeCount,
  errorCount,
  meta,
}: DiffanyReportHeaderProps) {
  const timestamp = formatTimestamp({ iso: meta?.generatedAt ?? null });
  const hasBranch = Boolean(meta?.branch);
  const hasTimestamp = Boolean(timestamp);
  const hasMeta = Boolean(meta);

  const { className: statusClassName, label: statusLabel } = resolveStatus({
    changeCount,
    errorCount,
  });

  return (
    <header className='report-header'>
      <div className='report-header-inner'>
        <div className='report-brand'>
          <span aria-hidden='true' className='report-brand-mark'>
            🍽️
          </span>
          <div className='report-brand-text'>
            <span className='report-eyebrow'>Vizstro · Diffany the Expo</span>
            <h1 className='report-title'>Visual Report</h1>
          </div>
        </div>

        <div className='report-header-right'>
          {hasMeta && (
            <dl className='report-meta'>
              {hasBranch && (
                <div className='report-meta-item'>
                  <dt className='report-meta-key'>Branch</dt>
                  <dd className='report-meta-value'>{meta?.branch}</dd>
                </div>
              )}
              {hasTimestamp && (
                <div className='report-meta-item'>
                  <dt className='report-meta-key'>Run</dt>
                  <dd className='report-meta-value'>{timestamp}</dd>
                </div>
              )}
            </dl>
          )}
          <span className={`status-pill ${statusClassName}`}>{statusLabel}</span>
        </div>
      </div>
    </header>
  );
}
