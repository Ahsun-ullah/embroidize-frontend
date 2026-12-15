'use client';

import { splitMs, useDeadline } from '@/components/Common/Offer/OfferCountdown';
import Cookies from 'js-cookie';
import Link from 'next/link';
import { useEffect, useState } from 'react';

/** "11d 10h 51m 32s" to a fixed deadline. Blank until mounted (no hydration mismatch). */
export function XmasClock({ endsAt, prefix = '', endedText = 'Ended' }) {
  const left = useDeadline(endsAt);
  if (left == null) return <span aria-hidden>&nbsp;</span>;
  if (left <= 0) return <span>{endedText}</span>;
  const { days, hours, minutes, seconds } = splitMs(left);
  return (
    <span role='timer'>
      {prefix}
      {days > 0 ? `${days}d ` : ''}
      {hours}h {String(minutes).padStart(2, '0')}m {String(seconds).padStart(2, '0')}s
    </span>
  );
}

/**
 * "Download free": the design page for a signed-in visitor, sign-up first
 * (then back to the design) for everyone else. The design is a free design,
 * so the normal download gate handles the rest.
 */
export function FreeDownloadLink({ slug, className, children }) {
  const target = `/product/${slug}`;
  const [href, setHref] = useState(`/auth/register?pathName=${encodeURIComponent(target)}`);
  useEffect(() => {
    if (Cookies.get('token')) setHref(target);
  }, [target]);
  return (
    <Link href={href} className={className} prefetch={false}>
      {children}
    </Link>
  );
}

/**
 * Phone-only bar with the price and the plan button. Appears once the hero has
 * scrolled away, and publishes its height so the page bottom and the WhatsApp
 * button are never hidden underneath it.
 */
export function XmasStickyBar({ children }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const hero = document.getElementById('xmas-hero');
    if (!hero || !('IntersectionObserver' in window)) {
      setOn(true);
      return undefined;
    }
    const io = new IntersectionObserver(([e]) => setOn(!e.isIntersecting), { threshold: 0 });
    io.observe(hero);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    const mobile = window.matchMedia('(max-width: 767px)');
    const apply = () => {
      const h = on && mobile.matches ? '64px' : '0px';
      root.style.setProperty('--offer-bar-h', h);
      root.style.setProperty('--xmas-bar-h', h);
    };
    apply();
    mobile.addEventListener('change', apply);
    return () => {
      mobile.removeEventListener('change', apply);
      root.style.setProperty('--offer-bar-h', '0px');
      root.style.setProperty('--xmas-bar-h', '0px');
    };
  }, [on]);
  return <div className={`sticky${on ? ' on' : ''}`}>{children}</div>;
}
