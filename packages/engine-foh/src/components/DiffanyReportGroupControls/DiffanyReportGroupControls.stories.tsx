import { fn } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react';
import DiffanyReportGroupControls from './DiffanyReportGroupControls';

const meta = {
  args: {
    onCollapseAll: fn(),
    onExpandAll: fn(),
  },
  component: DiffanyReportGroupControls,
  title: 'Report/DiffanyReportGroupControls',
} satisfies Meta<typeof DiffanyReportGroupControls>;

type Story = StoryObj<typeof meta>;

const Default: Story = {};

export { Default };

export default meta;
