import type { Meta, StoryObj } from '@storybook/react';
import DiffanyReportSummaryItem from './DiffanyReportSummaryItem';

const meta = {
  component: DiffanyReportSummaryItem,
  title: 'Report/DiffanyReportSummaryItem',
} satisfies Meta<typeof DiffanyReportSummaryItem>;

type Story = StoryObj<typeof meta>;

const Changed: Story = {
  args: {
    count: 3,
    dotClassName: 'summary-dot-changed',
    itemClassName: 'summary-item-changed',
    label: 'Changed',
  },
};

const Added: Story = {
  args: {
    count: 1,
    dotClassName: 'summary-dot-added',
    itemClassName: 'summary-item-added',
    label: 'Added',
  },
};

const Removed: Story = {
  args: {
    count: 2,
    dotClassName: 'summary-dot-removed',
    itemClassName: 'summary-item-removed',
    label: 'Removed',
  },
};

const Errored: Story = {
  args: {
    count: 1,
    dotClassName: 'summary-dot-errored',
    itemClassName: 'summary-item-errored',
    label: 'Errored',
  },
};

const HiddenWhenZero: Story = {
  args: {
    count: 0,
    dotClassName: 'summary-dot-changed',
    itemClassName: 'summary-item-changed',
    label: 'Changed',
  },
};

export { Added, Changed, Errored, HiddenWhenZero, Removed };

export default meta;
