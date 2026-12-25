'use client';

import { useSiteConfig } from '@/lib/providers/SiteConfigProvider';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { awaySentence } from './awayText';

// ─────────────────────────────────────────────────────────────────────────────
// Site-wide vacation notice (Settings → Away mode), above the usual top bar.
// Not dismissible on purpose: it is the one thing a customer must know before
// writing in. Slim, black-and-white, one line on desktop.
//
// It also hides the Crisp chat bubble while away. $crisp is a command queue
// (layout.jsx creates it before the script loads), so the push works even if
// Crisp has not finished loading yet.
// ─────────────────────────────────────────────────────────────────────────────

export default function AwayNotice() {
  const { awayMode } = useSiteConfig();
  const pathname = usePathname() || '';
  const onAdmin = pathname.startsWith('/admin');

  useEffect(() => {
    if (!awayMode || typeof window === 'undefined') return;
    window.$crisp = window.$crisp || [];
    window.$crisp.push(['do', 'chat:hide']);
  }, [awayMode]);

  if (!awayMode || onAdmin) return null;

  return (
    <div
      role='status'
      className='border-b border-gray-200 bg-gray-50 px-4 py-2 text-center text-xs text-gray-800 sm:text-sm'
    >
      <span className='mr-1' aria-hidden>
        ✈
      </span>
      <span className='font-semibold'>{awaySentence(awayMode)}</span>{' '}
      <span className='text-gray-600'>
        Downloads and subscriptions keep working as normal.
        {awayMode.message ? ` ${awayMode.message}` : ''}
      </span>
    </div>
  );
}

/** Boxed note for the contact, custom-order and payment-help pages. */
export function AwayPageNote({ extra }) {
  const { awayMode } = useSiteConfig();
  if (!awayMode) return null;
  return (
    <div className='mb-6 rounded-xl border border-gray-900 bg-white p-4 text-sm text-gray-800'>
      <p className='font-semibold'>{awaySentence(awayMode)}</p>
      {extra && <p className='mt-1 text-gray-600'>{extra}</p>}
      {awayMode.message && <p className='mt-1 text-gray-600'>{awayMode.message}</p>}
    </div>
  );
}
