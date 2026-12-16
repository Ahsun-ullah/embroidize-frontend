'use client';

import { ErrorToast } from '@/components/Common/ErrorToast';
import { SuccessToast } from '@/components/Common/SuccessToast';
import { useCallback, useEffect, useState } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Settings → Seasonal theme. Site decorations (Christmas garland, snow, Santa
// hat …) with a first and a last day, so they switch themselves on and off.
// Days are US Eastern, like every offer and the Countdown: the first day
// starts at 12:00 AM ET, the last day ends at 11:59 PM ET.
// ─────────────────────────────────────────────────────────────────────────────

function authHeaders() {
  const row = document.cookie.split('; ').find((r) => r.startsWith('token='));
  const token = row ? row.split('=').slice(1).join('=') : undefined;
  const h = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}
const api = () => process.env.NEXT_PUBLIC_BASE_API_URL_PROD || process.env.NEXT_PUBLIC_BASE_API_URL;

const TZ = 'America/New_York';
const DAY = 86400000;

/** "2026-12-14" → the instant it starts in US Eastern (handles summer time). */
function etMidnight(day) {
  for (const offset of [5, 4]) {
    const t = new Date(`${day}T${String(offset).padStart(2, '0')}:00:00Z`);
    const hh = t.toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
    if (hh === '00:00') return t;
  }
  return new Date(`${day}T05:00:00Z`);
}
const etDayOf = (iso) => (iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ }) : '');
const nextDay = (day) => new Date(Date.parse(`${day}T12:00:00Z`) + DAY).toISOString().slice(0, 10);
const prevDayOf = (iso) => (iso ? etDayOf(new Date(new Date(iso).getTime() - 60000)) : '');
const pretty = (day) =>
  day
    ? new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    : '';

const PARTS = [
  ['Stitched garland', 'A running-stitch string of twinkling lights under the header, on every page.'],
  ['Days-to-Christmas badge', 'In the header on large screens, links to /christmas.'],
  ['Santa hat', 'On the logo (desktop and phone).'],
  ['Snow', 'A short flurry over the homepage hero only, with a "Snow off" button. Never over design images.'],
];

export default function SeasonalThemeWrapper() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [themes, setThemes] = useState([]);
  const [enabled, setEnabled] = useState(false);
  const [theme, setTheme] = useState('');
  const [firstDay, setFirstDay] = useState('');
  const [lastDay, setLastDay] = useState('');
  const [liveNow, setLiveNow] = useState(false);

  const apply = (d) => {
    setThemes(d.themes || []);
    setEnabled(!!d.enabled);
    setTheme(d.theme || d.themes?.[0]?.key || '');
    setFirstDay(etDayOf(d.startsAt));
    setLastDay(prevDayOf(d.endsAt));
    setLiveNow(!!d.liveNow);
  };

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${api()}/admin/settings/seasonal-theme`, { headers: authHeaders() });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Could not load');
      apply(json.data);
    } catch (err) {
      ErrorToast('Error', err.message || 'Could not load', 4000);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (firstDay && lastDay && lastDay < firstDay) {
      ErrorToast('Check the dates', 'The last day must be on or after the first day.', 4000);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${api()}/admin/settings/seasonal-theme`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          enabled,
          theme,
          startsAt: firstDay ? etMidnight(firstDay).toISOString() : null,
          endsAt: lastDay ? etMidnight(nextDay(lastDay)).toISOString() : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Could not save');
      apply(json.data);
      SuccessToast(
        'Saved',
        json.data.liveNow
          ? 'The decorations are on the site now (visitors see them on their next page load).'
          : enabled
            ? 'Saved. The decorations switch on by themselves on the first day.'
            : 'Saved. The decorations are off.',
        5000,
      );
    } catch (err) {
      ErrorToast('Error', err.message || 'Could not save', 4000);
    } finally {
      setSaving(false);
    }
  };

  const label = 'mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500';
  const status = liveNow ? 'On the site now' : enabled ? 'Scheduled' : 'Off';

  return (
    <div className='space-y-6'>
      <div className='rounded-2xl bg-white p-4 shadow-sm sm:p-6'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <h1 className='text-xl font-bold text-gray-900'>Seasonal theme</h1>
          {!loading && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                liveNow ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {status}
            </span>
          )}
        </div>
        <p className='mt-1 max-w-2xl text-sm text-gray-500'>
          Festive decorations for the whole site. Pick a design and its first and last day: it switches on and off by
          itself. Each year can have its own design; old ones stay here to reuse.
        </p>
      </div>

      <div className='rounded-2xl bg-white p-4 shadow-sm sm:p-6'>
        {loading ? (
          <p className='text-sm text-gray-500'>Loading…</p>
        ) : (
          <>
            <label className='flex items-center gap-3'>
              <input
                type='checkbox'
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className='h-5 w-5 accent-black'
              />
              <span className='text-sm font-semibold text-gray-900'>Show seasonal decorations</span>
            </label>

            <label className={`${label} mt-5`}>Design</label>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className='w-full max-w-md rounded-lg border border-gray-300 px-3 py-2.5 text-sm'
            >
              {themes.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>

            <div className='mt-5 grid max-w-md grid-cols-1 gap-4 sm:grid-cols-2'>
              <div>
                <label className={label}>First day</label>
                <input
                  type='date'
                  value={firstDay}
                  onChange={(e) => setFirstDay(e.target.value)}
                  className='w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm'
                />
                <p className='mt-1 text-xs text-gray-500'>From 12:00 AM US Eastern{firstDay ? ` · ${pretty(firstDay)}` : ''}</p>
              </div>
              <div>
                <label className={label}>Last day</label>
                <input
                  type='date'
                  value={lastDay}
                  onChange={(e) => setLastDay(e.target.value)}
                  className='w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm'
                />
                <p className='mt-1 text-xs text-gray-500'>Until 11:59 PM US Eastern{lastDay ? ` · ${pretty(lastDay)}` : ''}</p>
              </div>
            </div>
            <p className='mt-2 text-xs text-gray-500'>Leave a day empty for “from now” / “no end”.</p>

            <div className='mt-5 rounded-xl bg-gray-50 p-4'>
              <p className='text-xs font-bold uppercase tracking-wide text-gray-500'>What this design shows</p>
              <ul className='mt-2 space-y-1.5 text-sm text-gray-700'>
                {PARTS.map(([name, text]) => (
                  <li key={name}>
                    <span className='font-semibold'>{name}:</span> {text}
                  </li>
                ))}
              </ul>
              <p className='mt-2 text-xs text-gray-500'>
                Visitors who turned on “reduce motion” on their device see still versions.
              </p>
            </div>

            <button
              type='button'
              onClick={save}
              disabled={saving}
              className='mt-6 rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-black disabled:opacity-50'
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
