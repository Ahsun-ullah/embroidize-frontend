'use client';

import { ChevronDown } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import {
  PER_PAGE_COOKIE,
  PER_PAGE_OPTIONS,
  pageForNewSize,
} from '@/lib/perPage';

/**
 * "Show 20 / 40 / 60 / 100" menu. Saves the choice in a cookie the server pages
 * read (see lib/perPage.server.js), so it sticks across visits and across every
 * listing, and moves to whichever page still shows the design the customer was
 * looking at, instead of throwing them back to page 1.
 */
export default function PerPageSelect({ perPage, className = '' }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const onChange = (e) => {
    const next = parseInt(e.target.value, 10);
    if (!next || next === perPage) return;

    document.cookie = `${PER_PAGE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;

    const params = new URLSearchParams(searchParams.toString());
    const page = parseInt(params.get('page') || '1', 10) || 1;
    const newPage = pageForNewSize(page, perPage, next);

    // The cookie is now the source of truth; a ?limit= left in the URL would
    // override it.
    params.delete('limit');
    if (newPage <= 1) params.delete('page');
    else params.set('page', String(newPage));

    const qs = params.toString();
    const href = qs ? `${pathname}?${qs}` : pathname;
    const current = searchParams.toString()
      ? `${pathname}?${searchParams.toString()}`
      : pathname;

    startTransition(() => {
      // Same URL (e.g. page 1 with no params): only the cookie changed, so
      // the server page has to be re-run explicitly.
      if (href === current) router.refresh();
      else router.push(href, { scroll: false });
    });
  };

  return (
    <label
      className={`relative flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 transition-colors hover:border-gray-400 ${
        isPending ? 'opacity-60' : ''
      } ${className}`}
    >
      <span className='shrink-0 text-xs font-semibold uppercase tracking-wide'>
        Show
      </span>
      <span className='font-medium'>{perPage}</span>
      <ChevronDown size={14} className='ml-auto shrink-0 text-gray-300' />
      <select
        aria-label='Designs per page'
        value={perPage}
        onChange={onChange}
        disabled={isPending}
        className='absolute inset-0 h-full w-full cursor-pointer opacity-0'
      >
        {PER_PAGE_OPTIONS.map((n) => (
          <option key={n} value={n}>
            {n} per page
          </option>
        ))}
      </select>
    </label>
  );
}
