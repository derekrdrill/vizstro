'use client';

import { useEffect, useState } from 'react';
import { MAX_SCALE, MIN_SCALE } from '../../hooks/useZoomPan';
import cn from '../../utils/cn';

type DiffanyReportLightboxScaleInputProps = {
  onCommit: (args: { percent: number }) => void;
  scale: number;
};

/**
 * Editable zoom percent for the lightbox toolbar. Commits on Enter/blur;
 * clamps to the same range as wheel/click zoom.
 */
export default function DiffanyReportLightboxScaleInput({
  onCommit,
  scale,
}: DiffanyReportLightboxScaleInputProps) {
  const [draft, setDraft] = useState(String(Math.round(scale * 100)));

  useEffect(() => {
    setDraft(String(Math.round(scale * 100)));
  }, [scale]);

  const commit = () => {
    const parsed = Number.parseFloat(draft.replace(/%/g, '').trim());
    if (!Number.isFinite(parsed)) {
      setDraft(String(Math.round(scale * 100)));
      return;
    }
    const clamped = Math.min(MAX_SCALE * 100, Math.max(MIN_SCALE * 100, parsed));
    setDraft(String(Math.round(clamped)));
    onCommit({ percent: clamped });
  };

  return (
    <label
      className={cn(
        'inline-flex items-center gap-0.5 rounded-md px-2 py-1',
        'bg-[var(--surface-raised)] border border-[var(--border-subtle)]',
        'focus-within:shadow-[0_0_0_2px_var(--accent-strong)]',
      )}
    >
      <span className='sr-only'>Zoom percent</span>
      <input
        aria-label='Zoom percent'
        className={cn(
          'w-12 bg-transparent border-0 outline-none text-sm text-center tabular-nums',
          'text-[var(--text-primary)] focus-visible:shadow-none',
        )}
        inputMode='numeric'
        onBlur={commit}
        onChange={event => setDraft(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter') {
            event.currentTarget.blur();
          }
        }}
        value={draft}
      />
      <span aria-hidden='true' className='text-sm text-[var(--text-muted)]'>
        %
      </span>
    </label>
  );
}
