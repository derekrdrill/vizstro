import { composeStories } from '@storybook/react';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DiffanyReportGallery from './DiffanyReportGallery';
import * as stories from './DiffanyReportGallery.stories';

const { Filtered, Idle } = composeStories(stories);

describe('DiffanyReportGallery', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('Idle: settled gallery shows children without dimming', () => {
    const { container } = render(<Idle />);

    expect(screen.getByText('Gallery contents')).toBeTruthy();
    expect(container.firstElementChild?.className).toContain('gallery-fade');
    expect(container.firstElementChild?.className).not.toContain('gallery-fade-dimmed');
  });

  it('Filtered: renders filtered children', () => {
    render(<Filtered />);

    expect(screen.getByText('Filtered contents')).toBeTruthy();
  });

  it('dims briefly when the transition key changes, then swaps children', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({
        addEventListener: vi.fn(),
        matches: false,
        removeEventListener: vi.fn(),
      }),
    );

    const { container, rerender } = render(
      <DiffanyReportGallery transitionKey='idle'>
        <p>Before</p>
      </DiffanyReportGallery>,
    );

    rerender(
      <DiffanyReportGallery transitionKey='changed'>
        <p>After</p>
      </DiffanyReportGallery>,
    );

    expect(container.firstElementChild?.className).toContain('gallery-fade-dimmed');
    expect(screen.getByText('Before')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(70);
    });
    act(() => {
      vi.runOnlyPendingTimers();
    });

    expect(screen.getByText('After')).toBeTruthy();
    expect(container.firstElementChild?.className).not.toContain('gallery-fade-dimmed');
    vi.unstubAllGlobals();
  });

  it('honors prefers-reduced-motion and swaps immediately', () => {
    const matchMedia = vi.fn().mockReturnValue({
      addEventListener: vi.fn(),
      matches: true,
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal('matchMedia', matchMedia);

    const { container, rerender } = render(
      <DiffanyReportGallery transitionKey='idle'>
        <p>Before</p>
      </DiffanyReportGallery>,
    );

    rerender(
      <DiffanyReportGallery transitionKey='changed'>
        <p>After</p>
      </DiffanyReportGallery>,
    );

    expect(screen.getByText('After')).toBeTruthy();
    expect(container.firstElementChild?.className).not.toContain('gallery-fade-dimmed');
    vi.unstubAllGlobals();
  });
});
