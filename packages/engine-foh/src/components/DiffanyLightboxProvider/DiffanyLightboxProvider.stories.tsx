import type { Meta, StoryObj } from '@storybook/react';
import { FIXTURE_IMAGES } from '../_fixtures/diffEntries';
import useLightbox from '../../hooks/useLightbox';
import DiffanyLightboxProvider from './DiffanyLightboxProvider';

function OpenImageButton() {
  const { open } = useLightbox();
  return (
    <button
      onClick={() => open({ alt: 'Actual', kind: 'image', src: FIXTURE_IMAGES.actual })}
      type='button'
    >
      Open lightbox
    </button>
  );
}

const meta = {
  component: DiffanyLightboxProvider,
  title: 'Report/DiffanyLightboxProvider',
} satisfies Meta<typeof DiffanyLightboxProvider>;

type Story = StoryObj<typeof meta>;

const Idle: Story = {
  args: {
    children: <p>Report content</p>,
  },
};

const WithOpenControl: Story = {
  args: {
    children: <OpenImageButton />,
  },
};

export { Idle, WithOpenControl };

export default meta;
