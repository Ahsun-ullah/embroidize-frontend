'use client';

import OfferCta from '@/components/Common/Offer/OfferCta';
import { useCurrentOffer } from '@/lib/hooks/useCurrentOffer';
import { endsLabel, offerAside, offerLine, usd } from '@/lib/offers/format';
import { offerSurfaceStyle } from '@/lib/offers/theme';
import { useSiteConfig } from '@/lib/providers/SiteConfigProvider';
import { ArrowRight, BadgeCheck, Clock, Download, Gift } from 'lucide-react';
import { OfferCountdownText } from './OfferCountdown';
import { useOfferAudience } from './useOfferAudience';

/**
 * The card on the right of the homepage hero. While an offer runs (Admin →
 * Offers & Campaigns, placement "Homepage hero") it becomes that offer's card,
 * in the offer's own Look; otherwise it shows `children` — the normal
 * membership card. Every figure comes from the offer, so the next campaign
 * fills this card with its own price, credits and deadline with no code edit.
 */
export default function OfferHeroCard({ children }) {
  const offer = useCurrentOffer('homeHero');
  const audience = useOfferAudience(offer);
  const { creditPacks } = useSiteConfig();

  if (!offer || !audience.ready || !audience.canBuy) return children;

  const aside = offerAside(offer, creditPacks);
  const perks = [
    { icon: Download, text: 'Full premium library' },
    { icon: BadgeCheck, text: 'All machine formats included' },
    offer.bonusCredits > 0
      ? { icon: Gift, text: `${offer.bonusCredits} bonus credits${aside.includes('value') ? ` ${aside}` : ''}` }
      : null,
  ].filter(Boolean);

  return (
    <div className='relative w-full lg:w-1/2 flex justify-center lg:justify-end'>
      <div
        className='relative animate-float w-full max-w-md overflow-hidden rounded-3xl p-8 sm:p-12 shadow-xl'
        style={offerSurfaceStyle(offer)}
      >
        <div aria-hidden className='o-rule absolute inset-x-0 top-0 h-1' />
        <span className='o-band inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold'>
          {offer.badge || offer.name}
        </span>

        <h2 className='o-fg mt-5 text-3xl sm:text-4xl font-extrabold leading-[1.1] tracking-tight'>
          {offer.headline || offer.name}
        </h2>

        <p className='mt-4 flex flex-wrap items-baseline gap-x-2'>
          <span className='o-fg text-4xl font-extrabold tracking-tight'>
            {usd(offer.offerPriceCents)}
          </span>
          <span className='o-fg text-lg font-semibold'>for 1 {offer.plan.billingInterval}</span>
          {offer.savingsCents > 0 && (
            <span className='o-faint text-base line-through'>{usd(offer.regularPriceCents)}</span>
          )}
        </p>
        <p className='o-muted mt-2 text-base'>
          {offerLine(offer)}
          {aside && <span className='o-faint'> {aside}</span>}
        </p>

        <div className='o-ring-soft mt-5 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm'>
          <Clock className='o-accent h-4 w-4' aria-hidden />
          <span className='o-muted'>{endsLabel(offer)} · ends in</span>
          <OfferCountdownText endsAt={offer.endsAt} className='o-accent font-bold' />
        </div>

        <ul className='mt-7 space-y-4'>
          {perks.map(({ icon: Icon, text }) => (
            <li key={text} className='flex items-center gap-3'>
              <span className='o-ring-soft flex h-10 w-10 shrink-0 items-center justify-center rounded-full'>
                <Icon className='o-accent h-5 w-5' aria-hidden />
              </span>
              <p className='o-fg font-semibold'>{text}</p>
            </li>
          ))}
        </ul>

        <OfferCta
          offer={offer}
          slot='homeCard'
          className='o-btn group mt-8 inline-flex w-full items-center justify-between gap-4 rounded-full py-4 px-7 text-base font-bold'
        >
          {offer.ctaLabel || `Get the ${offer.name}`}
          <ArrowRight className='h-5 w-5 transition-transform group-hover:translate-x-0.5' aria-hidden />
        </OfferCta>
      </div>
    </div>
  );
}
