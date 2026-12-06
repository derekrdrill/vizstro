import { composeStories } from '@storybook/react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as stories from './DiffanyReportGroup.stories';

const { Collapsed, Expanded } = composeStories(stories);

describe('DiffanyReportGroup', () => {
  it('Expanded: aria-expanded true and cards visible', () => {
    render(<Expanded />);

    const toggle = screen.getByRole('button', { name: /Button/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Button › Primary')).toBeTruthy();
    expect(screen.getByText('Button › Ghost')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
  });

  it('Collapsed: cards hidden until expanded', () => {
    render(<Collapsed />);

    const toggle = screen.getByRole('button', { name: /Button/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Button › Primary')).toBeNull();

    fireEvent.click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Button › Primary')).toBeTruthy();
  });
});
