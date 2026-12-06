import { fn } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react';
import DiffanyReportLightboxScaleInput from './DiffanyReportLightboxScaleInput';

const meta = {
  args: {
    onCommit: fn(),
    scale: 1,
  },
  component: DiffanyReportLightboxScaleInput,
  title: 'Report/DiffanyReportLightboxScaleInput',
} satisfies Meta<typeof DiffanyReportLightboxScaleInput>;

type Story = StoryObj<typeof meta>;

const Default: Story = {};

const ZoomedIn: Story = {
  args: { scale: 2.5 },
};

export { Default, ZoomedIn };

export default meta;
