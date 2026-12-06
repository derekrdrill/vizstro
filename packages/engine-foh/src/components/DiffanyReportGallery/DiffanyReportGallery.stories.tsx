import type { Meta, StoryObj } from '@storybook/react';
import DiffanyReportGallery from './DiffanyReportGallery';

const meta = {
  args: {
    children: <p>Gallery contents</p>,
    transitionKey: 'idle',
  },
  component: DiffanyReportGallery,
  title: 'Report/DiffanyReportGallery',
} satisfies Meta<typeof DiffanyReportGallery>;

type Story = StoryObj<typeof meta>;

const Idle: Story = {};

const Filtered: Story = {
  args: {
    children: <p>Filtered contents</p>,
    transitionKey: 'changed|new',
  },
};

export { Filtered, Idle };

export default meta;
