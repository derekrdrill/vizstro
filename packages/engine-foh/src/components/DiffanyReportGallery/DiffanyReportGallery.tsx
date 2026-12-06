'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import cn from '../../utils/cn';

type DiffanyReportGalleryProps = {
  children: ReactNode;
  /**
   * When this changes (e.g. selected filter chips), the gallery soft-dims.
   * Search typing should keep a stable key so keystrokes stay instant.
   */
  transitionKey: string;
};

// Quick blink, not a dissolve — just enough to mask the content swap.
const FADE_MS = 70;

/**
 * Softens abrupt filter swaps with a short opacity dip (not a full fade-out).
 * Honors prefers-reduced-motion. Search-only updates pass through instantly.
 */
export default function DiffanyReportGallery({
  children,
  transitionKey,
}: DiffanyReportGalleryProps) {
  const [displayed, setDisplayed] = useState(children);
  const [key, setKey] = useState(transitionKey);
  const [isSettled, setIsSettled] = useState(true);
  const childrenRef = useRef(children);
  childrenRef.current = children;

  useEffect(() => {
    if (transitionKey === key) {
      setDisplayed(children);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayed(childrenRef.current);
      setKey(transitionKey);
      setIsSettled(true);
      return;
    }

    setIsSettled(false);
    const timer = window.setTimeout(() => {
      setDisplayed(childrenRef.current);
      setKey(transitionKey);
      requestAnimationFrame(() => setIsSettled(true));
    }, FADE_MS);

    return () => window.clearTimeout(timer);
  }, [children, key, transitionKey]);

  return (
    <div
      className={cn('gallery-fade', { 'gallery-fade-dimmed': !isSettled })}
      style={{ ['--gallery-fade-ms' as string]: `${FADE_MS}ms` }}
    >
      {displayed}
    </div>
  );
}
