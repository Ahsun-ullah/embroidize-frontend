'use client';

import { useLogout } from '@/lib/hooks/useLogout';
import { accountHref } from '@/lib/utils/accountTabs';
import {
  Crown,
  Download,
  Heart,
  Coins,
  LogOut,
  ShoppingBag,
  User,
} from 'lucide-react';

const TABS = [
  { key: 'account', label: 'My Profile', Icon: User },
  { key: 'my-plan', label: 'My Plan', Icon: Crown },
  { key: 'credits', label: 'My Credits', Icon: Coins },
  { key: 'custom-orders', label: 'My Custom Orders', Icon: ShoppingBag },
  { key: 'downloads', label: 'Downloads', Icon: Download },
  { key: 'favourites', label: 'My Favourites', Icon: Heart },
];

/**
 * The account page's tab bar. Each tab is a real link (?tabName=…), so
 * refresh, back/forward, middle-click and "open in new tab" all work. A plain
 * click is handled in place through the History API: Next keeps
 * useSearchParams in sync with pushState, so switching tabs costs no server
 * round trip.
 */
export default function AccountTabs({ activeTab, onSelect }) {
  const logout = useLogout();

  const handleClick = (e, key) => {
    // Let the browser handle new-tab / new-window clicks.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onSelect(key);
  };

  return (
    <nav
      aria-label='Account sections'
      className='-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0'
    >
      <div className='flex min-w-max items-center gap-1 rounded-2xl border border-gray-200 bg-white p-1.5 shadow-sm'>
        {TABS.map(({ key, label, Icon }) => {
          const active = key === activeTab;
          return (
            <a
              key={key}
              href={accountHref(key)}
              onClick={(e) => handleClick(e, key)}
              aria-current={active ? 'page' : undefined}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium transition sm:px-4 sm:text-[15px] ${
                active
                  ? 'bg-pink-50 font-semibold text-pink-600'
                  : 'text-gray-800 hover:bg-gray-50 hover:text-black'
              }`}
            >
              <Icon className='h-[18px] w-[18px] shrink-0' aria-hidden />
              {label}
            </a>
          );
        })}

        <span aria-hidden className='mx-1 h-7 w-px shrink-0 bg-gray-200' />

        <button
          type='button'
          onClick={logout}
          className='flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-900 transition hover:bg-gray-50 sm:px-4 sm:text-[15px]'
        >
          <LogOut className='h-[18px] w-[18px] shrink-0' aria-hidden />
          Log Out
        </button>
      </div>
    </nav>
  );
}
