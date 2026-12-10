'use client';

import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import Link, { useLinkStatus } from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';

// Below this many pages every number is already a click away, so the
// "Go to page" box would just be noise.
const JUMP_MIN_PAGES = 8;

// Numbers shown either side of the current page.
const SIBLINGS = 1;

/**
 * 1 … 49 50 51 … 863. Boundary pages are always shown; a gap of exactly one
 * page shows that page instead of an ellipsis that would hide just one number.
 */
function pageItems(current, total) {
  const start = Math.max(2, current - SIBLINGS);
  const end = Math.min(total - 1, current + SIBLINGS);
  const items = [1];
  if (start === 3) items.push(2);
  else if (start > 3) items.push('gap-start');
  for (let n = start; n <= end; n++) items.push(n);
  if (end === total - 2) items.push(total - 1);
  else if (end < total - 2) items.push('gap-end');
  if (total > 1) items.push(total);
  return items;
}

const BOX =
  'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm font-medium sm:h-9 sm:min-w-9';

// Must render inside the <Link> it reports on.
function LinkLabel({ children }) {
  const { pending } = useLinkStatus();
  return pending ? (
    <Loader2 size={14} className='animate-spin' aria-label='Loading' />
  ) : (
    children
  );
}

/**
 * Page numbers are real <a href> links, so search engines can follow them to
 * page 2 and beyond and customers can open a page in a new tab. Whatever is in
 * the URL (filters, sort, ?limit=) is carried over; only `page` changes.
 */
const Pagination = ({ totalPages }) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [jumpValue, setJumpValue] = useState('');

  if (totalPages <= 1) return null;

  const currentPage = Math.min(
    Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1),
    totalPages,
  );

  const hrefFor = (n) => {
    const params = new URLSearchParams(searchParams.toString());
    // Page 1 is the default — keep it out of the URL so the clean URL stays
    // the canonical one (no ?page=1 duplicate).
    if (n <= 1) params.delete('page');
    else params.set('page', String(n));
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  const onJump = (e) => {
    e.preventDefault();
    const n = Math.min(Math.max(1, parseInt(jumpValue, 10) || 0), totalPages);
    setJumpValue('');
    if (!n || n === currentPage) return;
    startTransition(() => router.push(hrefFor(n)));
  };

  const arrow = (n, rel, label, Icon) =>
    n < 1 || n > totalPages ? (
      <span
        aria-hidden='true'
        className={`${BOX} border border-gray-200 bg-white text-gray-300`}
      >
        <Icon size={16} />
      </span>
    ) : (
      <Link
        href={hrefFor(n)}
        prefetch={false}
        rel={rel}
        aria-label={label}
        className={`${BOX} border border-gray-300 bg-white text-gray-900 transition-colors hover:border-black`}
      >
        <LinkLabel>
          <Icon size={16} />
        </LinkLabel>
      </Link>
    );

  return (
    <nav
      aria-label='Pagination'
      className='flex flex-col items-center gap-3 mt-4'
    >
      <ul className='flex flex-wrap items-center justify-center gap-1'>
        <li>{arrow(currentPage - 1, 'prev', 'Previous page', ChevronLeft)}</li>
        {pageItems(currentPage, totalPages).map((item) =>
          typeof item === 'string' ? (
            <li
              key={item}
              aria-hidden='true'
              className={`${BOX} text-gray-400`}
            >
              …
            </li>
          ) : (
            <li key={item}>
              {item === currentPage ? (
                <span
                  aria-current='page'
                  className={`${BOX} bg-black text-white`}
                >
                  {item.toLocaleString()}
                </span>
              ) : (
                <Link
                  href={hrefFor(item)}
                  prefetch={false}
                  aria-label={`Page ${item}`}
                  className={`${BOX} border border-gray-300 bg-white text-gray-900 transition-colors hover:border-black`}
                >
                  <LinkLabel>{item.toLocaleString()}</LinkLabel>
                </Link>
              )}
            </li>
          ),
        )}
        <li>{arrow(currentPage + 1, 'next', 'Next page', ChevronRight)}</li>
      </ul>

      {totalPages >= JUMP_MIN_PAGES && (
        <form
          onSubmit={onJump}
          className='flex flex-wrap items-center justify-center gap-2 text-sm text-gray-600'
        >
          <span>
            Page {currentPage.toLocaleString()} of {totalPages.toLocaleString()}
          </span>
          <span className='text-gray-300'>·</span>
          <label htmlFor='jump-to-page'>Go to page</label>
          <input
            id='jump-to-page'
            type='number'
            inputMode='numeric'
            min={1}
            max={totalPages}
            value={jumpValue}
            onChange={(e) => setJumpValue(e.target.value)}
            placeholder={String(currentPage)}
            disabled={isPending}
            className='w-20 rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-center text-gray-900 focus:border-black focus:outline-none'
          />
          <button
            type='submit'
            disabled={isPending || !jumpValue}
            className='flex items-center gap-1.5 rounded-lg bg-black px-3 py-1.5 font-medium text-white transition-opacity hover:opacity-85 disabled:opacity-40'
          >
            {isPending && <Loader2 size={14} className='animate-spin' />}
            Go
          </button>
        </form>
      )}
    </nav>
  );
};

export default Pagination;
