import { composeStories } from '@storybook/react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as stories from './DiffanyReportHeader.stories';

const { AllClear, ChangesAndErrors, ChangesOnly, ErrorsOnly, WithoutMeta } =
  composeStories(stories);

const statusPill = ({ container }: { container: HTMLElement }) =>
  container.querySelector('.status-pill');

describe('DiffanyReportHeader', () => {
  it('ChangesAndErrors: fail pill combines change and error counts', () => {
    const { container } = render(<ChangesAndErrors />);

    const pill = statusPill({ container });
    expect(pill?.className).toContain('status-pill-fail');
    expect(pill?.textContent).toBe('3 changed · 1 error');
    expect(screen.getByText('feature/report')).toBeTruthy();
  });

  it('ChangesOnly: warn pill', () => {
    const { container } = render(<ChangesOnly />);

    expect(statusPill({ container })?.className).toContain('status-pill-warn');
    expect(statusPill({ container })?.textContent).toBe('2 changed');
  });

  it('ErrorsOnly: fail pill with error count only', () => {
    const { container } = render(<ErrorsOnly />);

    expect(statusPill({ container })?.className).toContain('status-pill-fail');
    expect(statusPill({ container })?.textContent).toBe('2 errors');
  });

  it('AllClear: pass pill', () => {
    const { container } = render(<AllClear />);

    expect(statusPill({ container })?.className).toContain('status-pill-pass');
    expect(statusPill({ container })?.textContent).toBe('All clear');
  });

  it('WithoutMeta: no branch/run meta', () => {
    const { container } = render(<WithoutMeta />);

    expect(container.querySelector('.report-meta')).toBeNull();
  });
});
