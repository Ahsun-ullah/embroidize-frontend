'use client';

import { userInfoSlice } from '@/lib/redux/common/user/userInfoSlice';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { useDispatch } from 'react-redux';

/** Sign out: drop the auth cookies and the cached user, then go home.
 *  Shared by the header menu and the account page's Log Out tab. */
export function useLogout() {
  const dispatch = useDispatch();
  const router = useRouter();
  return useCallback(() => {
    Cookies.remove('token');
    Cookies.remove('finance_elev');
    dispatch(userInfoSlice.util.resetApiState());
    router.push('/');
  }, [dispatch, router]);
}
