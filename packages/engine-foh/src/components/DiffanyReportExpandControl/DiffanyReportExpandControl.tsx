'use client';

import cn from '../../utils/cn';

type DiffanyReportExpandControlProps = {
  onExpand: () => void;
};

/**
 * Explicit "open in lightbox" affordance for a card stage. Kept separate from
 * the image so the slider drag and expand action never compete.
 */
export default function DiffanyReportExpandControl({ onExpand }: DiffanyReportExpandControlProps) {
  return (
    <button
      aria-label='Open current view in lightbox'
      className={cn(
        'absolute top-2 right-2 z-20 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5',
        'text-xs font-semibold cursor-pointer transition-colors outline-none',
        'text-[var(--text-primary)] border border-[var(--border-subtle)] backdrop-blur-[4px]',
        'bg-[rgba(11,17,32,0.78)] hover:bg-[rgba(22,33,58,0.92)]',
        'focus-visible:shadow-[0_0_0_2px_var(--accent-strong)]',
      )}
      onClick={onExpand}
      title='Open in lightbox'
      type='button'
    >
      <span aria-hidden='true' className='text-sm leading-none'>
        ⛶
      </span>
      Expand
    </button>
  );
}
