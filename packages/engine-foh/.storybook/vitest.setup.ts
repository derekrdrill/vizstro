import { setProjectAnnotations } from '@storybook/react';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import preview from './preview';

setProjectAnnotations(preview);

afterEach(() => {
  cleanup();
});
