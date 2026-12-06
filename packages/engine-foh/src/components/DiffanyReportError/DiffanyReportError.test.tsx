import { composeStories } from '@storybook/react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as stories from './DiffanyReportError.stories';

const { Default } = composeStories(stories);

describe('DiffanyReportError', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('Default: alert role, title, copy button, and message body', () => {
    render(<Default />);

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Could not compare Modal › Open')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Copy full error/ }).textContent).toBe('Copy error');
    expect(screen.getByText(/Timeout 10000ms exceeded/)).toBeTruthy();
  });

  it('Default: Copy error writes to the clipboard and resets the label', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });

    render(<Default />);

    const button = screen.getByRole('button', { name: /Copy full error/ });
    await act(async () => {
      fireEvent.click(button);
    });

    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Timeout 10000ms exceeded'));
    expect(button.textContent).toBe('Copied');

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(button.textContent).toBe('Copy error');
  });

  it('Default: clipboard failure keeps the Copy error label', async () => {
    vi.stubGlobal('navigator', {
      ...navigator,
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });

    render(<Default />);

    const button = screen.getByRole('button', { name: /Copy full error/ });
    await act(async () => {
      fireEvent.click(button);
    });

    expect(button.textContent).toBe('Copy error');
  });
});
