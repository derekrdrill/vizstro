import type { Meta, StoryObj } from '@storybook/react';
import { addedEntry, changedEntry, erroredEntry, removedEntry } from '../_fixtures/diffEntries';
import withDiffanyLightbox from '../_fixtures/withDiffanyLightbox';
import DiffanyReportCard from './DiffanyReportCard';

const meta = {
  component: DiffanyReportCard,
  decorators: [withDiffanyLightbox],
  title: 'Report/DiffanyReportCard',
} satisfies Meta<typeof DiffanyReportCard>;

type Story = StoryObj<typeof meta>;

const Changed: Story = { args: { diff: changedEntry } };

const Added: Story = { args: { diff: addedEntry } };

const Removed: Story = { args: { diff: removedEntry } };

const Errored: Story = { args: { diff: erroredEntry } };

export { Added, Changed, Errored, Removed };

export default meta;
