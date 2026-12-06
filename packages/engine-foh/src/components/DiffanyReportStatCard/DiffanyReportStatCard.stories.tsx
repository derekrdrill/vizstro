import type { Meta, StoryObj } from '@storybook/react';
import DiffanyReportStatCard from './DiffanyReportStatCard';

const meta = {
  component: DiffanyReportStatCard,
  title: 'Report/DiffanyReportStatCard',
} satisfies Meta<typeof DiffanyReportStatCard>;

type Story = StoryObj<typeof meta>;

const Total: Story = {
  args: { accentClassName: 'stat-card-total', count: 12, label: 'Stories' },
};

const Changed: Story = {
  args: { accentClassName: 'stat-card-changed', count: 3, label: 'Changed' },
};

const Added: Story = {
  args: { accentClassName: 'stat-card-added', count: 1, label: 'Added' },
};

const Removed: Story = {
  args: { accentClassName: 'stat-card-removed', count: 1, label: 'Removed' },
};

const Errored: Story = {
  args: { accentClassName: 'stat-card-errored', count: 2, label: 'Errored' },
};

export { Added, Changed, Errored, Removed, Total };

export default meta;
