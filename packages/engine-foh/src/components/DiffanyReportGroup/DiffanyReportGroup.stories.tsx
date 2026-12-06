import type { Meta, StoryObj } from '@storybook/react';
import { buttonGroup } from '../_fixtures/diffEntries';
import withDiffanyLightbox from '../_fixtures/withDiffanyLightbox';
import DiffanyReportGroup from './DiffanyReportGroup';

const meta = {
  args: {
    bulk: null,
    defaultCollapsed: false,
    group: buttonGroup,
  },
  component: DiffanyReportGroup,
  decorators: [withDiffanyLightbox],
  title: 'Report/DiffanyReportGroup',
} satisfies Meta<typeof DiffanyReportGroup>;

type Story = StoryObj<typeof meta>;

const Expanded: Story = {};

const Collapsed: Story = {
  args: { defaultCollapsed: true },
};

export { Collapsed, Expanded };

export default meta;
