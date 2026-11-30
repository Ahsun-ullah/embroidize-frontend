import { getSiteConfig } from '@/lib/apis/public/siteConfig';
import { countClaim } from '@/lib/utils/countClaim';
import { cache } from 'react';

// One site-config request per page view, however many counts the page shows.
const getDesignClaim = cache(async () =>
  countClaim((await getSiteConfig()).totalDesigns),
);

/**
 * The live published-design count ("20,000+"), rounded down so it is always
 * true. Replaces the "18,000+" that used to be typed into the landing pages.
 * Renders `fallback` (number-free wording) when the count is unknown.
 * Async server component: wrap it in <Suspense fallback={fallback}> so it
 * never holds up the text around it.
 */
export default async function LiveDesignCount({ fallback = 'Thousands of' }) {
  return (await getDesignClaim()) ?? fallback;
}
