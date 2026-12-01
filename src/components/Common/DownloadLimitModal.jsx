'use client';

import OfferCta from '@/components/Common/Offer/OfferCta';
import UpgradePlanPicker, {
  planDailyLimit,
  upgradePlans,
} from '@/components/Common/UpgradePlanPicker';
import { windowPhrase } from '@/lib/apis/public/siteConfig';
import { useDownloadReset } from '@/lib/hooks/useDownloadReset';
import { formatDesignCount, useUpgradeOffer } from '@/lib/hooks/useUpgradeOffer';
import { formatResetTime } from '@/utils/functions/page';
import { Clock, Download, X } from 'lucide-react';
import { useOfferAudience } from '@/components/Common/Offer/useOfferAudience';
import { useCurrentOffer } from '@/lib/hooks/useCurrentOffer';
import { endsLabel, offerLine } from '@/lib/offers/format';
import { offerSurfaceStyle } from '@/lib/offers/theme';
import Image from 'next/image';
import { accountHref } from '@/lib/utils/accountTabs';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

const lowerFirst = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : '');

/**
 * Shown when a download is refused for quota reasons.
 *
 * Free users (and lapsed subscribers, who are free users again) get the
 * upsell: the design they tried to download, the live plans as radio cards and
 * a CTA that goes straight to that plan's checkout (with the
 * `subscription_checkout` tracking event — see UpgradePlanPicker).
 *
 * Paying subscribers who hit their own daily / period cap get the same shell
 * without the plan cards: they already have a plan, so the action is to manage
 * it, not to start a second checkout.
 *
 * @param {object} limitModalData  { type, count, duration, planName, endedAt }
 *                                 from the download endpoint's 403
 * @param {object} product         { name, imageUrl } of the design they tried
 *                                 to download (optional)
 */
function DownloadLimitModal({ limitModalData = {}, product, onClose }) {
  const router = useRouter();
  const dialogRef = useRef(null);

  const { usedDownloads, limit, downloadWindow, msLeft, nextResetTime } =
    useDownloadReset({ tickMs: 60_000 });
  const { plans, totalDesigns } = useUpgradeOffer();
  const liveOffer = useCurrentOffer('limitPopup');
  const audience = useOfferAudience(liveOffer);

  const total = limit > 0 ? limit : (limitModalData?.count ?? 0);
  const used = limit > 0 ? usedDownloads : total;

  // A lapsed subscriber is a FREE user now, so their numbers and countdown are
  // the free-tier ones — /userinfo reports them that way, which is what feeds
  // useDownloadReset above. Only the wording differs.
  const isExpired = limitModalData?.type === 'subscription_expired';
  const isPeriod = limitModalData?.type === 'period';
  const isFree = limitModalData?.type === 'free' || isExpired;
  const isDaily = !isPeriod && !isFree;

  // "1d" (the default) is a rolling 24-hour window, which the copy calls
  // "today's"; other windows read as "all N free downloads".
  const windowLabel = windowPhrase(downloadWindow);
  const isDayWindow = !windowLabel || windowLabel === 'day';
  const windowEvery = isDayWindow ? '24 hours' : windowLabel;

  // Subscriber daily quota rolls over at the server day boundary (UTC
  // midnight), not the user's local midnight — same math as My Plan. The
  // hook's own msLeft/nextResetTime only cover the free-tier window.
  const nextDailyReset = new Date();
  nextDailyReset.setUTCHours(24, 0, 0, 0);
  const effectiveMsLeft = isDaily
    ? Math.max(0, nextDailyReset.getTime() - Date.now())
    : msLeft;
  const effectiveResetTime = isDaily ? nextDailyReset : nextResetTime;
  const resetLabel =
    effectiveMsLeft > 0 ? lowerFirst(formatResetTime(effectiveResetTime)) : '';

  const designCount = formatDesignCount(totalDesigns);
  const maxDaily = upgradePlans(plans)
    .map(planDailyLimit)
    .filter((n) => n != null)
    .reduce((max, n) => Math.max(max, n), 0);

  const endedOnLabel = limitModalData?.endedAt
    ? new Date(limitModalData.endedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  const plural = (n) => (n === 1 ? '' : 's');

  let pill;
  let title;
  let subtitle;
  if (isExpired) {
    pill = `Your ${limitModalData?.planName || 'subscription'} plan has ended`;
    title = designCount
      ? `Renew to get this design, plus ${designCount} more`
      : 'Renew to get this design';
    subtitle = `Your plan ended${endedOnLabel ? ` on ${endedOnLabel}` : ''}. You're on the free plan now (${total} download${plural(total)} every ${windowEvery}), and everything you already downloaded is still yours to re-download free.`;
  } else if (isFree) {
    pill = isDayWindow
      ? `You've used today's ${used} free download${plural(used)}`
      : `You've used all ${used} free download${plural(used)}`;
    title = designCount
      ? `Get this design now, plus ${designCount} more`
      : 'Get this design now with Pro';
    subtitle =
      maxDaily > 0
        ? `Pro members download up to ${maxDaily} designs a day, in every machine format.`
        : 'Pro members get more downloads every day, in every machine format.';
  } else if (isPeriod) {
    pill = `You've used all ${total} downloads this billing period`;
    title = 'Download Limit Reached';
    subtitle =
      'Your downloads refill when your next billing period starts. You can review usage and billing on My Plan.';
  } else {
    pill = `You've used today's ${total} download${plural(total)}`;
    title = 'Daily Download Limit Reached';
    subtitle =
      'Your daily downloads refill automatically. Everything you already downloaded is still available to re-download.';
  }

  // "Free downloads reset" + "tomorrow at 2:12 AM" (bold). The time is only
  // known once mounted (locale formatting); until then a window-based line.
  const resetLead = isFree ? 'Free downloads reset' : 'Downloads reset';
  const resetWhen = isPeriod
    ? 'with your next billing period'
    : resetLabel ||
      (isFree ? `every ${windowEvery}` : 'at midnight (UTC)');
  const resetWhenIsTime = !isPeriod && !!resetLabel;
  // Free users get the short version of the pop-up: the plans say the rest.
  // Lapsed and capped subscribers keep the sentence — it carries real news.
  const showSubtitle = !isFree || isExpired;

  useEffect(() => {
    const onKeyDown = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';

    const prevFocus = document.activeElement;
    dialogRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      if (prevFocus instanceof HTMLElement) prevFocus.focus();
    };
  }, [onClose]);

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm'
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role='dialog'
        aria-modal='true'
        aria-labelledby='dl-title'
        aria-describedby={showSubtitle ? 'dl-desc' : undefined}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className='relative max-h-[95vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl outline-none animate-fade-in sm:p-7'
      >
        <button
          type='button'
          onClick={onClose}
          aria-label='Close dialog'
          className='absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-100 hover:text-slate-900'
        >
          <X className='h-4 w-4' aria-hidden />
        </button>

        {/* ── Top: the design they tried to download + the promise ── */}
        <div
          className={`mt-7 flex items-center gap-4 rounded-2xl bg-pink-50 p-3 sm:gap-5 ${
            product?.imageUrl ? '' : 'justify-center px-5 py-6 text-center'
          }`}
        >
          {product?.imageUrl && (
            <div className='relative aspect-square w-[44%] shrink-0 overflow-hidden rounded-xl bg-white'>
              <Image
                src={product.imageUrl}
                alt={product.name || 'Embroidery design'}
                fill
                sizes='(max-width: 640px) 45vw, 250px'
                className='object-contain p-1.5'
                unoptimized
              />
            </div>
          )}
          <h2
            id='dl-title'
            className='pr-8 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[26px]'
          >
            {title}
          </h2>
        </div>

        {/* ── Where they stand: what is used up, and when it comes back ── */}
        <div className='mt-4 space-y-1.5 rounded-2xl border border-pink-200 bg-pink-50/40 px-4 py-3'>
          <p className='flex items-center gap-2.5 text-[15px] font-bold text-slate-900'>
            <Download className='h-[18px] w-[18px] shrink-0' aria-hidden />
            {pill}
          </p>
          <p className='flex items-center gap-2.5 text-sm font-semibold text-pink-600'>
            <Clock className='h-[18px] w-[18px] shrink-0' aria-hidden />
            <span>
              {resetLead}{' '}
              {resetWhenIsTime ? (
                <strong className='font-extrabold'>{resetWhen}</strong>
              ) : (
                resetWhen
              )}
            </span>
          </p>
        </div>

        {showSubtitle && (
          <p
            id='dl-desc'
            className='mt-3 text-sm leading-relaxed text-slate-500'
          >
            {subtitle}
          </p>
        )}

        {/* ── Live offer line (Offers & Campaigns → "Download-limit pop-up") ── */}
        {isFree && liveOffer && audience.ready && audience.canBuy && (
          <div className='mt-4 rounded-2xl p-4 text-center' style={offerSurfaceStyle(liveOffer)}>
            <p className='o-fg text-sm'>
              <span className='o-accent font-bold'>{liveOffer.name}:</span>{' '}
              {offerLine(liveOffer)}
            </p>
            <OfferCta
              offer={liveOffer}
              slot='limitPopup'
              source='limit_popup_offer'
              className='o-btn mt-3 flex h-11 w-full items-center justify-center rounded-xl text-[15px] font-bold'
              onClick={() => onClose?.()}
            >
              {liveOffer.ctaLabel || `Get the ${liveOffer.name}`}
            </OfferCta>
            <p className='o-faint mt-2 text-xs'>{endsLabel(liveOffer)}</p>
          </div>
        )}

        {/* ── Action ── */}
        <div className='mt-5'>
          {isFree ? (
            <UpgradePlanPicker
              plans={plans}
              source='limit_popup'
              ctaLabel={
                isExpired
                  ? 'Renew and download this design'
                  : 'Download this design with Pro'
              }
            />
          ) : (
            <button
              type='button'
              onClick={() => {
                onClose?.();
                router.push(accountHref('my-plan'));
              }}
              className='flex h-12 w-full items-center justify-center rounded-xl bg-slate-900 text-[15px] font-semibold text-white transition hover:bg-black'
            >
              Manage my plan
            </button>
          )}
        </div>

        {/* ── Footer ── */}
        <div className='mt-5 flex justify-end border-t border-slate-100 pt-4 text-sm'>
          <button
            type='button'
            onClick={onClose}
            className='shrink-0 font-semibold text-pink-700 underline underline-offset-2 hover:text-pink-800'
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}

export default DownloadLimitModal;
