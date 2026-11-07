'use client';

import { createContext, useContext } from 'react';

/** Single-image lightbox payload (Diff / Expected / Actual / single-side). */
export type LightboxImage = {
  alt: string;
  kind: 'image';
  src: string;
};

/** Side-by-side lightbox payload. */
export type LightboxSideBySide = {
  actual: string;
  expected: string;
  kind: 'side';
  label: string;
};

/** Slider lightbox payload — keeps the compare interaction while zoomed. */
export type LightboxSlider = {
  actual: string;
  expected: string;
  kind: 'slider';
  label: string;
};

export type LightboxPayload = LightboxImage | LightboxSideBySide | LightboxSlider;

type LightboxContextValue = { open: (payload: LightboxPayload) => void };

const noop = () => {};

const LightboxContext = createContext<LightboxContextValue>({ open: noop });

/**
 * Access the app-level lightbox. Call `open(...)` with an image, side-by-side,
 * or slider payload to show a zoomable full-screen preview of the current view.
 */
export default function useLightbox(): LightboxContextValue {
  return useContext(LightboxContext);
}

export { LightboxContext };
