import { composeStories } from '@storybook/react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as stories from './DiffanyReportToolbar.stories';

const { ChipsActive, ChipsDisabled, Filtering, Idle, WithGroupControls } = composeStories(stories);

describe('DiffanyReportToolbar', () => {
  it('Idle: Clear is hidden and chips are idle', () => {
    render(<Idle />);

    const clear = screen.getByRole('button', { hidden: true, name: 'Clear' });
    expect(clear.hasAttribute('disabled')).toBe(true);
    expect(clear.closest('[aria-hidden]')?.className).toContain('invisible');
    expect(screen.getByRole('button', { name: /Changed/ }).getAttribute('aria-pressed')).toBe(
      'false',
    );
    expect(screen.getByRole('button', { name: /Changed/ }).className).toContain(
      'diff-badge-filter-idle',
    );
    expect(screen.queryByRole('button', { name: 'Expand all' })).toBeNull();
  });

  it('Filtering: Clear and match count are visible', () => {
    render(<Filtering />);

    expect(screen.getByRole('button', { name: 'Clear' }).hasAttribute('disabled')).toBe(false);
    expect(screen.getByRole('status').textContent).toBe('2 matches');
    expect(screen.getByLabelText('Search components')).toHaveProperty('value', 'button');
  });

  it('ChipsActive: pressed chips use status badge classes', () => {
    render(<ChipsActive />);

    const changed = screen.getByRole('button', { name: /Changed/ });
    const added = screen.getByRole('button', { name: /Added/ });
    const removed = screen.getByRole('button', { name: /Removed/ });

    expect(changed.getAttribute('aria-pressed')).toBe('true');
    expect(changed.className).toContain('diff-badge-updated');
    expect(added.getAttribute('aria-pressed')).toBe('true');
    expect(added.className).toContain('diff-badge-new');
    expect(removed.getAttribute('aria-pressed')).toBe('false');
    expect(removed.className).toContain('diff-badge-filter-idle');
  });

  it('ChipsDisabled: zero-count chips are disabled', () => {
    render(<ChipsDisabled />);

    for (const name of [/Changed/, /Added/, /Removed/, /Errored/]) {
      expect(screen.getByRole('button', { name }).hasAttribute('disabled')).toBe(true);
    }
  });

  it('WithGroupControls: Expand/Collapse all render', () => {
    render(<WithGroupControls />);

    expect(screen.getByRole('button', { name: 'Expand all' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Collapse all' })).toBeTruthy();
  });
});
