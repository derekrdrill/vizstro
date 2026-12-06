'use client';

import type { DiffCategory } from '../../hooks/useDiffanyReportFilters';
import cn from '../../utils/cn';
import DiffanyReportGroupControls from '../DiffanyReportGroupControls/DiffanyReportGroupControls';

const CHIPS: { badgeClassName: string; category: DiffCategory; label: string }[] = [
  { badgeClassName: 'diff-badge-updated', category: 'changed', label: 'Changed' },
  { badgeClassName: 'diff-badge-new', category: 'new', label: 'Added' },
  { badgeClassName: 'diff-badge-removed', category: 'removed', label: 'Removed' },
  { badgeClassName: 'diff-badge-errored', category: 'errored', label: 'Errored' },
];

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
      {/* Search owns Clear + match count so the chip/actions row never shifts. */}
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
            'w-full rounded-lg py-2 pl-9 pr-[7.5rem] text-sm outline-none box-border',
            'text-[var(--text-primary)] bg-[var(--surface-inset)] border border-[var(--border-subtle)]',
            'placeholder:text-[var(--text-faint)]',
            'focus-visible:shadow-[0_0_0_2px_var(--accent-strong)] focus-visible:border-transparent',
          )}
          onChange={event => onQueryChange(event.target.value)}
          placeholder='Search components…'
          type='search'
          value={query}
        />
        {/* Trailing slot is always mounted (invisible when idle) so the row never jumps. */}
        <div
          aria-hidden={!isFiltering}
          className={cn('absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-2', {
            invisible: !isFiltering,
          })}
        >
          <span className='text-[10px] tabular-nums text-[var(--text-faint)]' role='status'>
            {matchCount} match{matchCount === 1 ? '' : 'es'}
          </span>
          <button
            className={cn(
              'rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors outline-none',
              'text-[var(--text-primary)] bg-[var(--surface-raised)] border border-[var(--border-subtle)]',
              'hover:bg-[var(--surface-overlay)]',
              'focus-visible:shadow-[0_0_0_2px_var(--accent-strong)]',
            )}
            disabled={!isFiltering}
            onClick={onClear}
            tabIndex={isFiltering ? 0 : -1}
            type='button'
          >
            Clear
          </button>
        </div>
      </div>

      <div aria-label='Filter by type' className='flex flex-wrap items-center gap-2' role='group'>
        {CHIPS.map(chip => {
          const count = counts[chip.category];
          const isActive = active.has(chip.category);
          return (
            <button
              aria-pressed={isActive}
              className={cn(
                'diff-badge diff-badge-filter',
                // Selected → same colored pill as the item status; idle stays neutral.
                isActive ? chip.badgeClassName : 'diff-badge-filter-idle',
              )}
              disabled={count === 0}
              key={chip.category}
              onClick={() => onToggle({ category: chip.category })}
              type='button'
            >
              {chip.label}
              <span className='diff-badge-count'>{count}</span>
            </button>
          );
        })}
      </div>

      {hasGroupControls && (
        <div className='flex items-center ml-auto'>
          {onExpandAll && onCollapseAll && (
            <DiffanyReportGroupControls onCollapseAll={onCollapseAll} onExpandAll={onExpandAll} />
          )}
        </div>
      )}
    </div>
  );
}
