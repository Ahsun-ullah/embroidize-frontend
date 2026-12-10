'use client';

import { ArrowRight, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import Link, { useLinkStatus } from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';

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

// Shared by numbers, arrows and the ellipsis so every cell lines up. Slightly
// smaller on phones so prev + 7 numbers + next fits a 360px screen.
const CELL =
  'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm sm:h-9 sm:min-w-9';
const LINK = `${CELL} text-gray-700 transition-colors hover:bg-gray-100 hover:text-black`;
const CARD = 'rounded-xl border border-gray-200 bg-white p-1 shadow-sm';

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
  const inputRef = useRef(null);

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
    const raw = parseInt(jumpValue, 10);
    // Empty box: point the customer at it rather than doing nothing silently.
    if (!raw) {
      inputRef.current?.focus();
      return;
    }
    const n = Math.min(Math.max(1, raw), totalPages);
    setJumpValue('');
    if (n === currentPage) return;
    startTransition(() => router.push(hrefFor(n)));
  };

  const arrow = (n, rel, label, Icon, text, iconFirst) => {
    const content = (
      <>
        {iconFirst && <Icon size={16} />}
        <span className='hidden sm:inline'>{text}</span>
        {!iconFirst && <Icon size={16} />}
      </>
    );
    const cls = `${CELL} gap-1 sm:px-3`;
    return n < 1 || n > totalPages ? (
      <span aria-hidden='true' className={`${cls} text-gray-300`}>
        {content}
      </span>
    ) : (
      <Link
        href={hrefFor(n)}
        prefetch={false}
        rel={rel}
        aria-label={label}
        className={`${cls} font-medium text-gray-900 transition-colors hover:bg-gray-100`}
      >
        <LinkLabel>{content}</LinkLabel>
      </Link>
    );
  };

  return (
    <nav
      aria-label='Pagination'
      className='mt-4 flex flex-wrap items-center justify-center gap-3'
    >
      <ul className={`flex items-center gap-0.5 sm:gap-1 ${CARD}`}>
        <li>
          {arrow(
            currentPage - 1,
            'prev',
            'Previous page',
            ChevronLeft,
            'Previous',
            true,
          )}
        </li>
        {pageItems(currentPage, totalPages).map((item) =>
          typeof item === 'string' ? (
            <li
              key={item}
              aria-hidden='true'
              className={`${CELL} px-1 text-gray-400`}
            >
              …
            </li>
          ) : (
            <li key={item}>
              {item === currentPage ? (
                <span
                  aria-current='page'
                  className={`${CELL} bg-black font-semibold text-white`}
                >
                  {item.toLocaleString()}
                </span>
              ) : (
                <Link
                  href={hrefFor(item)}
                  prefetch={false}
                  aria-label={`Page ${item}`}
                  className={LINK}
                >
                  <LinkLabel>{item.toLocaleString()}</LinkLabel>
                </Link>
              )}
            </li>
          ),
        )}
        <li>
          {arrow(
            currentPage + 1,
            'next',
            'Next page',
            ChevronRight,
            'Next',
            false,
          )}
        </li>
      </ul>

      {totalPages >= JUMP_MIN_PAGES && (
        <form
          onSubmit={onJump}
          className={`flex items-center gap-2 pl-3 text-sm text-gray-600 ${CARD}`}
        >
          <label htmlFor='jump-to-page'>Page</label>
          <input
            ref={inputRef}
            id='jump-to-page'
            type='number'
            inputMode='numeric'
            min={1}
            max={totalPages}
            value={jumpValue}
            onChange={(e) => setJumpValue(e.target.value)}
            placeholder={currentPage.toLocaleString()}
            disabled={isPending}
            aria-label={`Go to page, 1 to ${totalPages}`}
            className='h-8 w-14 rounded-lg border border-gray-300 bg-white text-center font-medium text-gray-900 placeholder:text-gray-900 focus:border-black focus:outline-none focus:placeholder:text-gray-300 sm:h-9 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
          />
          <span className='whitespace-nowrap'>
            of {totalPages.toLocaleString()}
          </span>
          <button
            type='submit'
            disabled={isPending}
            aria-label='Go to page'
            title='Go to page'
            className='flex h-8 w-8 items-center justify-center rounded-lg bg-black text-white transition-opacity hover:opacity-85 sm:h-9 sm:w-9'
          >
            {isPending ? (
              <Loader2 size={15} className='animate-spin' />
            ) : (
              <ArrowRight size={15} />
            )}
          </button>
        </form>
      )}
    </nav>
  );
};

export default Pagination;
