import type { Meta, StoryObj } from '@storybook/react';
import { FIXTURE_IMAGES } from '../_fixtures/diffEntries';
import DiffanyReportImage from './DiffanyReportImage';

const meta = {
  component: DiffanyReportImage,
  title: 'Report/DiffanyReportImage',
} satisfies Meta<typeof DiffanyReportImage>;

type Story = StoryObj<typeof meta>;

const Actual: Story = {
  args: { alt: 'Actual', src: FIXTURE_IMAGES.actual },
};

const Expected: Story = {
  args: { alt: 'Expected', src: FIXTURE_IMAGES.expected },
};

export { Actual, Expected };

export default meta;
