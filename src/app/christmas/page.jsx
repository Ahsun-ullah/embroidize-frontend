import ChristmasLanding, { loadChristmas } from '@/features/christmas/ChristmasLanding';
import { getSiteConfig } from '@/lib/apis/public/siteConfig';
import { usd } from '@/lib/offers/format';
import './christmas.css';

// Per request: the day's design, the countdown clock and the price change by
// the hour, and prices are never cached (same rule as every offer page).
export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const [{ offer }, site] = await Promise.all([loadChristmas(), getSiteConfig().catch(() => ({}))]);
  const n = Number(site.totalDesigns) >= 1000 ? `${(Math.floor(site.totalDesigns / 1000) * 1000).toLocaleString('en-US')}+ designs` : 'every design';
  const open =
    !!offer && (offer.phase === 'public' || offer.phase === 'early') && new Date(offer.endsAt).getTime() > Date.now();
  const price = open ? usd(offer.offerPriceCents) : null;
  const title = price
    ? `Free Christmas Embroidery Design Every Day + Pro for ${price} | Embroidize`
    : 'Free Christmas Embroidery Designs: Countdown to Christmas | Embroidize';
  const description = price
    ? `A free machine embroidery design every day until Christmas, plus ${n} in every category for a whole year. Christmas price ${price}.`
    : `Free Christmas machine embroidery designs from our Countdown to Christmas, plus ${n} in every category with Embroidize Pro.`;
  return {
    // Absolute: the root layout's title template would append the brand twice.
    title: { absolute: title },
    description,
    alternates: { canonical: '/christmas' },
    openGraph: { title, description, url: '/christmas', type: 'website' },
    robots: { index: true, follow: true },
  };
}

export default function ChristmasPage() {
  return <ChristmasLanding />;
}
