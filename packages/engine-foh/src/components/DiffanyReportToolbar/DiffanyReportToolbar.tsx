'use client';

import type { DiffCategory } from '../../hooks/useDiffanyReportFilters';
import cn from '../../utils/cn';
import DiffanyReportGroupControls from '../DiffanyReportGroupControls/DiffanyReportGroupControls';

const CHIPS: { category: DiffCategory; label: string }[] = [
  { category: 'changed', label: 'Changed' },
  { category: 'new', label: 'Added' },
  { category: 'removed', label: 'Removed' },
  { category: 'errored', label: 'Errored' },
];

const CHIP_ACTIVE: Record<DiffCategory, string> = {
  changed: 'bg-[var(--changed)] border-[var(--changed)] text-[var(--surface-base)]',
  errored: 'bg-[var(--removed)] border-[var(--removed)] text-[var(--surface-base)]',
  new: 'bg-[var(--added)] border-[var(--added)] text-[var(--surface-base)]',
  removed: 'bg-[var(--removed)] border-[var(--removed)] text-[var(--surface-base)]',
};

type DiffanyReportToolbarProps = {
  active: Set<DiffCategory>;
  counts: Record<DiffCategory, number>;
  isFiltering: boolean;
  matchCount: number;
  onClear: () => void;
  onCollapseAll?: () => void;
  onExpandAll?: () => void;
  onQueryChange: (query: string) => void;
  onToggle: (args: { category: DiffCategory }) => void;
  query: string;
};

export default function DiffanyReportToolbar({
  active,
  counts,
  isFiltering,
  matchCount,
  onClear,
  onCollapseAll,
  onExpandAll,
  onQueryChange,
  onToggle,
  query,
}: DiffanyReportToolbarProps) {
  const hasGroupControls = Boolean(onExpandAll && onCollapseAll);

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-3 mt-4 mb-2 rounded-xl p-3 box-border',
        'bg-[var(--surface-raised)] border border-[var(--border-subtle)]',
      )}
    >
      <div className='relative flex items-center flex-1 min-w-[200px]'>
        <span
          aria-hidden='true'
          className='absolute left-3 text-base pointer-events-none text-[var(--text-faint)]'
        >
          ⌕
        </span>
        <input
          aria-label='Search components'
          className={cn(
            'w-full rounded-lg py-2 pl-9 pr-3 text-sm outline-none box-border',
            'text-[var(--text-primary)] bg-[var(--surface-inset)] border border-[var(--border-subtle)]',
            'placeholder:text-[var(--text-faint)]',
            'focus-visible:shadow-[0_0_0_2px_var(--accent-strong)] focus-visible:border-transparent',
          )}
          onChange={event => onQueryChange(event.target.value)}
          placeholder='Search components…'
          type='search'
          value={query}
        />
      </div>

      <div aria-label='Filter by type' className='flex flex-wrap items-center gap-2' role='group'>
        {CHIPS.map(chip => {
          const count = counts[chip.category];
          const isActive = active.has(chip.category);
          return (
            <button
              aria-pressed={isActive}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold',
                'cursor-pointer transition-colors outline-none',
                'text-[var(--text-muted)] bg-[var(--surface-inset)] border border-[var(--border-subtle)]',
                'hover:enabled:text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed',
                'focus-visible:shadow-[0_0_0_2px_var(--accent-strong)]',
                { [CHIP_ACTIVE[chip.category]]: isActive },
              )}
              disabled={count === 0}
              key={chip.category}
              onClick={() => onToggle({ category: chip.category })}
              type='button'
            >
              {chip.label}
              <span
                className={cn(
                  'rounded-full px-1.5 text-[10px] leading-5 tabular-nums bg-[var(--surface-base)]',
                  { 'bg-[rgba(2,6,23,0.25)] text-inherit': isActive },
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {(hasGroupControls || isFiltering) && (
        <div className='flex items-center gap-3 ml-auto'>
          {onExpandAll && onCollapseAll && (
            <DiffanyReportGroupControls onCollapseAll={onCollapseAll} onExpandAll={onExpandAll} />
          )}
          {isFiltering && (
            <button
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors outline-none',
                'text-[var(--text-primary)] bg-[var(--surface-inset)] border border-[var(--border-subtle)]',
                'hover:bg-[var(--surface-overlay)]',
              )}
              onClick={onClear}
              type='button'
            >
              Clear
            </button>
          )}
        </div>
      )}

      {isFiltering && (
        <p className='w-full text-xs m-0 text-[var(--text-muted)]' role='status'>
          {matchCount} match{matchCount === 1 ? '' : 'es'}
        </p>
      )}
    </div>
  );
}
