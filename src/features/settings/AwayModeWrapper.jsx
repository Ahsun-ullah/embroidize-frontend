'use client';

import { ErrorToast } from '@/components/Common/ErrorToast';
import { SuccessToast } from '@/components/Common/SuccessToast';
import { useCallback, useEffect, useState } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Settings → Away mode. Vacation switch with dates, like the Seasonal theme:
// it turns itself on and off. Days are US Eastern, like every offer: away from
// 12:00 AM ET on the first day; support is back from 12:00 AM ET on the "back
// on" day. See helpers/awayMode.ts in the backend for what it changes.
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
const MESSAGE_MAX = 300;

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
const pretty = (day) =>
  day
    ? new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    : '';
const prettyInstant = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
    : '';

const WHAT_HAPPENS = [
  ['Keeps running', 'Downloads, subscriptions, card checkout, credit packs by card, scheduled publishing, Pinterest and all automatic emails.'],
  ['Site notice', 'A slim bar on every page: support is on vacation until the back-on day — please contact us after that.'],
  ['Hidden', 'Crisp live chat, the WhatsApp button, manual payment (Payment help) and credit requests.'],
  ['Contact form', 'Still takes messages (Admin → Contact submissions). The automatic reply says when you are back instead of “within 24 hours”.'],
  ['Custom orders', 'Still accepted, with the vacation note on the page and in the confirmation email. Quote reminders and 3-day auto-cancel are frozen: away days do not count.'],
];

export default function AwayModeWrapper() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [firstDay, setFirstDay] = useState('');
  const [backDay, setBackDay] = useState('');
  const [message, setMessage] = useState('');
  const [liveNow, setLiveNow] = useState(false);
  const [startsAt, setStartsAt] = useState(null);
  const [endsAt, setEndsAt] = useState(null);

  const apply = (d) => {
    setEnabled(!!d.enabled);
    setFirstDay(etDayOf(d.startsAt));
    setBackDay(etDayOf(d.endsAt));
    setMessage(d.message || '');
    setLiveNow(!!d.liveNow);
    setStartsAt(d.startsAt || null);
    setEndsAt(d.endsAt || null);
  };

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${api()}/admin/settings/away-mode`, { headers: authHeaders() });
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

  const send = async (body, okText) => {
    setSaving(true);
    try {
      const res = await fetch(`${api()}/admin/settings/away-mode`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Could not save');
      apply(json.data);
      SuccessToast('Saved', okText(json.data), 6000);
    } catch (err) {
      ErrorToast('Error', err.message || 'Could not save', 5000);
    } finally {
      setSaving(false);
    }
  };

  const save = () => {
    if (enabled && !backDay) {
      ErrorToast('Set the back-on day', 'Customers are told when support is back.', 4000);
      return;
    }
    if (firstDay && backDay && backDay <= firstDay) {
      ErrorToast('Check the dates', 'The back-on day must be after the first day away.', 4000);
      return;
    }
    send(
      {
        enabled,
        // While live, the stored start is kept exactly: it is the record the
        // custom-order clocks use. Re-sending it rounded to midnight would
        // shift that record.
        startsAt: liveNow && startsAt ? startsAt : firstDay ? etMidnight(firstDay).toISOString() : null,
        endsAt: backDay ? etMidnight(backDay).toISOString() : null,
        message: message.trim(),
      },
      (d) =>
        d.liveNow
          ? 'Away mode is ON. Visitors see the vacation notice on their next page load.'
          : d.enabled
            ? 'Saved. Away mode switches on by itself on the first day.'
            : 'Saved. Away mode is off.',
    );
  };

  const endNow = () => {
    if (!window.confirm('End away mode now? Chat, WhatsApp and payment requests come back right away.')) return;
    send({ endNow: true }, () => 'Away mode ended. Welcome back!');
  };

  const label = 'mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500';
  const status = liveNow ? 'Away now' : enabled ? 'Scheduled' : 'Off';

  return (
    <div className='space-y-6'>
      <div className='rounded-2xl bg-white p-4 shadow-sm sm:p-6'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <h1 className='text-xl font-bold text-gray-900'>Away mode</h1>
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
          For vacations. The shop keeps selling and delivering on its own; only the support channels step back, and
          customers are told when you are back. Set the dates once and it switches on and off by itself.
        </p>
      </div>

      <div className='rounded-2xl bg-white p-4 shadow-sm sm:p-6'>
        {loading ? (
          <p className='text-sm text-gray-500'>Loading…</p>
        ) : (
          <>
            {liveNow && (
              <div className='mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-900 p-4'>
                <p className='text-sm text-gray-800'>
                  <span className='font-semibold'>Away since {prettyInstant(startsAt)}</span>
                  {endsAt ? ` · back on ${prettyInstant(endsAt)} (US Eastern midnight)` : ''}
                </p>
                <button
                  type='button'
                  onClick={endNow}
                  disabled={saving}
                  className='rounded-lg border border-gray-900 px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-100 disabled:opacity-50'
                >
                  End now
                </button>
              </div>
            )}

            <label className='flex items-center gap-3'>
              <input
                type='checkbox'
                checked={enabled}
                disabled={liveNow}
                onChange={(e) => setEnabled(e.target.checked)}
                className='h-5 w-5 accent-black'
              />
              <span className='text-sm font-semibold text-gray-900'>Use away mode for these dates</span>
            </label>
            {liveNow && (
              <p className='mt-1 text-xs text-gray-500'>
                While away mode is on, finish it with End now (keeps the record the custom-order clocks need). You can
                still change the back-on day and the message.
              </p>
            )}

            <div className='mt-5 grid max-w-md grid-cols-1 gap-4 sm:grid-cols-2'>
              <div>
                <label className={label}>First day away</label>
                <input
                  type='date'
                  value={firstDay}
                  disabled={liveNow}
                  onChange={(e) => setFirstDay(e.target.value)}
                  className='w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm disabled:bg-gray-50'
                />
                <p className='mt-1 text-xs text-gray-500'>
                  {firstDay ? `From 12:00 AM US Eastern · ${pretty(firstDay)}` : 'Empty = from the moment you save'}
                </p>
              </div>
              <div>
                <label className={label}>Support back on</label>
                <input
                  type='date'
                  value={backDay}
                  onChange={(e) => setBackDay(e.target.value)}
                  className='w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm'
                />
                <p className='mt-1 text-xs text-gray-500'>
                  {backDay ? `From 12:00 AM US Eastern · ${pretty(backDay)}` : 'Required — customers are told this date'}
                </p>
              </div>
            </div>

            <label className={`${label} mt-5`}>Extra message (optional)</label>
            <textarea
              value={message}
              maxLength={MESSAGE_MAX}
              rows={2}
              onChange={(e) => setMessage(e.target.value)}
              placeholder='e.g. Happy holidays from the Embroidize team!'
              className='w-full max-w-xl rounded-lg border border-gray-300 px-3 py-2.5 text-sm'
            />
            <p className='mt-1 text-xs text-gray-500'>
              Shown after the vacation notice on the site and in the emails. {message.length}/{MESSAGE_MAX}
            </p>

            <div className='mt-5 rounded-xl bg-gray-50 p-4'>
              <p className='text-xs font-bold uppercase tracking-wide text-gray-500'>While away</p>
              <ul className='mt-2 space-y-1.5 text-sm text-gray-700'>
                {WHAT_HAPPENS.map(([name, text]) => (
                  <li key={name}>
                    <span className='font-semibold'>{name}:</span> {text}
                  </li>
                ))}
              </ul>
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
