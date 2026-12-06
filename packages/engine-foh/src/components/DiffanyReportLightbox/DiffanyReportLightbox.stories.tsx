import { fn } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react';
import { FIXTURE_IMAGES } from '../_fixtures/diffEntries';
import DiffanyReportLightbox from './DiffanyReportLightbox';

const meta = {
  args: {
    onClose: fn(),
  },
  component: DiffanyReportLightbox,
  parameters: { layout: 'fullscreen' },
  title: 'Report/DiffanyReportLightbox',
} satisfies Meta<typeof DiffanyReportLightbox>;

type Story = StoryObj<typeof meta>;

const Image: Story = {
  args: {
    payload: {
      alt: 'Actual',
      kind: 'image',
      src: FIXTURE_IMAGES.actual,
    },
  },
};

const SideBySide: Story = {
  args: {
    payload: {
      actual: FIXTURE_IMAGES.actual,
      expected: FIXTURE_IMAGES.expected,
      kind: 'side',
      label: 'Button › Primary · Side-by-side',
    },
  },
};

const Slider: Story = {
  args: {
    payload: {
      actual: FIXTURE_IMAGES.actual,
      expected: FIXTURE_IMAGES.expected,
      kind: 'slider',
      label: 'Button › Primary · Slider',
    },
  },
};

export { Image, SideBySide, Slider };

export default meta;
