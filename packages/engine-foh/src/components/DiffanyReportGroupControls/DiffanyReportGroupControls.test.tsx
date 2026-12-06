import { composeStories } from '@storybook/react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import * as stories from './DiffanyReportGroupControls.stories';

const { Default } = composeStories(stories);

describe('DiffanyReportGroupControls', () => {
  it('Default: Expand/Collapse all call handlers', () => {
    const onExpandAll = vi.fn();
    const onCollapseAll = vi.fn();
    render(<Default onCollapseAll={onCollapseAll} onExpandAll={onExpandAll} />);

    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }));
    fireEvent.click(screen.getByRole('button', { name: 'Collapse all' }));

    expect(onExpandAll).toHaveBeenCalledTimes(1);
    expect(onCollapseAll).toHaveBeenCalledTimes(1);
  });
});
