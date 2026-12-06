import { composeStories } from '@storybook/react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as stories from './DiffanyReportStatCard.stories';

const { Added, Changed, Errored, Removed, Total } = composeStories(stories);

describe('DiffanyReportStatCard', () => {
  it('Total: accent and label', () => {
    const { container } = render(<Total />);

    expect(container.firstElementChild?.className).toContain('stat-card-total');
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText('Stories')).toBeTruthy();
  });

  it('Changed: changed accent class', () => {
    const { container } = render(<Changed />);

    expect(container.firstElementChild?.className).toContain('stat-card-changed');
    expect(screen.getByText('Changed')).toBeTruthy();
  });

  it('Added: added accent class', () => {
    const { container } = render(<Added />);

    expect(container.firstElementChild?.className).toContain('stat-card-added');
  });

  it('Removed: removed accent class', () => {
    const { container } = render(<Removed />);

    expect(container.firstElementChild?.className).toContain('stat-card-removed');
  });

  it('Errored: errored accent class', () => {
    const { container } = render(<Errored />);

    expect(container.firstElementChild?.className).toContain('stat-card-errored');
    expect(screen.getByText('Errored')).toBeTruthy();
  });
});
