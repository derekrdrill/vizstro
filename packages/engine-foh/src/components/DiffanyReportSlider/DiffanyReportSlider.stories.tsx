import type { Meta, StoryObj } from '@storybook/react';
import { FIXTURE_IMAGES } from '../_fixtures/diffEntries';
import DiffanyReportSlider from './DiffanyReportSlider';

const meta = {
  args: {
    actual: FIXTURE_IMAGES.actual,
    expected: FIXTURE_IMAGES.expected,
  },
  component: DiffanyReportSlider,
  decorators: [
    Story => (
      <div className='h-40 w-[320px]'>
        <Story />
      </div>
    ),
  ],
  title: 'Report/DiffanyReportSlider',
} satisfies Meta<typeof DiffanyReportSlider>;

type Story = StoryObj<typeof meta>;

const CardPreview: Story = {};

const HandleOnly: Story = {
  args: { handleOnly: true, showLegend: false },
};

const WithoutLegend: Story = {
  args: { showLegend: false },
};

export { CardPreview, HandleOnly, WithoutLegend };

export default meta;
