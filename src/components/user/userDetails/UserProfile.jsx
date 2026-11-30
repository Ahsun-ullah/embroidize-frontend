'use client';

import { ErrorToast } from '@/components/Common/ErrorToast';
import LoadingSpinner from '@/components/Common/LoadingSpinner';
import { SuccessToast } from '@/components/Common/SuccessToast';
import {
  useUpdateUserInfoMutation,
  useUserInfoQuery,
} from '@/lib/redux/common/user/userInfoSlice';
import { zodResolver } from '@hookform/resolvers/zod';
import { ImageIcon } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useState } from 'react';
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

// Form schema
const profileSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Invalid email'),
  profile_image: z.any().optional(),
});

export default function ProfileForm() {
  const {
    data: userInfoData,
    isLoading,
    error: fetchError,
    refetch: userInfoRefetch,
  } = useUserInfoQuery();

  const [updateUserInfo, { isLoading: updateUserIsLoading }] =
    useUpdateUserInfoMutation();

  const [previewImage, setPreviewImage] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    setValue,
    reset,
    watch,
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: '',
      email: '',
    },
  });

  const formValues = watch();

  useEffect(() => {
    if (userInfoData) {
      reset({
        name: userInfoData.name ?? '',
        email: userInfoData.email ?? '',
      });
      if (userInfoData.profile_image?.url) {
        setPreviewImage(userInfoData.profile_image.url);
      }
    }
  }, [userInfoData, reset]);

  const onSubmit = async (data) => {
    if (!isDirty && !data.profile_image) {
      SuccessToast('Success', 'No changes to save', 3000);
      return;
    }

    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('email', data.email);
    formData.append('id', userInfoData?._id);

    if (data.profile_image && data.profile_image[0]) {
      formData.append('profile_image', data.profile_image[0]);
    }

    try {
      await updateUserInfo(formData).unwrap();
      userInfoRefetch();
      SuccessToast('Success', 'Profile updated successfully!', 3000);
    } catch (error) {
      ErrorToast(
        'Error',
        error.data?.message || 'Failed to update profile',
        3000,
      );
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const validTypes = ['image/jpeg', 'image/png', 'image/gif'];
      const maxSize = 5 * 1024 * 1024;

      if (!validTypes.includes(file.type)) {
        ErrorToast(
          'Error',
          'Please select a valid image file (JPEG, PNG, or GIF)',
          3000,
        );
        e.target.value = '';
        return;
      }

      if (file.size > maxSize) {
        ErrorToast('Error', 'Image size should be less than 5MB', 3000);
        e.target.value = '';
        return;
      }

      setValue('profile_image', e.target.files, { shouldDirty: true });
      setPreviewImage(URL.createObjectURL(file));
    }
  };

  if (isLoading) {
    return (
      <div className='flex justify-center items-center'>
        <LoadingSpinner />
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className='text-center text-red-500 p-4'>
        Failed to load profile data. Please try again.
      </div>
    );
  }

  const saveDisabled =
    updateUserIsLoading || (!isDirty && !formValues.profile_image);

  return (
    <section className={ACCOUNT_CARD}>
      <div className='border-b border-gray-100 pb-4'>
        <h2 className='text-xl font-bold text-gray-900 sm:text-2xl'>
          Profile Details
        </h2>
        <p className='mt-1 text-sm text-gray-500'>
          Update your personal information.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className='mt-5'>
        {/* Profile Picture */}
        <div className='mb-6 flex items-center gap-5'>
          <div className='h-20 w-20 shrink-0 overflow-hidden rounded-full bg-gray-100 sm:h-24 sm:w-24'>
            <Image
              src={
                previewImage || userInfoData?.profile_image?.url || '/images.jpg'
              }
              alt='Profile'
              width={96}
              height={96}
              className='h-full w-full object-cover'
              onError={(e) => {
                e.target.src = '/images.jpg';
              }}
            />
          </div>

          <div>
            <label className='inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-medium text-gray-900 transition hover:border-gray-900 focus-within:ring-2 focus-within:ring-gray-900/20'>
              <ImageIcon className='h-4 w-4' aria-hidden />
              Change Photo
              <input
                type='file'
                accept='image/jpeg,image/png,image/gif'
                className='sr-only'
                onChange={handleImageChange}
              />
            </label>
            <p className='mt-1.5 text-xs text-gray-500'>
              JPEG, PNG or GIF (max. 5MB)
            </p>
          </div>
        </div>

        {/* Name */}
        <div className='mb-4'>
          <label className={ACCOUNT_LABEL} htmlFor='name'>
            Full Name
          </label>
          <input
            {...register('name')}
            id='name'
            className={ACCOUNT_INPUT}
            placeholder='Enter your full name'
          />
          {errors.name && (
            <p className='mt-1 text-sm text-red-500'>{errors.name.message}</p>
          )}
        </div>

        {/* Email */}
        <div>
          <label className={ACCOUNT_LABEL} htmlFor='email'>
            Email
          </label>
          <input
            {...register('email')}
            id='email'
            type='email'
            className={ACCOUNT_INPUT}
            placeholder='Enter your email'
          />
          {errors.email && (
            <p className='mt-1 text-sm text-red-500'>{errors.email.message}</p>
          )}
        </div>

        <div className='mt-6 flex justify-end border-t border-gray-100 pt-5'>
          <button
            type='submit'
            disabled={saveDisabled}
            className={`${ACCOUNT_BUTTON} ${saveDisabled ? ACCOUNT_BUTTON_OFF : ACCOUNT_BUTTON_ON}`}
          >
            {updateUserIsLoading ? <LoadingSpinner /> : 'Update Profile'}
          </button>
        </div>
      </form>
    </section>
  );
}
