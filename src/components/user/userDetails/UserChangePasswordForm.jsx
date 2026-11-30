'use client';

import { ErrorToast } from '@/components/Common/ErrorToast';
import LoadingSpinner from '@/components/Common/LoadingSpinner';
import { SuccessToast } from '@/components/Common/SuccessToast';
import { setAuthToken } from '@/lib/auth';
import { useUpdatePasswordMutation } from '@/lib/redux/common/user/userInfoSlice'; // Adjust path
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  ACCOUNT_BUTTON,
  ACCOUNT_BUTTON_OFF,
  ACCOUNT_BUTTON_ON,
  ACCOUNT_CARD,
  ACCOUNT_INPUT,
  ACCOUNT_LABEL,
} from './accountStyles';

const passwordSchema = z.object({
  current_password: z.string().min(6, 'Current password is required'),
  new_password: z.string().min(6, 'New password must be at least 6 characters'),
});

export default function ChangePasswordForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      current_password: '',
      new_password: '',
    },
  });

  const [updatePassword, { isLoading }] = useUpdatePasswordMutation();

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const toggleCurrentPassword = () => setShowCurrentPassword((prev) => !prev);
  const toggleNewPassword = () => setShowNewPassword((prev) => !prev);

  const onSubmit = async (data) => {
    try {
      const response = await updatePassword(data).unwrap();
      // Changing the password revokes every session issued before it, including
      // this one. The server hands back a token stamped with the new session
      // version — store it, or the next request from THIS tab is rejected and
      // the user is signed out by their own password change.
      const refreshedToken = response?.data?.token;
      if (refreshedToken) setAuthToken(refreshedToken);
      SuccessToast('Success', 'Password updated successfully!', 3000);
      reset();
    } catch (error) {
      ErrorToast(
        'Error',
        error.data?.message || 'Failed to update password',
        3000,
      );
    }
  };

  return (
    <section className={ACCOUNT_CARD}>
      <div className='border-b border-gray-100 pb-4'>
        <h2 className='text-xl font-bold text-gray-900 sm:text-2xl'>
          Change Password
        </h2>
        <p className='mt-1 text-sm text-gray-500'>
          Changing it signs you out on your other devices.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className='mt-5'>
        {/* Current Password */}
        <div className='mb-4 relative'>
          <label className={ACCOUNT_LABEL} htmlFor='current_password'>
            Current Password
          </label>
          <input
            type={showCurrentPassword ? 'text' : 'password'}
            id='current_password'
            {...register('current_password')}
            className={`${ACCOUNT_INPUT} pr-12`}
            placeholder='Enter current password'
          />
          <button
            type='button'
            aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
            className='absolute right-3 top-[34px] text-gray-500'
            onClick={toggleCurrentPassword}
          >
            {showCurrentPassword ? (
              <i className='ri-eye-off-fill text-2xl' />
            ) : (
              <i className='ri-eye-close-fill text-2xl' />
            )}
          </button>
          {errors.current_password && (
            <p className='text-red-500 text-sm mt-1'>
              {errors.current_password.message}
            </p>
          )}
        </div>

        {/* New Password */}
        <div className='relative'>
          <label className={ACCOUNT_LABEL} htmlFor='new_password'>
            New Password
          </label>
          <input
            type={showNewPassword ? 'text' : 'password'}
            id='new_password'
            {...register('new_password')}
            className={`${ACCOUNT_INPUT} pr-12`}
            placeholder='Enter new password'
          />
          <button
            type='button'
            aria-label={showNewPassword ? 'Hide password' : 'Show password'}
            className='absolute right-3 top-[34px] text-gray-500'
            onClick={toggleNewPassword}
          >
            {showNewPassword ? (
              <i className='ri-eye-off-fill text-2xl' />
            ) : (
              <i className='ri-eye-close-fill text-2xl' />
            )}
          </button>
          {errors.new_password && (
            <p className='text-red-500 text-sm mt-1'>
              {errors.new_password.message}
            </p>
          )}
        </div>

        <div className='mt-6 flex justify-end border-t border-gray-100 pt-5'>
          <button
            type='submit'
            disabled={isLoading || !isDirty}
            className={`${ACCOUNT_BUTTON} ${isLoading || !isDirty ? ACCOUNT_BUTTON_OFF : ACCOUNT_BUTTON_ON}`}
          >
            {isLoading ? <LoadingSpinner /> : 'Update Password'}
          </button>
        </div>
      </form>
    </section>
  );
}
