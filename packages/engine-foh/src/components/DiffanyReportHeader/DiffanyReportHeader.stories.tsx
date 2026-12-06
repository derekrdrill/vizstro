import type { Meta, StoryObj } from '@storybook/react';
import { reportMeta } from '../_fixtures/diffEntries';
import DiffanyReportHeader from './DiffanyReportHeader';

const meta = {
  args: {
    changeCount: 3,
    errorCount: 1,
    meta: reportMeta,
  },
  component: DiffanyReportHeader,
  title: 'Report/DiffanyReportHeader',
} satisfies Meta<typeof DiffanyReportHeader>;

type Story = StoryObj<typeof meta>;

const ChangesAndErrors: Story = {};

const ChangesOnly: Story = {
  args: { changeCount: 2, errorCount: 0 },
};

const ErrorsOnly: Story = {
  args: { changeCount: 0, errorCount: 2 },
};

const AllClear: Story = {
  args: { changeCount: 0, errorCount: 0 },
};

const WithoutMeta: Story = {
  args: { meta: null },
};

export { AllClear, ChangesAndErrors, ChangesOnly, ErrorsOnly, WithoutMeta };

export default meta;
