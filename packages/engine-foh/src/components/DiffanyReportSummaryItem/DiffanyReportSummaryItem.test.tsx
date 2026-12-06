import { composeStories } from '@storybook/react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as stories from './DiffanyReportSummaryItem.stories';

const { Added, Changed, Errored, HiddenWhenZero, Removed } = composeStories(stories);

describe('DiffanyReportSummaryItem', () => {
  it('Changed: item and dot classes with count', () => {
    const { container } = render(<Changed />);

    expect(container.firstElementChild?.className).toContain('summary-item-changed');
    expect(container.querySelector('.summary-dot')?.className).toContain('summary-dot-changed');
    expect(screen.getByText('Changed')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
  });

  it('Added: added classes', () => {
    const { container } = render(<Added />);

    expect(container.firstElementChild?.className).toContain('summary-item-added');
    expect(container.querySelector('.summary-dot')?.className).toContain('summary-dot-added');
  });

  it('Removed: removed classes', () => {
    const { container } = render(<Removed />);

    expect(container.firstElementChild?.className).toContain('summary-item-removed');
  });

  it('Errored: errored classes', () => {
    const { container } = render(<Errored />);

    expect(container.firstElementChild?.className).toContain('summary-item-errored');
  });

  it('HiddenWhenZero: renders nothing', () => {
    const { container } = render(<HiddenWhenZero />);

    expect(container.firstChild).toBeNull();
  });
});
