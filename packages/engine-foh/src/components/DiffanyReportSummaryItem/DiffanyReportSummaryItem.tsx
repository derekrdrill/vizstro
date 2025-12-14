type DiffanyReportSummaryItemProps = {
  count: number;
  dotClassName: string;
  itemClassName: string;
  label: string;
};

export default function DiffanyReportSummaryItem({
  count,
  dotClassName,
  itemClassName,
  label,
}: DiffanyReportSummaryItemProps) {
  const hasCount = count > 0;
  if (!hasCount) return null;

  return (
    <div className={`summary-item ${itemClassName}`}>
      <span className={`summary-dot ${dotClassName}`} />
      <span className='summary-label'>{label}</span>
      <span className='summary-count'>{count}</span>
    </div>
  );
}
