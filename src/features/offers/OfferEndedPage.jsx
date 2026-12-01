import { endsLong, isOfferOpen } from '@/lib/offers/format';
import { offerVars } from '@/lib/offers/theme';
import { ArrowRight, Crown, Home, Sparkles } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

/**
 * What an offer's landing page shows once the offer is over. The address keeps
 * working (old ads, emails and social posts still point at it) — it answers
 * "this offer has ended" instead of a 404 or a silent redirect, and offers the
 * way on: Home, Pricing, and — if another campaign is running right now — that
 * campaign.
 */
export default function OfferEndedPage({ offer, current }) {
  const next = current && current.slug !== offer.slug && isOfferOpen(current) ? current : null;
  const btn =
    'inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-[15px] font-bold transition';

  return (
    <div className='min-h-screen bg-[#f4f4f4]'>
      <header className='border-b border-[#EFE7EC] bg-white'>
        <div className='mx-auto flex max-w-[1180px] items-center justify-between px-4 py-3'>
          <Link href='/' aria-label='Embroidize home'>
            <Image src='/logo-black.png' alt='Embroidize' width={110} height={44} priority />
          </Link>
        </div>
      </header>

      <main className='mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center sm:py-24'>
        <div className='w-full rounded-3xl bg-white p-8 shadow-xl shadow-black/5 ring-1 ring-black/5 sm:p-12'>
          <span className='inline-flex items-center gap-2 rounded-full bg-neutral-100 px-4 py-1.5 text-sm font-semibold text-neutral-700'>
            Offer ended
          </span>
          <h1 className='mt-5 text-3xl font-extrabold leading-tight tracking-tight text-neutral-900 sm:text-4xl'>
            The {offer.name} has ended
          </h1>
          <p className='mt-4 text-base text-neutral-500'>
            This offer ran until {endsLong(offer)}. Thank you to everyone who joined! You can still get
            every premium design with one of our regular plans.
          </p>

          {next && (
            <Link
              href={next.landingPath}
              prefetch={false}
              className={`${btn} o-btn mt-8 w-full`}
              style={offerVars(next)}
            >
              <Sparkles className='h-4 w-4' aria-hidden />
              See the {next.name}
              <ArrowRight className='h-4 w-4' aria-hidden />
            </Link>
          )}

          <div className={`${next ? 'mt-3' : 'mt-8'} flex flex-col gap-3 sm:flex-row`}>
            <Link href='/subscriptions' className={`${btn} flex-1 bg-neutral-900 text-white hover:bg-black`}>
              <Crown className='h-4 w-4' aria-hidden />
              See pricing
            </Link>
            <Link
              href='/'
              className={`${btn} flex-1 border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50`}
            >
              <Home className='h-4 w-4' aria-hidden />
              Go to home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
