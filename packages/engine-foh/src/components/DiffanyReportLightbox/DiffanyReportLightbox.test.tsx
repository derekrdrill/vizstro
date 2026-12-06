import { composeStories } from '@storybook/react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import * as stories from './DiffanyReportLightbox.stories';

const { Image, SideBySide, Slider } = composeStories(stories);

describe('DiffanyReportLightbox', () => {
  it('Image: dialog caption and single image', () => {
    render(<Image />);

    expect(screen.getByRole('dialog').getAttribute('aria-label')).toContain('Actual');
    expect(screen.getByAltText('Actual')).toBeTruthy();
    expect(screen.getByText(/Click a spot to zoom in/)).toBeTruthy();
  });

  it('SideBySide: expected and actual images', () => {
    render(<SideBySide />);

    expect(screen.getByAltText('Expected')).toBeTruthy();
    expect(screen.getByAltText('Actual')).toBeTruthy();
    expect(screen.getByText('Button › Primary · Side-by-side')).toBeTruthy();
  });

  it('Slider: comparison slider and slider hint', () => {
    render(<Slider />);

    expect(screen.getByRole('slider')).toBeTruthy();
    expect(screen.getByText(/Drag the handle to compare/)).toBeTruthy();
  });

  it('Image: Close invokes onClose', () => {
    const onClose = vi.fn();
    render(<Image onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: 'Close preview' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
