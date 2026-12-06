import { composeStories } from '@storybook/react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import * as stories from './DiffanyReportExpandControl.stories';

const { Default } = composeStories(stories);

describe('DiffanyReportExpandControl', () => {
  it('Default: labeled expand button invokes onExpand', () => {
    const onExpand = vi.fn();
    render(<Default onExpand={onExpand} />);

    const button = screen.getByRole('button', { name: 'Open current view in lightbox' });
    fireEvent.click(button);

    expect(button.textContent).toContain('Expand');
    expect(onExpand).toHaveBeenCalledTimes(1);
  });
});
