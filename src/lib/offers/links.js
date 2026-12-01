// Where an offer banner's button goes — chosen per banner in Admin → Offers
// ("Button goes to"). The backend fills every slot (admin choice, else the
// recommended default); the defaults here only cover an older backend.
//
//   landing  → the offer's own page (/black-friday, /offers/<slug>)
//   checkout → straight to Creem payment at the offer price
//   pricing  → /subscriptions
//   custom   → an admin-typed site path (/…) or https:// address

export const OFFER_LINK_DEFAULTS = {
  topBar: 'landing',
  homeHero: 'landing',
  homeCard: 'landing',
  productPriceBox: 'landing',
  exitPopup: 'landing',
  mobileBar: 'landing',
  dashboardBanner: 'landing',
  pricingCard: 'checkout',
  limitPopup: 'checkout',
  landingPage: 'checkout',
};

const SAFE_URL = /^(\/(?!\/)\S*|https:\/\/[^\s/]+\.\S+)$/i;

/** { kind: 'checkout' } or { kind: 'link', href, external }. */
export function offerTarget(offer, slot) {
  const chosen = offer?.links?.[slot];
  const type = chosen?.type || OFFER_LINK_DEFAULTS[slot] || 'landing';
  if (type === 'checkout') return { kind: 'checkout' };
  if (type === 'pricing') return { kind: 'link', href: '/subscriptions', external: false };
  if (type === 'custom' && chosen?.url && SAFE_URL.test(chosen.url)) {
    return { kind: 'link', href: chosen.url, external: chosen.url.startsWith('https://') };
  }
  return { kind: 'link', href: offer?.landingPath || '/subscriptions', external: false };
}
