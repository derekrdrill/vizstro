import { fn } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react';
import DiffanyReportToolbar from './DiffanyReportToolbar';

const baseCounts = { changed: 2, errored: 1, new: 1, removed: 1 };

const meta = {
  args: {
    active: new Set(),
    counts: baseCounts,
    isFiltering: false,
    matchCount: 5,
    onClear: fn(),
    onQueryChange: fn(),
    onToggle: fn(),
    query: '',
  },
  component: DiffanyReportToolbar,
  title: 'Report/DiffanyReportToolbar',
} satisfies Meta<typeof DiffanyReportToolbar>;

type Story = StoryObj<typeof meta>;

const Idle: Story = {};

const Filtering: Story = {
  args: {
    isFiltering: true,
    matchCount: 2,
    query: 'button',
  },
};

const ChipsActive: Story = {
  args: {
    active: new Set(['changed', 'new']),
    isFiltering: true,
    matchCount: 3,
  },
};

const ChipsDisabled: Story = {
  args: {
    counts: { changed: 0, errored: 0, new: 0, removed: 0 },
    matchCount: 0,
  },
};

const WithGroupControls: Story = {
  args: {
    onCollapseAll: fn(),
    onExpandAll: fn(),
  },
};

export { ChipsActive, ChipsDisabled, Filtering, Idle, WithGroupControls };

export default meta;
