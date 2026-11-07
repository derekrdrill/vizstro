'use client';

import { useEffect, useState } from 'react';
import cn from '../../utils/cn';
import type { ReportGroup } from '../../utils/groupReportEntries';
import DiffanyReportCard from '../DiffanyReportCard/DiffanyReportCard';

// A bump in `version` applies `open` to every group (Expand/Collapse all),
// while leaving per-group toggles intact until the next bulk action.
export type BulkToggle = { open: boolean; version: number };

type DiffanyReportGroupProps = {
  bulk: BulkToggle | null;
  defaultCollapsed: boolean;
  group: ReportGroup;
};

export default function DiffanyReportGroup({
  bulk,
  defaultCollapsed,
  group,
}: DiffanyReportGroupProps) {
  const [isOpenLocal, setIsOpenLocal] = useState(!defaultCollapsed);

  useEffect(() => {
    if (!bulk) return;
    setIsOpenLocal(bulk.open);
  }, [bulk]);

  const { items, segments } = group;
  const leaf = segments[segments.length - 1];
  const parents = segments.slice(0, -1);

  return (
    <section className='my-2'>
      <button
        aria-expanded={isOpenLocal}
        className={cn(
          'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left cursor-pointer',
          'transition-colors outline-none text-[var(--text-primary)]',
          'bg-[var(--surface-inset)] border border-[var(--border-subtle)]',
          'hover:bg-[var(--surface-overlay)] focus-visible:shadow-[0_0_0_2px_var(--accent-strong)]',
        )}
        onClick={() => setIsOpenLocal(open => !open)}
        type='button'
      >
        <span
          aria-hidden='true'
          className={cn(
            'inline-block text-[10px] transition-transform shrink-0 text-[var(--text-faint)]',
            { 'rotate-90': isOpenLocal },
          )}
        >
          ▸
        </span>
        <span className='flex flex-1 flex-wrap items-center gap-x-1 text-sm min-w-0'>
          {parents.map((segment, index) => (
            <span
              className='inline-flex items-center gap-x-1 font-medium text-[var(--text-faint)]'
              key={`${segment}-${index}`}
            >
              {segment}
              <span aria-hidden='true' className='text-xs text-[var(--border-strong)]'>
                ›
              </span>
            </span>
          ))}
          <span className='font-semibold text-[var(--text-primary)]'>{leaf}</span>
        </span>
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-xs shrink-0 tabular-nums',
            'text-[var(--text-muted)] bg-[var(--surface-base)] border border-[var(--border-subtle)]',
          )}
        >
          {items.length}
        </span>
      </button>

      {isOpenLocal && (
        <div className='mt-1'>
          {items.map(item => (
            <DiffanyReportCard diff={item} key={item.label} />
          ))}
        </div>
      )}
    </section>
  );
}
