import { composeStories } from '@storybook/react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import * as stories from './DiffanyReportSlider.stories';

const { CardPreview, HandleOnly, WithoutLegend } = composeStories(stories);

describe('DiffanyReportSlider', () => {
  it('CardPreview: slider role, legend, and default value', () => {
    render(<CardPreview />);

    const slider = screen.getByRole('slider', { name: 'Compare expected and actual' });
    expect(slider.getAttribute('aria-valuenow')).toBe('50');
    expect(screen.getByText('Actual')).toBeTruthy();
    expect(screen.getByText('Expected')).toBeTruthy();
    expect(screen.getByAltText('Actual')).toBeTruthy();
    expect(screen.getByAltText('Expected')).toBeTruthy();
  });

  it('CardPreview: arrow keys move the value', () => {
    render(<CardPreview />);

    const slider = screen.getByRole('slider');
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider.getAttribute('aria-valuenow')).toBe('52');

    fireEvent.keyDown(slider, { key: 'Home' });
    expect(slider.getAttribute('aria-valuenow')).toBe('0');

    fireEvent.keyDown(slider, { key: 'End' });
    expect(slider.getAttribute('aria-valuenow')).toBe('100');
  });

  it('CardPreview: pointer drag updates the wipe position', () => {
    render(<CardPreview />);

    const slider = screen.getByRole('slider');
    vi.spyOn(slider, 'getBoundingClientRect').mockReturnValue({
      bottom: 160,
      height: 160,
      left: 0,
      right: 320,
      toJSON: () => ({}),
      top: 0,
      width: 320,
      x: 0,
      y: 0,
    } as DOMRect);
    slider.setPointerCapture = vi.fn();
    slider.releasePointerCapture = vi.fn();
    slider.hasPointerCapture = vi.fn().mockReturnValue(true);

    fireEvent.pointerDown(slider, { clientX: 80, pointerId: 1 });
    fireEvent.pointerMove(slider, { clientX: 240, pointerId: 1 });
    fireEvent.pointerUp(slider, { clientX: 240, pointerId: 1 });

    expect(slider.getAttribute('aria-valuenow')).toBe('75');
  });

  it('HandleOnly: no legend and default cursor class', () => {
    const { container } = render(<HandleOnly />);

    expect(screen.queryByText('Actual')).toBeNull();
    expect(container.querySelector('[role="slider"]')?.className).toContain('cursor-default');
  });

  it('HandleOnly: surface pointer down does not start a wipe', () => {
    render(<HandleOnly />);

    const slider = screen.getByRole('slider');
    vi.spyOn(slider, 'getBoundingClientRect').mockReturnValue({
      bottom: 160,
      height: 160,
      left: 0,
      right: 320,
      toJSON: () => ({}),
      top: 0,
      width: 320,
      x: 0,
      y: 0,
    } as DOMRect);

    fireEvent.pointerDown(slider, { clientX: 240, pointerId: 1 });
    expect(slider.getAttribute('aria-valuenow')).toBe('50');
  });

  it('WithoutLegend: hides the under-image legend', () => {
    render(<WithoutLegend />);

    expect(screen.queryByText('Actual')).toBeNull();
    expect(screen.getByRole('slider')).toBeTruthy();
  });
});
