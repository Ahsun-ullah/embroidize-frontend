/**
 * The account page is ONE page (/user/user-details) with a tab per area.
 * Every link into it goes through accountHref() so the tab names live in one
 * place.
 *
 * The old standalone routes (/user/my-plan, /user/credits, /user/custom-order)
 * still exist as redirects into their tab: emails already sent, the Stripe
 * billing-portal return_url and the Creem credit-pack success_url all point
 * at them, and their query strings (?checkout=success…) are carried over.
 */
export const ACCOUNT_PATH = '/user/user-details';

export const ACCOUNT_TABS = [
  'account',
  'my-plan',
  'credits',
  'custom-orders',
  'downloads',
  'favourites',
];

/** Unknown or missing → 'account'. 'password' was its own tab before it
 *  became a card on My Profile, so old links still land on that card. */
export function normalizeAccountTab(tab) {
  if (tab === 'password') return 'account';
  return ACCOUNT_TABS.includes(tab) ? tab : 'account';
}

/** "/user/user-details?tabName=<tab>" plus any extra query params. */
export function accountHref(tab = 'account', extra = {}) {
  const params = new URLSearchParams({ tabName: normalizeAccountTab(tab) });
  for (const [key, value] of Object.entries(extra)) {
    if (value == null || value === '') continue;
    for (const v of Array.isArray(value) ? value : [value]) {
      params.append(key, String(v));
    }
  }
  return `${ACCOUNT_PATH}?${params.toString()}`;
}

/** For the redirect pages: keep every incoming param except tabName. */
export function accountRedirectHref(tab, searchParams = {}) {
  const { tabName: _ignored, ...rest } = searchParams || {};
  return accountHref(tab, rest);
}
