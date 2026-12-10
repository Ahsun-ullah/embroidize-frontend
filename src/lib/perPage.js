// "Designs per page" for the public listings. Shared by the server pages (which
// read the visitor's saved choice) and the menu that sets it.
//
// The choice lives in a cookie rather than the URL so listing URLs stay clean
// and identical for everyone (one canonical URL per page, no ?limit= copies)
// while the customer still only has to pick once. A ?limit= in the URL still
// wins when present, so a shared link shows what the sender saw.

export const PER_PAGE_OPTIONS = [20, 40, 60, 100];
export const DEFAULT_PER_PAGE = 20;
export const PER_PAGE_COOKIE = 'emb_per_page';

// Only the menu's own sizes are honoured — the API caps at 100 anyway, and odd
// values like ?limit=7 would just create pages no one else can land on.
export function parsePerPage(value) {
  const n = parseInt(value, 10);
  return PER_PAGE_OPTIONS.includes(n) ? n : null;
}

// Changing the page size keeps the customer at the same place in the list:
// the first design they were looking at stays on screen. Page 51 at 20 per
// page shows designs 1001–1020, which is page 11 at 100 per page.
export function pageForNewSize(page, oldSize, newSize) {
  const firstIndex = (Math.max(1, page) - 1) * oldSize;
  return Math.floor(firstIndex / newSize) + 1;
}
