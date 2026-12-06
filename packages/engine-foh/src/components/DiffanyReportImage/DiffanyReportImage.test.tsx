import { composeStories } from '@storybook/react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as stories from './DiffanyReportImage.stories';

const { Actual, Expected } = composeStories(stories);

describe('DiffanyReportImage', () => {
  it('Actual: renders the alt and fixture src', () => {
    render(<Actual />);

    const image = screen.getByAltText('Actual');
    expect(image.getAttribute('src')).toContain('actual.png');
  });

  it('Expected: renders the expected fixture', () => {
    render(<Expected />);

    expect(screen.getByAltText('Expected').getAttribute('src')).toContain('expected.png');
  });
});
