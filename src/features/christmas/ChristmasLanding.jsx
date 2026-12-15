import OfferCta from '@/components/Common/Offer/OfferCta';
import { inter, poppins } from '@/fonts/landingFonts';
import { getCountdown } from '@/lib/apis/public/countdown';
import { getFeaturedReviews } from '@/lib/apis/public/featuredReviews';
import { getCurrentOffer, getOfferBySlug } from '@/lib/apis/public/offers';
import { getProductFilters, getProducts } from '@/lib/apis/public/products';
import { getSiteConfig } from '@/lib/apis/public/siteConfig';
import { getSubscriptionPlans } from '@/lib/apis/public/subscriptionPlans';
import { OFFER_TIMEZONE, usd } from '@/lib/offers/format';
import { toCdn } from '@/lib/utils/cdnUrl';
import { Download } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { CALENDAR_ICONS, StitchIcon, Tick } from './XmasIcons';
import { FreeDownloadLink, XmasClock, XmasStickyBar } from './XmasClient';

/*
 * /christmas — Countdown to Christmas.
 *
 * Three jobs: today's free design brings people in (sign-ups), the catalogue
 * shows the value (every category, new designs all year), the Christmas price
 * closes the sale.
 *
 * LIVE DATA ONLY. The calendar and each day's design come from Admin →
 * Countdown; the price, end date and plan from the offer that countdown sells
 * (Admin → Offers); design / member / Facebook counts, the free allowance and
 * the daily Pro limit from site-config and the plan; category counts from the
 * catalogue. Whether we can honestly say "new designs every day" is worked out
 * from the newest uploads. Nothing that has a source in the data is typed here.
 *
 * The page stays up after the countdown and the offer end: the calendar shows
 * all designs as "In Pro" and the buttons go to the plans page, so it keeps
 * ranking for next December.
 */

export const COUNTDOWN_SLUG = 'christmas';
const CHRISTMAS_LIST = '/holiday-celebration-embroidery-designs/christmas-embroidery-designs';

// The catalogue's best categories, in the order the brief asked for. Names and
// counts come from the live catalogue; a slug that no longer exists is skipped.
const CATEGORY_CARDS = [
  { sub: 'valentines-day-embroidery-designs' },
  { sub: 'easter-embroidery-designs' },
  { cat: 'animals-wildlife-embroidery-designs' },
  { cat: 'floral-botanical-embroidery-designs' },
  { cat: 'kids-babies-embroidery-designs' },
  { cat: 'family-friendship-embroidery-designs' },
  { cat: 'sports-activities-embroidery-designs' },
  { cat: 'professions-hobbies-embroidery-designs' },
];

// Quick gifts: the first Christmas design matching each word.
const QUICK_GIFTS = [
  ['ornament', 'ornament', 'red'],
  ['stocking', 'stocking', 'red'],
  ['gift', 'gift', 'green'],
  ['mitten', 'mitten', 'blue'],
  ['wreath', 'wreath', 'green'],
  ['heart', 'heart', 'red'],
];

const NOT_XMAS = /christmas|xmas|santa|holiday|snow|reindeer|elf\b/i;

// ── Small helpers ───────────────────────────────────────────────────────────

/** "20,000+" — rounded DOWN so the claim is always true. */
function roundedDown(n, step = 1000) {
  const v = Number(String(n ?? '').replace(/[^\d]/g, ''));
  if (!(v >= step)) return null;
  return `${(Math.floor(v / step) * step).toLocaleString('en-US')}+`;
}

const cleanName = (name = '') => name.replace(/\s+(Machine\s+)?Embroidery\s+Designs?$/i, '').trim();

const etDate = (iso, opts) => new Date(iso).toLocaleDateString('en-US', { timeZone: OFFER_TIMEZONE, ...opts });
const longDay = (dayKey) =>
  new Date(`${dayKey}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });
const dayLabel = (dayKey) =>
  new Date(`${dayKey}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

const imgOf = (p) => toCdn(p?.image?.url || (typeof p?.image === 'string' ? p.image : '') || '');

/** Easter Sunday (Gregorian), as [month, day]. */
function easter(y) {
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  return [Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1];
}

/** The nth Sunday of a month, as a day number. */
function nthSunday(y, month, n) {
  const first = new Date(Date.UTC(y, month - 1, 1)).getUTCDay();
  return 1 + ((7 - first) % 7) + (n - 1) * 7;
}

function seasons(y) {
  const md = (m, d) => new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const [em, ed] = easter(y);
  return [
    ["Valentine's", md(2, 14)],
    ["St. Patrick's", md(3, 17)],
    ['Easter', md(em, ed)],
    ["Mother's Day", md(5, nthSunday(y, 5, 2))],
    ["Father's Day", md(6, nthSunday(y, 6, 3))],
    ['Halloween', md(10, 31)],
    ['Back to Christmas', 'Dec'],
  ];
}

/** Whole weeks from `fromKey` to Feb 14 of year `y`. */
function weeksToValentines(fromKey, y) {
  const days = (Date.UTC(y, 1, 14) - Date.parse(`${fromKey}T00:00:00Z`)) / 86400000;
  return Math.round(days / 7);
}

/**
 * "every day" only when uploads really are daily: at least 5 of the last 7
 * days had a new design. Otherwise "every week" (the brief's fallback).
 */
function uploadCadence(products, todayKey) {
  const since = Date.parse(`${todayKey}T00:00:00Z`) - 7 * 86400000;
  const days = new Set(
    products
      .map((p) => Date.parse(p.createdAt))
      .filter((t) => t >= since)
      .map((t) => new Date(t).toISOString().slice(0, 10)),
  );
  return days.size >= 5 ? 'day' : 'week';
}

async function firstProduct(search, filters, reject = null) {
  try {
    const { products } = await getProducts(search, 1, 8, filters);
    return (products || []).find((p) => !(reject && reject.test(p.name))) || null;
  } catch {
    return null;
  }
}

// ── Page ────────────────────────────────────────────────────────────────────

const isOfferOpen = (offer, now = Date.now()) =>
  !!offer && (offer.phase === 'public' || offer.phase === 'early') && new Date(offer.endsAt).getTime() > now;

/**
 * The countdown's own offer while it is on; once it is over, whatever offer the
 * site is running (the year-end price from Dec 25), so the page keeps selling
 * at the live price without anyone re-linking it at midnight.
 * `priceLabel` names the price in the copy: "Christmas price" for the
 * countdown's own offer, "Year-end price" for a later December one.
 */
export async function loadChristmas() {
  const countdown = await getCountdown(COUNTDOWN_SLUG);
  const linked = countdown?.offerSlug ? await getOfferBySlug(countdown.offerSlug) : null;
  let offer = linked;
  if (!isOfferOpen(linked)) {
    const current = await getCurrentOffer().catch(() => null);
    if (isOfferOpen(current)) offer = current;
    else if (!offer) offer = current;
  }
  const own = !!offer && (!linked || offer.slug === linked.slug);
  const december = new Date().toLocaleString('en-US', { month: 'numeric', timeZone: 'America/New_York' }) === '12';
  const priceLabel = own ? 'Christmas price' : december ? 'Year-end price' : 'Special price';
  return { countdown, offer, offerOpen: isOfferOpen(offer), priceLabel };
}

export default async function ChristmasLanding() {
  const { countdown, offer, offerOpen, priceLabel } = await loadChristmas();

  const [site, plans, filters, newestRes, featured] = await Promise.all([
    getSiteConfig().catch(() => ({})),
    getSubscriptionPlans().catch(() => []),
    getProductFilters('').catch(() => null),
    // 100 newest: enough to see a week of batch uploads (~60 a batch).
    getProducts('', 1, 100, { sort: 'newest' }).catch(() => ({ products: [] })),
    getFeaturedReviews().catch(() => ({ reviews: [] })),
  ]);

  const yearly = plans.find((p) => p.billingInterval === 'year' && p.isActive !== false) || null;
  const regularCents = offer?.regularPriceCents ?? (yearly ? Math.round(Number(yearly.price) * 100) : null);
  const priceCents = offerOpen ? offer.offerPriceCents : regularCents;
  const price = priceCents ? usd(priceCents) : null;
  const regular = regularCents ? usd(regularCents) : null;
  const perMonth = priceCents ? usd(Math.round(priceCents / 12)) : null;
  const daily = offer?.plan?.dailyLimit ?? yearly?.dailyLimit ?? null;
  const planName = (offer?.ctaLabel || '').replace(/^get\s+(the\s+)?/i, '').trim() || 'Christmas Plan';
  const cta = offerOpen ? offer.ctaLabel || `Get the ${planName}` : 'See Pro plans';

  // "December 24", and "at midnight (US Eastern)" when it runs to 11:59 PM ET.
  const last = offer ? new Date(new Date(offer.endsAt).getTime() - 60 * 1000) : null;
  const endDay = last ? etDate(last, { month: 'long', day: 'numeric' }) : null;
  const endYear = last ? etDate(last, { year: 'numeric' }) : null;
  const endTime = last
    ? last.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: OFFER_TIMEZONE })
    : null;
  const endAt = endTime === '11:59 PM' ? 'at midnight (US Eastern)' : `at ${endTime} (US Eastern)`;

  const designs = roundedDown(site.totalDesigns);
  const members = roundedDown(site.totalMembers);
  const fbMembers = roundedDown(site.facebookGroupMembers);
  const freeLimit = site.freeDownloadLimit;

  // ── Calendar ──
  const days = countdown?.days || [];
  const today = days.find((d) => d.state === 'today') || null;
  const total = days.length;
  // No countdown record (or no days) = no calendar: the page still sells the
  // plan and shows the catalogue, with copy that promises no daily design.
  const phase = countdown && total > 0 ? countdown.phase : 'none';
  const shown = today?.product || (phase === 'ended' ? [...days].reverse().find((d) => d.product)?.product : null);
  const todayKey = countdown?.today || new Date().toISOString().slice(0, 10);
  const nextYear = Number((countdown?.endDay || todayKey).slice(0, 4)) + 1;
  const vWeeks = weeksToValentines(todayKey, nextYear);
  const formats = (shown?.available_file_types || []).map((f) => String(f).toUpperCase());
  const formatLine = ['PES', 'DST', 'JEF', 'VP3'].filter((f) => !formats.length || formats.includes(f)).join(', ');

  // ── Categories (live names + counts, one photo each) ──
  const xmasCount = roundedDown(
    (filters?.subCategories || []).find((s) => s.slug === 'christmas-embroidery-designs')?.count,
    100,
  );
  const catById = new Map((filters?.categories || []).map((c) => [String(c._id), c]));
  const catCards = CATEGORY_CARDS.map((c) => {
    if (c.sub) {
      const s = (filters?.subCategories || []).find((x) => x.slug === c.sub);
      const parent = s && catById.get(String(s.category));
      return s && parent ? { key: s.slug, name: cleanName(s.name), count: s.count, href: `/${parent.slug}/${s.slug}`, filter: { sub_category: s.slug } } : null;
    }
    const k = (filters?.categories || []).find((x) => x.slug === c.cat);
    return k ? { key: k.slug, name: cleanName(k.name), count: k.count, href: `/category/${k.slug}`, filter: { category: k.slug } } : null;
  }).filter(Boolean);

  // Each category's most popular design that isn't a Christmas one: this
  // section is about everything BEYOND Christmas.
  const catPhotos = await Promise.all(
    catCards.map((c) => firstProduct('', { ...c.filter, sort: 'popular' }, NOT_XMAS)),
  );

  // ── Newest + quick gifts ──
  const newestAll = newestRes.products || [];
  const cadence = uploadCadence(newestAll, todayKey);
  const newest = newestAll.slice(0, 4);
  // One search per word in parallel, then the first design not already used.
  const giftResults = await Promise.all(
    QUICK_GIFTS.map(([word]) =>
      getProducts(word, 1, 6, { sub_category: 'christmas-embroidery-designs' })
        .then((r) => r.products || [])
        .catch(() => []),
    ),
  );
  const giftSeen = new Set();
  const gifts = QUICK_GIFTS.map(([word, icon, color], i) => {
    const p = giftResults[i].find((x) => !giftSeen.has(x._id)) || null;
    if (p) giftSeen.add(p._id);
    return { word, icon, color, product: p };
  });

  // ── Reviews: picked for the offer, else the featured ones; real text only ──
  const reviewPool = (Array.isArray(offer?.reviews) && offer.reviews.length ? offer.reviews : featured.reviews || []).filter(
    (r) => r?.reviewText && r.rating >= 4,
  );
  const reviews = reviewPool.slice(0, 3);

  const Cta = ({ source, className = 'btn btn-red', children }) =>
    offerOpen ? (
      <OfferCta offer={offer} slot='landingPage' source={source} className={className}>
        {children || cta}
      </OfferCta>
    ) : (
      <Link href='/subscriptions' className={className}>
        See Pro plans
      </Link>
    );

  const faqs = [
    {
      q: 'Is the plan only for Christmas designs?',
      a: `No. Pro opens all ${designs || 'the'} designs in every category, plus every new design we add during your year.`,
    },
    offerOpen && {
      q: 'Is this a coupon?',
      a: `No. The ${price} price is already applied on the ${planName}.`,
    },
    {
      q: `Do the free designs count toward my ${freeLimit ? `${freeLimit} ` : ''}daily downloads?`,
      a: `Yes. Each Countdown design is one of our free designs, so with a free account it uses one of your ${freeLimit ? `${freeLimit} ` : ''}free downloads that day.${daily ? ` With Pro you get ${daily} downloads every day.` : ''}`,
    },
    regular && {
      q: 'What happens after a year?',
      a: `The plan renews at ${regular} a year. You can cancel anytime from your account.`,
    },
    {
      q: 'I bought on Black Friday.',
      a: 'Thank you! You already have a better price, and every Countdown design is included in your Pro plan.',
    },
    offerOpen && endDay && {
      q: 'When does it end?',
      a: `${endDay} ${endTime === '11:59 PM' ? 'at midnight' : `at ${endTime}`}, US Eastern.`,
    },
  ].filter(Boolean);

  return (
    <div className={`xmas ${poppins.variable} ${inter.variable}`}>
      {/* ══ Top bar ══ */}
      <div className='topbar'>
        {offerOpen ? (
          <>
            <span>
              {priceLabel}: 1 year of Pro {price}
              <span className='msg-long'> · ends {endDay}</span>
            </span>
            <span className='clock'>
              <XmasClock endsAt={offer.endsAt} />
            </span>
          </>
        ) : (
          <span>Countdown to Christmas · every design included in Pro</span>
        )}
      </div>

      {/* ══ Header ══ */}
      <header className='hdr'>
        <div className='wrap'>
          <Link href='/' aria-label='Embroidize home'>
            <Image src='/logo-black.png' alt='Embroidize' width={110} height={44} priority />
          </Link>
          <Link href='/products' className='back'>
            Back to all designs
          </Link>
        </div>
      </header>

      {/* ══ Hero ══ */}
      <section className='hero' id='xmas-hero'>
        <div className='wrap'>
          <div>
            <span className='pill'>Countdown to Christmas</span>
            <h1>
              {phase === 'ended'
                ? `${total} free Christmas designs`
                : phase === 'none'
                  ? 'Christmas embroidery designs'
                  : 'A free Christmas design every day'}
            </h1>
            <p className='sub'>
              {phase === 'ended' ? (
                <>The Countdown is over. All {total} designs are in the shop and included in Pro.</>
              ) : phase === 'none' ? (
                <>Every Christmas design{designs ? `, plus ${designs} more,` : ''} is included in Embroidize Pro.</>
              ) : (
                <>
                  Until {longDay(countdown?.endDay || todayKey)}, a new
                  Christmas design is free every day for everyone with a free account.
                </>
              )}
              {offerOpen && (
                <>
                  {' '}Plus 1 year of Embroidize Pro for <b>{price}</b>.
                </>
              )}
            </p>
            <div className='ctas'>
              {today?.product && (
                <FreeDownloadLink slug={today.product.slug} className='btn btn-white'>
                  <Download size={17} strokeWidth={2.5} aria-hidden /> Download today&apos;s free design
                </FreeDownloadLink>
              )}
              <Cta source='xmas_hero' />
            </div>
          </div>

          <div className='today'>
            <div className='today-top'>
              <span>
                {today ? `Day ${today.index} · ${dayLabel(today.day)}` : phase === 'upcoming' ? `Opens ${dayLabel(countdown.startDay)}` : 'Countdown to Christmas'}
              </span>
              {today?.product ? (
                <span className='tag tag-red'>Free today</span>
              ) : phase === 'ended' && shown ? (
                <span className='tag tag-gold'>In Pro</span>
              ) : null}
            </div>
            <div className='today-img'>
              {shown && imgOf(shown) ? (
                <Image src={imgOf(shown)} alt={shown.name} width={400} height={400} unoptimized priority />
              ) : (
                <div style={{ width: 120, height: 120 }}>
                  <StitchIcon name='tree' color='green' />
                </div>
              )}
            </div>
            {shown ? (
              <>
                <p className='today-name'>{shown.name}</p>
                <p className='today-meta'>4x4 and 5x7 hoops · {formatLine} and more</p>
                {today?.product ? (
                  <FreeDownloadLink slug={shown.slug} className='btn btn-green btn-block'>
                    Download free
                  </FreeDownloadLink>
                ) : (
                  <Link href={`/product/${shown.slug}`} className='btn btn-green btn-block'>
                    See the design
                  </Link>
                )}
                <p className='today-note'>{today?.product ? "Today's free design · free account needed" : 'Included in Pro'}</p>
              </>
            ) : (
              <>
                <p className='today-name'>
                  {phase === 'upcoming'
                    ? 'The first design opens soon'
                    : phase === 'none'
                      ? `${xmasCount || 'All our'} Christmas designs`
                      : "Today's design is on its way"}
                </p>
                <Link href={CHRISTMAS_LIST} className='btn btn-green btn-block'>
                  See all Christmas designs
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ══ Calendar ══ */}
      {total > 0 && (
        <section className='sec'>
          <div className='wrap'>
            <span className='kicker'>The calendar</span>
            <h2 className='h2'>
              {total} days, {total} free designs
            </h2>
            <p className='lede'>
              {phase === 'ended' ? 'Every Countdown design is included in Pro.' : 'Come back every day. Missed one? Every Countdown design is included in Pro.'}
            </p>
            <div className='cal'>
              {days.map((d, i) => {
                const [icon, color] = CALENDAR_ICONS[i % CALENDAR_ICONS.length];
                const art =
                  d.product && imgOf(d.product) ? (
                    <Image src={imgOf(d.product)} alt={d.product.name} width={160} height={110} unoptimized />
                  ) : (
                    <StitchIcon name={icon} color={color} />
                  );
                const inner = (
                  <>
                    <div className='tile-top'>
                      <span>{dayLabel(d.day)}</span>
                      {d.state === 'today' ? (
                        <span className='tag tag-red'>Free today</span>
                      ) : d.state === 'past' ? (
                        <span className='tag tag-gold'>In Pro</span>
                      ) : (
                        <span className='tag tag-green'>Soon</span>
                      )}
                    </div>
                    <div className='tile-art'>{art}</div>
                    <p className='tile-foot'>
                      {d.state === 'today'
                        ? 'Free today · free account needed'
                        : d.state === 'past'
                          ? 'Missed it? Included in Pro'
                          : `Opens ${dayLabel(d.day)}`}
                    </p>
                  </>
                );
                const cls = `tile${d.state === 'today' ? ' is-today' : d.state === 'past' ? ' is-past' : ''}`;
                return d.product ? (
                  <Link key={d.day} href={`/product/${d.product.slug}`} className={cls}>
                    {inner}
                  </Link>
                ) : (
                  <div key={d.day} className={cls}>
                    {inner}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ══ Price ══ */}
      {price && (
        <section className='sec' id='price' style={{ paddingTop: total > 0 ? 8 : undefined }}>
          <div className='wrap price-grid'>
            <div>
              <span className='kicker'>{offerOpen ? priceLabel : 'Embroidize Pro'}</span>
              <h2 className='h2'>Every design, all year, for {price}</h2>
              <p className='lede'>
                Stitch your Christmas gifts now and keep going all year.
                {offerOpen && ` The ${priceLabel.toLowerCase()} ends ${endDay} ${endAt}.`}
              </p>
            </div>
            <div className='price-card'>
              <div className='price-row'>
                {offerOpen && offer.savingsCents > 0 && <span className='price-was'>{regular}</span>}
                <span className='price-now'>{price}</span>
              </div>
              <p className='price-term'>for 1 year · about {perMonth} a month</p>
              <ul className='ticks'>
                {[
                  designs && `${designs} machine embroidery designs, new ones every ${cadence}`,
                  daily && `${daily} downloads a day, all year`,
                  'PES, DST, JEF, VP3, EXP and more',
                  total > 0 && 'Every Countdown design, even the ones you miss',
                  regular && `Renews at ${regular} a year, cancel anytime`,
                ]
                  .filter(Boolean)
                  .map((t) => (
                    <li key={t}>
                      <Tick />
                      {t}
                    </li>
                  ))}
              </ul>
              <Cta source='xmas_price_card' className='btn btn-red btn-block' />
              <p className='fine'>{offerOpen ? 'No coupon needed · cancel anytime' : 'Cancel anytime'}</p>
            </div>
          </div>
        </section>
      )}

      {/* ══ Every category ══ */}
      {catCards.length > 0 && (
        <section className='sec' style={{ paddingTop: 8 }}>
          <div className='wrap'>
            <span className='kicker'>Not just Christmas</span>
            <h2 className='h2'>Christmas is just the start</h2>
            <p className='lede'>
              Pro opens every category in the shop for a whole year.
              {vWeeks > 0 && vWeeks <= 20 && ` Selling what you stitch? Valentine's Day is only ${vWeeks} weeks away.`}
            </p>
            <div className='cats'>
              {catCards.map((c, i) => (
                <Link key={c.key} href={c.href} className='cat'>
                  <div className='cat-img'>
                    {catPhotos[i] && imgOf(catPhotos[i]) && (
                      <Image src={imgOf(catPhotos[i])} alt={`${c.name} embroidery design`} width={300} height={225} unoptimized />
                    )}
                  </div>
                  <p className='cat-name'>{c.name}</p>
                  <p className='cat-count'>{Number(c.count).toLocaleString('en-US')} designs</p>
                </Link>
              ))}
            </div>
            <Link href='/categories' className='link cat-all'>
              See all categories →
            </Link>
            <div className='seasons'>
              <p>One plan, every season of {nextYear}:</p>
              <div className='chips'>
                {seasons(nextYear).map(([n, d]) => (
                  <span key={n} className='chip'>
                    <b>{n}</b> {d}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ══ New every day ══ */}
      <section className='sec band-white'>
        <div className='wrap'>
          <div className='head-row'>
            <div>
              <span className='kicker'>Always something new</span>
              <h2 className='h2'>New designs added every {cadence}</h2>
              <p className='lede'>
                Your year of Pro includes every design we add during the year, not only what&apos;s in the shop today.
              </p>
            </div>
            <Link href='/products?sort=newest' className='link'>
              See the newest designs →
            </Link>
          </div>
          <div className='stats'>
            {designs && (
              <div className='stat'>
                <b>{designs}</b>
                <span>designs ready to download now</span>
              </div>
            )}
            <div className='stat'>
              <b>{cadence === 'day' ? 'Daily' : 'Weekly'}</b>
              <span>new designs, all year long</span>
            </div>
            {daily && (
              <div className='stat'>
                <b>{daily}</b>
                <span>downloads every day</span>
              </div>
            )}
            {price && (
              <div className='stat hot'>
                <b>365 days</b>
                <span>of access for {price}</span>
              </div>
            )}
          </div>
          {newest.length > 0 && (
            <div className='newest'>
              {newest.map((p) => (
                <Link key={p._id} href={`/product/${p.slug}`} className='pcard'>
                  <div className='pcard-img'>
                    {imgOf(p) && <Image src={imgOf(p)} alt={p.name} width={300} height={300} unoptimized />}
                  </div>
                  <p className='pcard-name'>{p.name}</p>
                  <p className='pcard-meta'>New · added {etDate(p.createdAt, { month: 'short', day: 'numeric' })}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ══ Quick gifts ══ */}
      {gifts.some((g) => g.product) && (
        <section className='sec band-beige'>
          <div className='wrap'>
            <div className='head-row'>
              <h2 className='h2'>Quick gifts you can stitch in 20 minutes</h2>
              <Link href={CHRISTMAS_LIST} className='link'>
                See all Christmas designs →
              </Link>
            </div>
            <div className='gifts'>
              {gifts
                .filter((g) => g.product)
                .map(({ word, icon, color, product: p }) => (
                  <Link key={word} href={`/product/${p.slug}`} className='gift'>
                    <div className='gift-img'>
                      {imgOf(p) ? (
                        <Image src={imgOf(p)} alt={p.name} width={200} height={200} unoptimized />
                      ) : (
                        <StitchIcon name={icon} color={color} />
                      )}
                    </div>
                    <p>{p.name}</p>
                  </Link>
                ))}
            </div>
          </div>
        </section>
      )}

      {/* ══ Reviews — real ones only; none, no section ══ */}
      {reviews.length > 0 && (
        <section className='sec'>
          <div className='wrap'>
            <div className='head-row'>
              <div>
                <span className='kicker'>From our community</span>
                <h2 className='h2'>{members ? `Loved by ${members} embroiderers` : 'Loved by embroiderers'}</h2>
              </div>
              {fbMembers && site.facebookGroupUrl && (
                <a href={site.facebookGroupUrl} target='_blank' rel='noopener noreferrer' className='badge-soft'>
                  {fbMembers} members in our Facebook group
                </a>
              )}
            </div>
            <div className='reviews'>
              {reviews.map((r) => {
                const photo = toCdn(r.images?.[0]?.url || '');
                const first = String(r.author?.name || '').trim().split(/\s+/)[0] || 'Embroidize member';
                return (
                  <div key={r._id} className='review'>
                    {photo && (
                      <div className='review-img'>
                        <Image src={photo} alt={`Stitch-out by ${first}`} width={400} height={300} unoptimized />
                      </div>
                    )}
                    <p className='stars' aria-label={`${r.rating} out of 5 stars`}>
                      {'★'.repeat(Math.round(r.rating))}
                    </p>
                    <p className='review-text'>{r.reviewText}</p>
                    <p className='review-by'>
                      <b>{first}</b>
                      {r.isVerifiedDownload ? ' · Verified download' : ''}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ══ FAQ ══ */}
      <section className='sec' style={{ paddingTop: reviews.length ? 8 : undefined }}>
        <div className='wrap faq-grid'>
          <h2 className='h2'>Good to know</h2>
          <div className='faq'>
            {faqs.map(({ q, a }) => (
              <details key={q}>
                <summary>
                  {q} <i aria-hidden>+</i>
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ══ Final call ══ */}
      <section className='sec final'>
        <div className='wrap'>
          <h2>{offerOpen ? `The ${priceLabel.toLowerCase()} ends ${endDay}` : 'Every design, all year'}</h2>
          {price && (
            <p>
              1 year of Embroidize Pro for {price}
              {offerOpen && offer.savingsCents > 0 ? ` (normally ${regular})` : ''}
            </p>
          )}
          <Cta source='xmas_final' />
          {offerOpen && (
            <p className='ends'>
              <XmasClock endsAt={offer.endsAt} prefix='Ends in ' />
            </p>
          )}
        </div>
      </section>

      {/* ══ Small print ══ */}
      <footer className='print'>
        <div className='wrap'>
          <p>
            {offerOpen &&
              `${planName}: ${price} for the first 12 months, then ${regular} a year unless cancelled. Offer ends ${endDay}, ${endYear} at ${endTime} US Eastern. `}
            {total > 0 &&
              'Countdown designs are free with a free account and count toward the free daily download allowance.'}
          </p>
          <p className='links'>
            <Link href='/terms-and-conditions'>Terms</Link>
            <Link href='/privacy-policy'>Privacy</Link>
            <Link href='/refund-and-cancellation-policy'>Refunds &amp; cancellation</Link>
            <Link href='/contact-us'>Contact</Link>
          </p>
        </div>
      </footer>

      {/* ══ Phone sticky bar ══ */}
      {price && (
        <XmasStickyBar>
          <p className='p'>
            <b>{price}</b>
            {offerOpen && offer.savingsCents > 0 && <s>{regular}</s>}
            <small>1 year of Pro{offerOpen ? ` · ends ${etDate(last, { month: 'short', day: 'numeric' })}` : ''}</small>
          </p>
          <Cta source='xmas_sticky' />
        </XmasStickyBar>
      )}
    </div>
  );
}

