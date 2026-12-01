'use client';

import { OFFER_LINK_DEFAULTS } from '@/lib/offers/links';

// Every button the offer puts on the site, in the order a visitor meets them.
export const LINK_SLOTS = [
  { key: 'topBar', label: 'Top bar' },
  { key: 'homeCard', label: 'Homepage hero card' },
  { key: 'homeHero', label: 'Homepage countdown banner' },
  { key: 'productPriceBox', label: 'Design page price box' },
  { key: 'pricingCard', label: 'Pricing page card' },
  { key: 'limitPopup', label: 'Download-limit pop-up' },
  { key: 'exitPopup', label: 'Exit pop-up' },
  { key: 'mobileBar', label: 'Mobile sticky bar' },
  { key: 'dashboardBanner', label: 'Account banner' },
  { key: 'landingPage', label: 'Offer page buttons' },
];

const CHOICES = [
  { value: 'landing', label: 'Offer page' },
  { value: 'checkout', label: 'Checkout (pay now)' },
  { value: 'pricing', label: 'Pricing page' },
  { value: 'custom', label: 'Other link…' },
];

const SAFE_URL = /^(\/(?!\/)\S*|https:\/\/[^\s/]+\.\S+)$/i;

export const defaultLinks = () =>
  Object.fromEntries(LINK_SLOTS.map((s) => [s.key, { type: OFFER_LINK_DEFAULTS[s.key], url: '' }]));

/** The form's links from a saved offer: saved choice, else the recommended default. */
export function linksFromOffer(o) {
  const base = defaultLinks();
  for (const s of LINK_SLOTS) {
    const l = o?.links?.[s.key];
    if (l?.type) base[s.key] = { type: l.type, url: l.url || '' };
  }
  return base;
}

/** First problem with the custom links, or '' when all are fine. */
export function linksError(links) {
  for (const s of LINK_SLOTS) {
    const l = links?.[s.key];
    if (l?.type === 'custom' && !SAFE_URL.test((l.url || '').trim())) {
      return `${s.label}: the link must start with / (a page on the site) or https://`;
    }
  }
  return '';
}

/**
 * Admin → Offers: where each banner's button goes. Starts on the recommended
 * choice for every banner; "Reset to recommended" puts them all back.
 */
export default function OfferLinksEditor({ links, onChange }) {
  const setSlot = (key, patch) => onChange({ ...links, [key]: { ...links[key], ...patch } });
  const isDefault = LINK_SLOTS.every(
    (s) => links?.[s.key]?.type === OFFER_LINK_DEFAULTS[s.key]
  );

  return (
    <div>
      <div className='mb-2 flex items-center justify-between gap-2'>
        <h3 className='text-sm font-semibold'>Button goes to</h3>
        {!isDefault && (
          <button
            type='button'
            onClick={() => onChange(defaultLinks())}
            className='text-xs font-semibold text-gray-600 underline underline-offset-2 hover:text-black'
          >
            Reset to recommended
          </button>
        )}
      </div>
      <div className='space-y-2'>
        {LINK_SLOTS.map((s) => {
          const l = links?.[s.key] || { type: OFFER_LINK_DEFAULTS[s.key], url: '' };
          const recommended = OFFER_LINK_DEFAULTS[s.key] === l.type;
          const bad = l.type === 'custom' && l.url && !SAFE_URL.test(l.url.trim());
          return (
            <div key={s.key}>
              <label className='block text-xs font-medium text-gray-700'>
                {s.label}
                {recommended && <span className='ml-1 font-normal text-gray-400'>· recommended</span>}
              </label>
              <select
                value={l.type}
                onChange={(e) => setSlot(s.key, { type: e.target.value })}
                className='mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm'
              >
                {CHOICES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                    {c.value === OFFER_LINK_DEFAULTS[s.key] ? ' (recommended)' : ''}
                  </option>
                ))}
              </select>
              {l.type === 'custom' && (
                <input
                  type='text'
                  value={l.url}
                  onChange={(e) => setSlot(s.key, { url: e.target.value })}
                  placeholder='/christmas-designs or https://…'
                  className={`mt-1 w-full rounded-lg border px-2 py-1.5 text-sm ${
                    bad ? 'border-red-400' : 'border-gray-200'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
      <p className='mt-2 text-xs text-gray-500'>
        Checkout sends logged-out visitors to log in first. When the offer ends the banners
        disappear and the offer page says it has ended.
      </p>
    </div>
  );
}
