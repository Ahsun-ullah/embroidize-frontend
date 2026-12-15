'use client';

import { ErrorToast } from '@/components/Common/ErrorToast';
import { SuccessToast } from '@/components/Common/SuccessToast';
import Cookies from 'js-cookie';
import { ExternalLink } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

// Admin → Content → Countdown (embroidize.com/christmas).
//
// One row per US Eastern day. Paste a FREE design's link, SKU or slug into a
// day; the page reveals it on that day only (future days stay hidden). The
// offer picked here is the price the page sells, and its banners around the
// site link to this page instead of /offers/<slug>.

const SLUG = 'christmas';
const BASE = process.env.NEXT_PUBLIC_BASE_API_URL_PROD;

async function api(path, { method = 'GET', body } = {}) {
  const token = Cookies.get('token');
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
  return json?.data;
}

const DAY_MS = 86400000;
function range(start, end) {
  const out = [];
  if (!start || !end || end < start) return out;
  for (let t = Date.parse(`${start}T00:00:00Z`); out.length < 62; t += DAY_MS) {
    const k = new Date(t).toISOString().slice(0, 10);
    if (k > end) break;
    out.push(k);
  }
  return out;
}
const label = (k) =>
  new Date(`${k}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

const imgUrl = (p) => p?.image?.url || '';

export default function CountdownAdmin() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [today, setToday] = useState('');
  const [offers, setOffers] = useState([]);
  const [form, setForm] = useState({
    title: 'Countdown to Christmas',
    offerSlug: '',
    startDay: '',
    endDay: '',
    isActive: true,
  });
  // day → { ref: what the admin typed, product: the saved product (for the thumbnail) }
  const [days, setDays] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [data, offerList] = await Promise.all([api('/admin/countdowns'), api('/admin/offers').catch(() => [])]);
      setToday(data?.today || '');
      setOffers(Array.isArray(offerList) ? offerList : []);
      const c = (data?.campaigns || []).find((x) => x.slug === SLUG);
      if (c) {
        setForm({ title: c.title || '', offerSlug: c.offerSlug || '', startDay: c.startDay, endDay: c.endDay, isActive: c.isActive !== false });
        setDays(
          Object.fromEntries(
            (c.days || []).map((d) => [d.day, { ref: d.product?.slug || String(d.product?._id || ''), product: d.product }]),
          ),
        );
      } else {
        const y = new Date().getUTCFullYear();
        setForm((f) => ({ ...f, startDay: `${y}-12-14`, endDay: `${y}-12-24` }));
      }
    } catch (e) {
      ErrorToast('Could not load', e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const dayKeys = useMemo(() => range(form.startDay, form.endDay), [form.startDay, form.endDay]);

  const save = async () => {
    setSaving(true);
    try {
      const body = {
        ...form,
        days: dayKeys.map((day) => ({ day, product: (days[day]?.ref || '').trim() })).filter((d) => d.product),
      };
      const c = await api(`/admin/countdowns/${SLUG}`, { method: 'PUT', body });
      setDays(
        Object.fromEntries(
          (c?.days || []).map((d) => [d.day, { ref: d.product?.slug || String(d.product?._id || ''), product: d.product }]),
        ),
      );
      SuccessToast('Saved', 'Countdown updated', 3000);
    } catch (e) {
      ErrorToast('Not saved', e.message);
    } finally {
      setSaving(false);
    }
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const input = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal focus:border-black focus:outline-none';

  if (loading) return <p className='p-6 text-sm text-gray-500'>Loading…</p>;

  return (
    <div className='mx-auto max-w-4xl p-4 sm:p-6'>
      <div className='sticky top-0 z-10 -mx-4 mb-5 flex items-center justify-between gap-3 border-b bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6'>
        <div>
          <h1 className='text-xl font-bold'>Countdown</h1>
          <p className='text-xs font-normal text-gray-500'>
            embroidize.com/{SLUG} · days are US Eastern · today is {today ? label(today) : '—'}
          </p>
        </div>
        <div className='flex items-center gap-2'>
          <a href={`/${SLUG}`} target='_blank' rel='noreferrer' className='inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm'>
            View page <ExternalLink size={14} />
          </a>
          <button
            type='button'
            onClick={save}
            disabled={saving}
            className='rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white disabled:opacity-60'
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      <div className='grid gap-4 rounded-xl border bg-white p-4 sm:grid-cols-2'>
        <label className='text-sm'>
          Title
          <input className={`${input} mt-1`} value={form.title} onChange={(e) => set('title', e.target.value)} />
        </label>
        <label className='text-sm'>
          Offer this page sells
          <select className={`${input} mt-1`} value={form.offerSlug} onChange={(e) => set('offerSlug', e.target.value)}>
            <option value=''>Whichever offer is live</option>
            {offers.map((o) => (
              <option key={o._id} value={o.slug}>
                {o.name} ({o.slug})
              </option>
            ))}
          </select>
        </label>
        <label className='text-sm'>
          First day
          <input type='date' className={`${input} mt-1`} value={form.startDay} onChange={(e) => set('startDay', e.target.value)} />
        </label>
        <label className='text-sm'>
          Last day
          <input type='date' className={`${input} mt-1`} value={form.endDay} onChange={(e) => set('endDay', e.target.value)} />
        </label>
        <label className='flex items-center gap-2 text-sm sm:col-span-2'>
          <input type='checkbox' checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
          Page and calendar on
        </label>
      </div>

      <h2 className='mt-6 text-base font-bold'>Designs ({dayKeys.length} days)</h2>
      <p className='mb-3 text-xs font-normal text-gray-500'>
        Paste a <b>free</b> design&apos;s link, SKU or slug. Premium designs are refused. Future days stay hidden on the page.
      </p>
      <div className='divide-y rounded-xl border bg-white'>
        {dayKeys.map((day, i) => {
          const entry = days[day] || {};
          const state = !today ? '' : day < today ? 'Past' : day === today ? 'Today' : '';
          return (
            <div key={day} className={`flex items-center gap-3 p-3 ${state === 'Today' ? 'bg-red-50' : ''}`}>
              <div className='w-28 shrink-0 text-sm'>
                <p className='font-semibold'>Day {i + 1}</p>
                <p className='text-xs font-normal text-gray-500'>
                  {label(day)}
                  {state ? ` · ${state}` : ''}
                </p>
              </div>
              {imgUrl(entry.product) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imgUrl(entry.product)} alt='' className='h-12 w-12 shrink-0 rounded-lg border object-contain' />
              ) : (
                <div className='h-12 w-12 shrink-0 rounded-lg border bg-gray-100' />
              )}
              <div className='min-w-0 flex-1'>
                <input
                  className={input}
                  placeholder='https://embroidize.com/product/… or SKU'
                  value={entry.ref || ''}
                  onChange={(e) => setDays((d) => ({ ...d, [day]: { ...d[day], ref: e.target.value } }))}
                />
                {entry.product?.name && (
                  <p className='mt-1 truncate text-xs font-normal text-gray-500'>
                    {entry.product.name}
                    {entry.product.isFree !== true ? ' · ⚠ no longer free' : ''}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
