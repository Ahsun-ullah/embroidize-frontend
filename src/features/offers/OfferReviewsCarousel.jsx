'use client';

import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';

const AUTO_MS = 5000;

function ReviewCard({ r }) {
  const name = r.author?.name || 'Customer';
  const shot = r.images?.[0]?.url;
  return (
    <article className='h-full overflow-hidden rounded-2xl border border-[#EFE7EC] bg-white'>
      {shot && (
        <div className='ol-tint relative aspect-[4/3]'>
          <Image src={shot} alt={`Stitched by ${name}`} fill sizes='(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw' className='object-cover' />
        </div>
      )}
      <div className='p-5'>
        <div className='flex text-[#E8A82A]' aria-label={`${Math.round(r.rating || 0)} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} className={`h-4 w-4 ${n <= Math.round(r.rating || 0) ? 'fill-current' : 'opacity-30'}`} />
          ))}
        </div>
        <p className='mt-3 line-clamp-4 text-[14px] text-[#3F4350]'>{r.reviewText}</p>
        <div className='mt-4 flex items-center gap-3'>
          <span className='flex h-8 w-8 items-center justify-center overflow-hidden rounded-full ol-tint-strong ol-ink text-xs font-bold'>
            {r.author?.profile_image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.author.profile_image} alt='' className='h-full w-full object-cover' />
            ) : (
              name.slice(0, 1).toUpperCase()
            )}
          </span>
          <div>
            <p className='text-[13px] font-semibold text-[#0B0F1E]'>{name}</p>
            {r.isVerifiedDownload && <p className='text-[12px]'>Verified download</p>}
          </div>
        </div>
      </div>
    </article>
  );
}

/**
 * Offer-page reviews. Up to 3 reviews sit still in a grid; more than that
 * become a carousel that moves one card every 5 s, wraps at the end, and
 * stops while the visitor hovers, focuses or touches it (and entirely for
 * people who ask their device for reduced motion). Arrows move it by hand.
 */
export default function OfferReviewsCarousel({ reviews }) {
  const trackRef = useRef(null);
  const [paused, setPaused] = useState(false);
  const rotating = reviews.length > 3;

  const step = useCallback((dir) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.firstElementChild;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const width = (card?.getBoundingClientRect().width || el.clientWidth) + gap;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    const atStart = el.scrollLeft <= 4;
    if (dir > 0 && atEnd) el.scrollTo({ left: 0, behavior: 'smooth' });
    else if (dir < 0 && atStart) el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
    else el.scrollBy({ left: dir * width, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (!rotating || paused) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') step(1);
    }, AUTO_MS);
    return () => clearInterval(id);
  }, [rotating, paused, step]);

  if (!rotating) {
    // 1 card centred, 2 in a pair, 3 in a row.
    const grid =
      reviews.length === 1 ? 'mx-auto max-w-[420px]' : reviews.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3';
    return (
      <div className={`mt-8 grid gap-5 ${grid}`}>
        {reviews.map((r) => (
          <ReviewCard key={r._id} r={r} />
        ))}
      </div>
    );
  }

  return (
    <div
      className='relative mt-8'
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <div
        ref={trackRef}
        className='flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
        aria-roledescription='carousel'
        aria-label='Customer reviews'
      >
        {reviews.map((r) => (
          <div
            key={r._id}
            className='w-[85%] shrink-0 snap-start sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]'
          >
            <ReviewCard r={r} />
          </div>
        ))}
      </div>
      <div className='mt-5 flex justify-center gap-3'>
        <button
          type='button'
          onClick={() => step(-1)}
          aria-label='Previous reviews'
          className='flex h-10 w-10 items-center justify-center rounded-full border border-[#EFE7EC] bg-white text-[#0B0F1E] shadow-sm hover:bg-[#FAF7F8]'
        >
          <ChevronLeft className='h-5 w-5' aria-hidden />
        </button>
        <button
          type='button'
          onClick={() => step(1)}
          aria-label='Next reviews'
          className='flex h-10 w-10 items-center justify-center rounded-full border border-[#EFE7EC] bg-white text-[#0B0F1E] shadow-sm hover:bg-[#FAF7F8]'
        >
          <ChevronRight className='h-5 w-5' aria-hidden />
        </button>
      </div>
    </div>
  );
}
