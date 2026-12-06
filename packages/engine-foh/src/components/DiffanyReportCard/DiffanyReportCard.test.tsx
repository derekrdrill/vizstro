import { composeStories } from '@storybook/react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as stories from './DiffanyReportCard.stories';

const { Added, Changed, Errored, Removed } = composeStories(stories);

const badgeOf = ({ container }: { container: HTMLElement }) =>
  container.querySelector('.diff-badge');

describe('DiffanyReportCard', () => {
  it('Changed: updated badge, pixel metric, tabs, and side-by-side stage', () => {
    const { container } = render(<Changed />);

    expect(badgeOf({ container })?.className).toContain('diff-badge-updated');
    expect(screen.getByText('12 px changed')).toBeTruthy();
    expect(screen.getAllByRole('tab')).toHaveLength(5);
    expect(container.querySelector('.side-by-side')).not.toBeNull();
    expect(screen.getByAltText('Expected')).toBeTruthy();
    expect(screen.getByAltText('Actual')).toBeTruthy();
  });

  it('Changed: switching tabs swaps the stage content', () => {
    const { container } = render(<Changed />);

    fireEvent.click(screen.getByRole('tab', { name: 'Diff' }));

    expect(screen.getByRole('tab', { name: 'Diff' }).getAttribute('aria-selected')).toBe('true');
    expect(container.querySelector('.side-by-side')).toBeNull();
    expect(screen.getByAltText('Diff')).toBeTruthy();
  });

  it('Added: new badge and a single actual image without tabs', () => {
    const { container } = render(<Added />);

    expect(badgeOf({ container })?.className).toContain('diff-badge-new');
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(container.querySelector('.single-image-block')).not.toBeNull();
    expect(screen.getByAltText('Actual')).toBeTruthy();
    expect(container.querySelector('.diff-metric')).toBeNull();
  });

  it('Removed: removed badge and the baseline image', () => {
    const { container } = render(<Removed />);

    expect(badgeOf({ container })?.className).toContain('diff-badge-removed');
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.getByAltText('Baseline (removed)')).toBeTruthy();
  });

  it('Errored: errored badge and the error panel instead of the stage', () => {
    const { container } = render(<Errored />);

    expect(badgeOf({ container })?.className).toContain('diff-badge-errored');
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.queryByRole('tabpanel')).toBeNull();
    expect(container.querySelector('.diff-stage')).toBeNull();
  });

  it('Changed: arrow keys move the active tab', () => {
    render(<Changed />);

    const tablist = screen.getByRole('tablist');
    fireEvent.keyDown(tablist, { key: 'ArrowRight' });

    expect(screen.getByRole('tab', { name: 'Diff' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByAltText('Diff')).toBeTruthy();

    fireEvent.keyDown(tablist, { key: 'End' });
    expect(screen.getByRole('tab', { name: 'Slider' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('slider')).toBeTruthy();

    fireEvent.keyDown(tablist, { key: 'Home' });
    expect(screen.getByRole('tab', { name: 'Side-by-side' }).getAttribute('aria-selected')).toBe(
      'true',
    );
  });

  it('Changed: Expand opens a side-by-side lightbox', () => {
    render(<Changed />);

    fireEvent.click(screen.getByRole('button', { name: 'Open current view in lightbox' }));

    expect(screen.getByRole('dialog').getAttribute('aria-label')).toContain('Side-by-side');
    expect(screen.getAllByAltText('Expected').length).toBeGreaterThan(0);
    expect(screen.getAllByAltText('Actual').length).toBeGreaterThan(0);
  });

  it('Changed: Expand on Diff tab opens an image lightbox', () => {
    render(<Changed />);

    fireEvent.click(screen.getByRole('tab', { name: 'Diff' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open current view in lightbox' }));

    expect(screen.getByRole('dialog').getAttribute('aria-label')).toContain('Diff');
  });

  it('Added: Expand opens a single-image lightbox', () => {
    render(<Added />);

    fireEvent.click(screen.getByRole('button', { name: 'Open current view in lightbox' }));

    expect(screen.getByRole('dialog').getAttribute('aria-label')).toContain('Actual');
  });

  it('Removed: Expand opens the baseline lightbox', () => {
    render(<Removed />);

    fireEvent.click(screen.getByRole('button', { name: 'Open current view in lightbox' }));

    expect(screen.getByRole('dialog').getAttribute('aria-label')).toContain('Baseline (removed)');
  });
});
