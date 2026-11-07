'use client';

import { useCallback, useState } from 'react';
import { LightboxContext, type LightboxPayload } from '../../hooks/useLightbox';
import DiffanyReportLightbox from '../DiffanyReportLightbox/DiffanyReportLightbox';

type DiffanyLightboxProviderProps = {
  children: React.ReactNode;
};

/**
 * App-level lightbox host: exposes `open()` via context and renders the
 * zoomable overlay for image, side-by-side, or slider payloads.
 */
export default function DiffanyLightboxProvider({ children }: DiffanyLightboxProviderProps) {
  const [payload, setPayload] = useState<LightboxPayload | null>(null);

  const open = useCallback((next: LightboxPayload) => setPayload(next), []);
  const close = useCallback(() => setPayload(null), []);

  return (
    <LightboxContext.Provider value={{ open }}>
      {children}
      {payload && <DiffanyReportLightbox onClose={close} payload={payload} />}
    </LightboxContext.Provider>
  );
}
