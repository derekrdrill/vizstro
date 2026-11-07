'use client';

import cn from '../../utils/cn';

type DiffanyReportGroupControlsProps = {
  onCollapseAll: () => void;
  onExpandAll: () => void;
};

export default function DiffanyReportGroupControls({
  onCollapseAll,
  onExpandAll,
}: DiffanyReportGroupControlsProps) {
  const controlClassName = cn(
    'rounded-md px-2 py-1 text-xs font-semibold cursor-pointer transition-colors',
    'outline-none bg-transparent border-0 text-[var(--text-muted)]',
    'hover:text-[var(--text-primary)] focus-visible:shadow-[0_0_0_2px_var(--accent-strong)]',
  );

  return (
    <div aria-label='Folder visibility' className='flex items-center gap-1' role='group'>
      <button className={controlClassName} onClick={onExpandAll} type='button'>
        Expand all
      </button>
      <span aria-hidden='true' className='text-[var(--text-faint)]'>
        ·
      </span>
      <button className={controlClassName} onClick={onCollapseAll} type='button'>
        Collapse all
      </button>
    </div>
  );
}
