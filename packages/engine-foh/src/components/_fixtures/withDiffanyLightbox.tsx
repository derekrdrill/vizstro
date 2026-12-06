import type { Decorator } from '@storybook/react';
import DiffanyLightboxProvider from '../DiffanyLightboxProvider/DiffanyLightboxProvider';

/** Mirrors the app's root layout so a story's Expand control opens a real lightbox. */
const withDiffanyLightbox: Decorator = Story => (
  <DiffanyLightboxProvider>
    <Story />
  </DiffanyLightboxProvider>
);

export default withDiffanyLightbox;
