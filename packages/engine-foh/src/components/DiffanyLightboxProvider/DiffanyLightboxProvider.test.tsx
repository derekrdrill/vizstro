import { composeStories } from '@storybook/react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as stories from './DiffanyLightboxProvider.stories';

const { Idle, WithOpenControl } = composeStories(stories);

describe('DiffanyLightboxProvider', () => {
  it('Idle: children only, no dialog', () => {
    render(<Idle />);

    expect(screen.getByText('Report content')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('WithOpenControl: opening mounts the lightbox dialog', () => {
    render(<WithOpenControl />);

    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Open lightbox' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByAltText('Actual')).toBeTruthy();
  });
});
