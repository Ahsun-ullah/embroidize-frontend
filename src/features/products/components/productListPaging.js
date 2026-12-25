// Shared by the server page (reads ?per_page=) and the client grid (offers the
// picker). 100 is the API's hard cap per request (MAX_PUBLIC_PAGE_SIZE).
export const PER_PAGE_OPTIONS = [10, 20, 50, 100];
export const DEFAULT_PER_PAGE = 10;

// The publishing endpoint refuses more than this many ids per call.
export const PUBLISH_BATCH = 500;

// "Select all matching" stops here: past this the admin should narrow the
// filter rather than fire one bulk action at most of the catalogue.
export const MAX_SELECT_ALL = 5000;

// Where the edit form sends the admin back to: the same filters and page,
// scrolled to the card they edited. Only a query string is accepted, so a
// crafted ?returnTo= can never point the redirect at another path or site.
export function productsListHref(returnTo, productId) {
  const qs = new URLSearchParams(returnTo || '').toString();
  const hash = productId ? `#p-${productId}` : '';
  return `/admin/all-products${qs ? `?${qs}` : ''}${hash}`;
}
