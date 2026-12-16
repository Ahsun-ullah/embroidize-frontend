'use client';

import { useSiteConfig } from '@/lib/providers/SiteConfigProvider';
import { useEffect, useState } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Seasonal site decorations (Admin → Settings → Seasonal theme).
//
// The admin picks a theme and its dates; the backend sends the key of the one
// that is live NOW in /public/site-config. Each theme is its own folder under
// ./themes, loaded only while it is on — the rest of the year this costs one
// null check and no download.
//
// A page places named slots (`<SeasonalSlot part='Garland' />`); a theme fills
// the slots it has and leaves the rest empty. So next year's design can drop
// the snow and add something new without touching a single page.
//
// NEW THEME: add a folder under ./themes, add its key here AND to
// SEASONAL_THEMES in the backend (helpers/seasonalTheme.ts).
// ─────────────────────────────────────────────────────────────────────────────

const THEMES = {
  'christmas-2026': () => import('./themes/christmas-2026'),
};

const loaded = {};

export default function SeasonalSlot({ part, ...props }) {
  const { seasonalTheme } = useSiteConfig();
  const key = seasonalTheme?.theme;
  const endsAt = seasonalTheme?.endsAt ? new Date(seasonalTheme.endsAt).getTime() : null;
  const [mod, setMod] = useState(() => (key && loaded[key]) || null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    if (!key || !THEMES[key]) return undefined;
    let alive = true;
    if (loaded[key]) setMod(loaded[key]);
    else
      THEMES[key]()
        .then((m) => {
          loaded[key] = m;
          if (alive) setMod(m);
        })
        .catch(() => {});
    return () => {
      alive = false;
    };
  }, [key]);

  // A tab left open past the end switches itself off.
  useEffect(() => {
    if (!endsAt) return undefined;
    const left = endsAt - Date.now();
    if (left <= 0) {
      setOver(true);
      return undefined;
    }
    if (left > 2 ** 31 - 1) return undefined;
    const t = setTimeout(() => setOver(true), left);
    return () => clearTimeout(t);
  }, [endsAt]);

  if (!key || over || !mod) return null;
  const Part = mod[part];
  return Part ? <Part {...props} /> : null;
}
