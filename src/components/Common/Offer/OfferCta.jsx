'use client';

import { offerTarget } from '@/lib/offers/links';
import Link from 'next/link';
import OfferCheckoutButton from './OfferCheckoutButton';

/**
 * An offer banner's button. Goes wherever the admin chose for this banner
 * (`slot`) — the offer page, straight to checkout, the pricing page, or a
 * custom link — so no banner hard-codes its destination.
 */
export default function OfferCta({ offer, slot, source, className, style, onClick, children }) {
  const target = offerTarget(offer, slot);
  if (target.kind === 'checkout') {
    return (
      <OfferCheckoutButton offer={offer} source={source || `offer_${slot}`} className={className} style={style}>
        {children}
      </OfferCheckoutButton>
    );
  }
  return (
    <Link href={target.href} prefetch={false} className={className} style={style} onClick={onClick}>
      {children}
    </Link>
  );
}
