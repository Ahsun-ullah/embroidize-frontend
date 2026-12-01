'use client';

import { centsToMoney } from '@/lib/hooks/useMyBilling';
import { formatDate } from '@/utils/functions/page';

/**
 * Every payment the customer actually made — first purchase, renewals, credit
 * packs, manual payments — with the amount that really left their card.
 */
export default function PaymentsCard({ billing }) {
  const payments = billing?.payments || [];
  if (!payments.length && !billing?.gatewayUnavailable) return null;

  return (
    <div className='bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm'>
      <div className='px-6 py-4 border-b border-slate-50'>
        <h2 className='text-sm font-bold text-slate-700 uppercase tracking-widest'>Payments</h2>
      </div>
      {payments.length > 0 && (
        <ul className='divide-y divide-slate-50'>
          {payments.map((p) => (
            <li key={p.id} className='flex items-start justify-between gap-4 px-6 py-4'>
              <div className='min-w-0'>
                <p className='text-sm font-semibold text-slate-800'>{p.description}</p>
                <p className='mt-0.5 text-xs text-slate-500'>
                  {[p.date ? formatDate(p.date) : null, p.method, p.detail].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className='shrink-0 text-right'>
                <p className='text-sm font-bold text-slate-900'>{centsToMoney(p.paidCents, p.currency)}</p>
                {p.taxCents > 0 && (
                  <p className='text-xs text-slate-400'>incl. {centsToMoney(p.taxCents, p.currency)} tax</p>
                )}
                {p.refundedCents > 0 && (
                  <p className='text-xs font-semibold text-red-500'>
                    {p.refundedCents >= p.paidCents ? 'Refunded' : `${centsToMoney(p.refundedCents, p.currency)} refunded`}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {billing?.gatewayUnavailable && (
        <p className='px-6 py-3 text-xs text-slate-400'>
          Renewal payments could not be loaded right now. Your card receipts from Creem list every charge.
        </p>
      )}
    </div>
  );
}
