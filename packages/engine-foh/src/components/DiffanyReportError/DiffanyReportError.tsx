'use client';

import { useState } from 'react';

const COPY_RESET_MS = 2000;

type DiffanyReportErrorProps = {
  label: string;
  message: string;
};

/**
 * Shown in place of the image stage when a story failed without usable media
 * (infra error: timeout, crash, element not visible). Keeps the same card
 * chrome but gives a readable, copyable error instead of empty compare toggles.
 * New / removed / changed stories are never routed here.
 */
export default function DiffanyReportError({ label, message }: DiffanyReportErrorProps) {
  const [copied, setCopied] = useState(false);

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), COPY_RESET_MS);
    } catch {
      // Clipboard can be unavailable (insecure context); fail quietly.
    }
  };

  return (
    <div className='diff-error' role='alert'>
      <div className='diff-error-head'>
        <span className='diff-error-title'>Could not compare {label}</span>
        <button
          aria-label={`Copy full error for ${label}`}
          className='diff-error-copy'
          onClick={copyMessage}
          type='button'
        >
          {copied ? 'Copied' : 'Copy error'}
        </button>
      </div>
      <pre className='diff-error-body'>{message}</pre>
    </div>
  );
}
