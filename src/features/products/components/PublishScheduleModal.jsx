'use client';

import { ErrorToast } from '@/components/Common/ErrorToast';
import { SuccessToast } from '@/components/Common/SuccessToast';
import { Button, Modal, ModalBody, ModalContent, ModalFooter, ModalHeader } from '@heroui/react';
import { useMemo, useState } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Schedule designs to publish by themselves (Admin → Products).
//   - "One time": every selected design goes live at the same moment.
//   - "Spread":   N designs a day from the start time, either all at that time
//                 each day or spaced evenly through the day.
// Times are entered in the admin's own clock (the browser's time zone). The
// storefront shows a design as new from the moment it goes live.
// ─────────────────────────────────────────────────────────────────────────────

const DAY = 24 * 60 * 60 * 1000;

function authHeaders() {
  const row = document.cookie.split('; ').find((r) => r.startsWith('token='));
  const token = row ? row.split('=').slice(1).join('=') : undefined;
  const h = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}
const api = () => process.env.NEXT_PUBLIC_BASE_API_URL_PROD || process.env.NEXT_PUBLIC_BASE_API_URL;

/** POST /admin/products/publishing — shared by the modal and the bulk bar. */
export async function sendPublishing(body) {
  const res = await fetch(`${api()}/admin/products/publishing`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message || 'Something went wrong');
  return json;
}

/** Tell the admin about designs that cannot go live (nothing to download). */
export function warnNoFiles(names) {
  if (!names?.length) return;
  ErrorToast(
    'Not published: no design files',
    `${names.length} design(s) have no files to download and stay hidden until you upload the .zip: ${names.slice(0, 3).join(', ')}${names.length > 3 ? '…' : ''}`,
    8000,
  );
}

// <input type="datetime-local"> wants "YYYY-MM-DDTHH:mm" in local time.
const toLocalInput = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const nextHour = () => {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  return d;
};
export const prettyTime = (d) =>
  new Date(d).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export default function PublishScheduleModal({ isOpen, onClose, productIds }) {
  const count = productIds.length;
  const [mode, setMode] = useState(count > 1 ? 'spread' : 'once');
  const [start, setStart] = useState(() => toLocalInput(nextHour()));
  const [perDay, setPerDay] = useState(10);
  const [spread, setSpread] = useState(false);
  const [saving, setSaving] = useState(false);

  const plan = useMemo(() => {
    const s = new Date(start);
    if (!start || Number.isNaN(s.getTime())) return null;
    if (mode === 'once') return { first: s, last: s, days: 1 };
    const n = Math.max(1, Math.floor(Number(perDay) || 1));
    const lastIdx = count - 1;
    const gap = spread ? DAY / n : 0;
    const last = new Date(s.getTime() + Math.floor(lastIdx / n) * DAY + (lastIdx % n) * gap);
    return { first: s, last, days: Math.ceil(count / n) };
  }, [start, mode, perDay, spread, count]);

  const save = async () => {
    if (!plan) return ErrorToast('Pick a time', 'Choose the date and time to publish.', 3000);
    if (plan.first.getTime() < Date.now() - 60000)
      return ErrorToast('Pick a time', 'The time must be in the future.', 3000);
    setSaving(true);
    try {
      const body = { ids: productIds, action: 'schedule', at: plan.first.toISOString() };
      if (mode === 'spread') Object.assign(body, { perDay: Math.max(1, Math.floor(Number(perDay) || 1)), spread });
      const json = await sendPublishing(body);
      SuccessToast('Scheduled', json.message, 3000);
      warnNoFiles(json.data?.noFiles);
      onClose(true);
    } catch (err) {
      ErrorToast('Error', err.message, 4000);
    } finally {
      setSaving(false);
    }
  };

  const label = 'mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500';
  const radio = (value, title, text) => (
    <label
      className={`flex cursor-pointer gap-3 rounded-xl border p-3 ${mode === value ? 'border-gray-900 bg-gray-50' : 'border-gray-200'}`}
    >
      <input type='radio' checked={mode === value} onChange={() => setMode(value)} className='mt-1 accent-black' />
      <span>
        <span className='block text-sm font-semibold text-gray-900'>{title}</span>
        <span className='block text-xs text-gray-500'>{text}</span>
      </span>
    </label>
  );

  return (
    <Modal isOpen={isOpen} onClose={() => onClose(false)} size='lg'>
      <ModalContent>
        <ModalHeader>
          Schedule {count} design{count > 1 ? 's' : ''}
        </ModalHeader>
        <ModalBody className='gap-4'>
          {count > 1 && (
            <div className='grid gap-2'>
              {radio('spread', 'A few each day', 'Publish them over several days, in the order you selected them.')}
              {radio('once', 'All at one time', 'Every selected design goes live at the same moment.')}
            </div>
          )}

          <div>
            <label className={label}>{mode === 'spread' ? 'Start' : 'Publish at'}</label>
            <input
              type='datetime-local'
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className='w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm'
            />
            <p className='mt-1 text-xs text-gray-500'>Your own time (this computer&apos;s clock).</p>
          </div>

          {mode === 'spread' && (
            <div className='grid gap-4 sm:grid-cols-2'>
              <div>
                <label className={label}>Designs per day</label>
                <input
                  type='number'
                  min={1}
                  max={500}
                  value={perDay}
                  onChange={(e) => setPerDay(e.target.value)}
                  className='w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm'
                />
              </div>
              <div>
                <label className={label}>Each day</label>
                <select
                  value={spread ? 'spread' : 'together'}
                  onChange={(e) => setSpread(e.target.value === 'spread')}
                  className='w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm'
                >
                  <option value='together'>All at the start time</option>
                  <option value='spread'>Spaced through the day</option>
                </select>
              </div>
            </div>
          )}

          {plan && (
            <div className='rounded-xl bg-gray-50 p-3 text-sm text-gray-700'>
              {mode === 'once' || count === 1 ? (
                <>
                  Goes live <b>{prettyTime(plan.first)}</b>.
                </>
              ) : (
                <>
                  First goes live <b>{prettyTime(plan.first)}</b>, last <b>{prettyTime(plan.last)}</b> ({plan.days}{' '}
                  day{plan.days > 1 ? 's' : ''}).
                </>
              )}
              <span className='mt-1 block text-xs text-gray-500'>
                Each design shows as new from the moment it goes live. You can change or cancel this any time from the
                Scheduled filter.
              </span>
            </div>
          )}
        </ModalBody>
        <ModalFooter>
          <Button variant='light' onPress={() => onClose(false)}>
            Cancel
          </Button>
          <Button className='bg-gray-900 text-white' isLoading={saving} onPress={save}>
            Schedule
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
