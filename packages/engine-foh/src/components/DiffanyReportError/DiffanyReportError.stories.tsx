import type { Meta, StoryObj } from '@storybook/react';
import DiffanyReportError from './DiffanyReportError';

const meta = {
  args: {
    label: 'Modal › Open',
    message: 'Timeout 10000ms exceeded.\nCall log:\n  - waiting for locator("#root")',
  },
  component: DiffanyReportError,
  title: 'Report/DiffanyReportError',
} satisfies Meta<typeof DiffanyReportError>;

type Story = StoryObj<typeof meta>;

const Default: Story = {};

export { Default };

export default meta;
