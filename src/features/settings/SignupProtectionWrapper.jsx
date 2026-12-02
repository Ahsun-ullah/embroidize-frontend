'use client';

import { ErrorToast } from '@/components/Common/ErrorToast';
import { SuccessToast } from '@/components/Common/SuccessToast';
import { Button, Input } from '@heroui/react';
import { Plus, ShieldAlert, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

function authHeaders() {
  const row = document.cookie.split('; ').find((r) => r.startsWith('token='));
  const token = row ? row.split('=').slice(1).join('=') : undefined;
  const h = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}
const api = () => process.env.NEXT_PUBLIC_BASE_API_URL_PROD || process.env.NEXT_PUBLIC_BASE_API_URL;

const clean = (v) => String(v || '').trim().toLowerCase().replace(/^.*@/, '').replace(/^\.+|\.+$/g, '');

/**
 * Settings → Signup Protection. The admin's own list of email domains refused
 * at signup — for the next throwaway service a bot moves to — plus the busiest
 * unusual domains of the last 24h, one click to block.
 */
export default function SignupProtectionWrapper() {
  const [domains, setDomains] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [rules, setRules] = useState(null);
  const [input, setInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${api()}/admin/settings/signup-protection`, { headers: authHeaders() });
      const j = await res.json();
      if (!res.ok) throw new Error(j?.message || 'Could not load');
      setDomains(j.data?.blockedEmailDomains || []);
      setSuggestions(j.data?.suggestions || []);
      setRules(j.data?.rules || null);
    } catch (e) {
      ErrorToast('Could not load', e.message, 5000);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (next) => {
    setSaving(true);
    try {
      const res = await fetch(`${api()}/admin/settings/signup-protection`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ blockedEmailDomains: next }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j?.message || 'Could not save');
      setDomains(j.data?.blockedEmailDomains || next);
      SuccessToast('Saved', 'Blocked domains updated. New signups are checked within a minute.', 3000);
      return true;
    } catch (e) {
      ErrorToast('Could not save', e.message, 6000);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const add = async (value) => {
    const d = clean(value);
    if (!d) return;
    if (domains.includes(d)) {
      setInput('');
      return;
    }
    if (await save([...domains, d])) setInput('');
  };

  const remove = (d) => save(domains.filter((x) => x !== d));

  return (
    <div className='space-y-6'>
      <div className='rounded-2xl bg-white p-6 shadow-sm'>
        <h1 className='flex items-center gap-2 text-xl font-bold'>
          <ShieldAlert className='h-5 w-5' aria-hidden /> Signup Protection
        </h1>
        <p className='mt-1 text-sm text-gray-500'>
          Stops bots that create many accounts to take free designs. Add an email domain below and
          new signups with it are refused straight away. No deploy is needed.
        </p>

        <div className='mt-5 flex gap-2'>
          <Input
            value={input}
            onValueChange={setInput}
            placeholder='e.g. catchmail.io'
            onKeyDown={(e) => e.key === 'Enter' && add(input)}
            className='max-w-sm'
          />
          <Button className='bg-black text-white' isLoading={saving} onPress={() => add(input)} startContent={<Plus className='h-4 w-4' />}>
            Block domain
          </Button>
        </div>

        <div className='mt-4 flex flex-wrap gap-2'>
          {loading ? (
            <p className='text-sm text-gray-400'>Loading…</p>
          ) : domains.length ? (
            domains.map((d) => (
              <span key={d} className='inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-sm'>
                {d}
                <button type='button' onClick={() => remove(d)} aria-label={`Unblock ${d}`} className='text-gray-500 hover:text-black'>
                  <X className='h-3.5 w-3.5' />
                </button>
              </span>
            ))
          ) : (
            <p className='text-sm text-gray-400'>No domains added yet. The built-in list of throwaway services still applies.</p>
          )}
        </div>
      </div>

      <div className='rounded-2xl bg-white p-6 shadow-sm'>
        <h2 className='text-base font-bold'>Busiest unusual domains (last 24 hours)</h2>
        <p className='mt-1 text-sm text-gray-500'>
          Signups from domains that are not everyday providers like Gmail or Outlook. A domain with
          dozens of signups in a day is almost always a bot.
        </p>
        <ul className='mt-3 divide-y divide-gray-100'>
          {suggestions.map((s) => (
            <li key={s.domain} className='flex items-center justify-between py-2 text-sm'>
              <span>
                <span className='font-semibold'>{s.domain}</span>
                <span className='ml-2 text-gray-500'>{s.count} signup{s.count === 1 ? '' : 's'}</span>
              </span>
              {domains.includes(s.domain) ? (
                <span className='text-xs text-gray-400'>Blocked</span>
              ) : (
                <Button size='sm' variant='bordered' isDisabled={saving} onPress={() => add(s.domain)}>
                  Block
                </Button>
              )}
            </li>
          ))}
          {!loading && !suggestions.length && <li className='py-2 text-sm text-gray-400'>Nothing unusual today.</li>}
        </ul>
      </div>

      <div className='rounded-2xl bg-white p-6 text-sm text-gray-600 shadow-sm'>
        <h2 className='text-base font-bold text-gray-900'>Automatic protection (always on)</h2>
        <ul className='mt-2 list-disc space-y-1 pl-5'>
          <li>A built-in list of known throwaway email services is refused.</li>
          <li>
            An unusual domain with {rules?.domainMaxPerDay ?? 15} or more signups in 24 hours is refused until
            the day is over. Gmail, Outlook, Yahoo, iCloud and other everyday providers are never refused by this rule.
          </li>
          <li>
            One device opening more than {rules?.fingerprintMaxPerDay ?? 2} accounts in 24 hours is refused, and
            asked to contact support.
          </li>
        </ul>
      </div>
    </div>
  );
}
