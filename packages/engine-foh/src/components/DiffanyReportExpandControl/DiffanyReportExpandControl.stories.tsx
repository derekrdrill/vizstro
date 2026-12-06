import { fn } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react';
import DiffanyReportExpandControl from './DiffanyReportExpandControl';

const meta = {
  args: { onExpand: fn() },
  component: DiffanyReportExpandControl,
  decorators: [
    Story => (
      <div className='relative h-24 w-48 rounded-lg bg-[var(--surface-inset)]'>
        <Story />
      </div>
    ),
  ],
  title: 'Report/DiffanyReportExpandControl',
} satisfies Meta<typeof DiffanyReportExpandControl>;

type Story = StoryObj<typeof meta>;

const Default: Story = {};

export { Default };

export default meta;
