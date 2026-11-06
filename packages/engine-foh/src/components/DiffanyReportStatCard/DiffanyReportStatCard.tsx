type DiffanyReportStatCardProps = {
  accentClassName?: string;
  count: number;
  label: string;
};

export default function DiffanyReportStatCard({
  accentClassName = '',
  count,
  label,
}: DiffanyReportStatCardProps) {
  return (
    <div className={`stat-card ${accentClassName}`}>
      <span aria-hidden='true' className='stat-card-accent' />
      <span className='stat-card-count'>{count}</span>
      <span className='stat-card-label'>{label}</span>
    </div>
  );
}
