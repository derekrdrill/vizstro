import { composeStories } from '@storybook/react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import * as stories from './DiffanyReportLightboxScaleInput.stories';

const { Default, ZoomedIn } = composeStories(stories);

describe('DiffanyReportLightboxScaleInput', () => {
  it('Default: shows 100 and commits on blur', () => {
    const onCommit = vi.fn();
    render(<Default onCommit={onCommit} />);

    const input = screen.getByLabelText('Zoom percent');
    expect(input).toHaveProperty('value', '100');

    fireEvent.change(input, { target: { value: '150' } });
    fireEvent.blur(input);

    expect(onCommit).toHaveBeenCalledWith({ percent: 150 });
  });

  it('ZoomedIn: reflects the current scale percent', () => {
    render(<ZoomedIn />);

    expect(screen.getByLabelText('Zoom percent')).toHaveProperty('value', '250');
  });
});
