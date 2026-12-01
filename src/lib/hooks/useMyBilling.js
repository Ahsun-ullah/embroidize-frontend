'use client';

import Cookies from 'js-cookie';
import { useEffect, useState } from 'react';

/**
 * The signed-in customer's real plan, next renewal and payments, from
 * GET /me/billing — what was actually charged (coupons, offers, tax), never the
 * plan's list price. null while loading or when it fails; the My Plan tab then
 * falls back to what it showed before.
 */
export function useMyBilling(enabled = true) {
  const [billing, setBilling] = useState(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    (async () => {
      try {
        const token = Cookies.get('token');
        if (!token) return;
        const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_API_URL_PROD}/me/billing`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (active) setBilling(data?.data || null);
      } catch {
        // Non-critical — the plan card still renders without it.
      }
    })();
    return () => {
      active = false;
    };
  }, [enabled]);

  return billing;
}

/** "$39.50" from cents. */
export function centsToMoney(cents, currency = 'USD') {
  const n = Number(cents) / 100;
  if (!Number.isFinite(n)) return '';
  const code = String(currency || 'USD').toUpperCase();
  return code === 'USD' ? `$${n.toFixed(2)}` : `${code} ${n.toFixed(2)}`;
}
