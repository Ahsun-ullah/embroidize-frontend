'use client';
import { readFirstTouch } from '@/lib/analytics/firstTouch';

import Image from 'next/image';
import Link from 'next/link';
import { Suspense, useState } from 'react';

import SocialLoginButtons from '@/components/auth/SocialLoginButtons';
import EmailOtp from '@/components/Common/EmailOtp';
import { ErrorToast } from '@/components/Common/ErrorToast';
import LoadingSpinner from '@/components/Common/LoadingSpinner';
import PasswordInput from '@/components/Common/PasswordInput';
import { SuccessToast } from '@/components/Common/SuccessToast';
import { useFingerprint } from '@/lib/hooks/useFingerprint';
import {
  useGenerateOtpMutation,
  useVerifyExistingUserMutation,
} from '@/lib/redux/public/auth/authSlice';
import { getApiErrorMessage } from '@/lib/utils/authErrors';
import { Input } from '@heroui/react';
import { useRouter, useSearchParams } from 'next/navigation';

const mainLogo = '/logo-black.png';

// Wrapper component to handle search params with Suspense
const RegisterContent = () => {
  const [step, setStep] = useState(1);
  const [userDetailsData, setUserDetailsData] = useState(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  // { expiresInSeconds, resendInSeconds } — drives the countdowns on step 2.
  const [otpMeta, setOtpMeta] = useState(null);

  const router = useRouter();

  // A plain import is fine: this component already renders inside the page's
  // <Suspense>, which is what useSearchParams needs (the old require() bought
  // nothing — the hook ran in render all the same).
  const searchParams = useSearchParams();
  const pathName = searchParams?.get('pathName') || '/';

  const fingerprint = useFingerprint();
  const [generateOtp, { isLoading: otpGenerateIsLoading }] =
    useGenerateOtpMutation();
  const [verifyExistingUser] = useVerifyExistingUserMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Prevent double submission
    if (otpGenerateIsLoading || isTransitioning) return;

    const formData = new FormData(e.currentTarget);

    const data = {
      name: formData.get('name')?.toString().trim() || '',
      email: formData.get('email')?.toString().trim().toLowerCase() || '',
      password: formData.get('password')?.toString() || '',
      fingerprint,
      // Unticked by default: offer emails need an active yes. Stored with the
      // date on the account (backend registerUser).
      marketingOptIn: formData.get('marketingOptIn') === 'on',
      // Where they first came from (Google, Pinterest, an ad...), for the
      // admin "signup source" filter. Undefined when nothing was recorded.
      signupSource: readFirstTouch(),
    };

    // Validate data before proceeding
    if (!data.name || !data.email || !data.password) {
      ErrorToast('Validation Error', 'All fields are required', 3000);
      return;
    }

    // Email validation regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
      ErrorToast('Validation Error', 'Please enter a valid email address', 3000);
      return;
    }

    if (data.password.length < 6) {
      ErrorToast(
        'Validation Error',
        'Password must be at least 6 characters',
        3000,
      );
      return;
    }

    setIsTransitioning(true);

    // ── Is this address already registered? ───────────────────────────────
    //
    // Asked BEFORE a code is sent. Without this a returning customer completed
    // the entire flow — form, wait for the email, type the code — only to be
    // met with "Duplicate key error. The data you are trying to insert already
    // exists." from the unique index. They are now redirected to sign in after
    // one click, and no pointless code is sent.
    //
    // The endpoint answers 200 for "exists" and 404 for "does not", so a 404 is
    // the happy path. Any OTHER failure (offline, server down) is deliberately
    // ignored: a check that cannot run must not block a legitimate signup, and
    // the backend refuses duplicates authoritatively regardless.
    try {
      const existing = await verifyExistingUser({ email: data.email }).unwrap();

      // An alias of an address that is already registered — john+2@gmail.com
      // when john@gmail.com has the account. Both land in the same inbox, so
      // this IS their account; the only thing they need is the address that
      // actually signs in. Naming it is the difference between guidance and the
      // dead end where they try the alias, fail, and ask for a reset link that
      // can never arrive.
      const registeredEmail = existing?.data?.registeredEmail;

      setIsTransitioning(false);
      ErrorToast(
        'Account exists',
        registeredEmail && registeredEmail !== data.email
          ? `This email already has an account. Please sign in with ${registeredEmail}.`
          : 'You already have an account with this email. Please sign in instead.',
        7000,
      );
      router.push(
        `/auth/login?pathName=${encodeURIComponent(pathName)}`,
      );
      return;
    } catch (err) {
      if (err?.status !== 404) {
        console.warn('Existing-user check unavailable:', getApiErrorMessage(err));
      }
      // 404 (or an unavailable check) — carry on and send the code.
    }

    setUserDetailsData(data);

    try {
      const response = await generateOtp({ email: data.email }).unwrap();

      setOtpMeta(response?.data || null);

      SuccessToast(
        'Check your email',
        response?.message || 'We sent a 6-digit code to your email.',
        8000,
      );

      // Small delay to ensure state is set before switching steps
      setTimeout(() => {
        setStep(2);
        setIsTransitioning(false);
      }, 100);
    } catch (err) {
      setIsTransitioning(false);
      ErrorToast(
        'Could not send code',
        getApiErrorMessage(
          err,
          'We could not send your verification code. Please try again.',
        ),
        6000,
      );
    }
  };

  // Show loading state while transitioning between steps
  if (isTransitioning) {
    return (
      <div className='flex flex-col h-screen items-center justify-center gap-4'>
        <LoadingSpinner />
        <p className='text-gray-600'>Preparing verification...</p>
      </div>
    );
  }

  return (
    <div className='flex flex-col h-screen items-center justify-center gap-2 px-4 sm:px-6 lg:px-8'>
      {step === 1 && (
        <div className='w-full max-w-md sm:w-3/4 md:w-2/3 lg:w-1/2 xl:w-1/3 border border-slate-400 rounded-3xl'>
          {/* Logo */}
          <div className='flex flex-col items-center mt-2'>
            <Link href='/' prefetch={false} aria-label='Navigate to homepage'>
              <Image
                src={mainLogo}
                alt='Company Logo'
                priority
                width={150}
                height={150}
              />
            </Link>
          </div>

          <div className='overflow-visible px-6 pb-6'>
            {/* Social Logins */}
            <SocialLoginButtons pathName={pathName} />

            <div className='text-center text-sm text-gray-400'>
              or register with email
            </div>

            {/* Email Registration Form */}
            <form onSubmit={handleSubmit} className='flex flex-col gap-3'>
              <div>
                <label htmlFor='name' className='form-label'>
                  User Name
                </label>
                <Input
                  type='text'
                  name='name'
                  id='name'
                  placeholder='Enter your full name'
                  required
                  aria-required='true'
                  className='form-control mt-2'
                  disabled={otpGenerateIsLoading}
                />
              </div>

              <div>
                <label htmlFor='email' className='form-label'>
                  Email
                </label>
                <Input
                  type='email'
                  name='email'
                  id='email'
                  placeholder='Enter your email'
                  required
                  aria-required='true'
                  className='form-control mt-2'
                  disabled={otpGenerateIsLoading}
                />
              </div>

              <div>
                <label htmlFor='password' className='form-label'>
                  Password
                </label>
                <PasswordInput
                  name='password'
                  id='password'
                  placeholder='Enter password'
                  required
                  aria-required='true'
                  className='form-control mt-2'
                  disabled={otpGenerateIsLoading}
                  minLength={6}
                  autoComplete='new-password'
                />
              </div>

              <label className='flex items-start gap-2 text-sm text-gray-700'>
                <input
                  type='checkbox'
                  name='marketingOptIn'
                  className='mt-1 h-4 w-4 accent-black'
                  disabled={otpGenerateIsLoading}
                />
                <span>
                  Email me new designs and member offers. You can unsubscribe
                  anytime.
                </span>
              </label>

              <p className='text-sm text-gray-500 my-0'>
                By registering, you agree to our{' '}
                <Link
                  href='/terms-and-conditions'
                  target='_blank'
                  className='text-blue-500 underline'
                  prefetch={false}
                >
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link
                  href='/privacy-policy'
                  target='_blank'
                  className='text-blue-500 underline'
                  prefetch={false}
                >
                  Privacy Policy
                </Link>
              </p>

              <div className='w-full flex items-center justify-center'>
                {otpGenerateIsLoading ? (
                  <div role='status' aria-live='polite'>
                    <LoadingSpinner />
                    <span className='sr-only'>Loading...</span>
                  </div>
                ) : (
                  <input
                    type='submit'
                    value='Register'
                    className='button w-full h-10 text-white hover:bg-blue-500 rounded-2xl'
                  />
                )}
              </div>

              <div className='mt-0 text-center'>
                Already have an account?{' '}
                <Link
                  href='/auth/login'
                  className='font-semibold text-blue-500 underline'
                  prefetch={false}
                >
                  Sign In
                </Link>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OTP Step - with extra safety checks */}
      {step === 2 && userDetailsData && (
        <div className='w-full max-w-md'>
          <EmailOtp
            step={step}
            setStep={setStep}
            userDetailsData={userDetailsData}
            pathName={pathName}
            otpMeta={otpMeta}
          />
        </div>
      )}

      {/* Safety net - if step is 2 but data is missing, show error/recovery */}
      {step === 2 && !userDetailsData && (
        <div className='text-center p-6'>
          <p className='text-red-500 mb-4'>
            Something went wrong. Please try again.
          </p>
          <button
            onClick={() => {
              setStep(1);
              setUserDetailsData(null);
            }}
            className='button hover:bg-blue-500 text-white px-6 py-2 rounded-2xl'
          >
            Back to Registration
          </button>
        </div>
      )}

      {/* Footer */}
      <div className='text-center mt-4'>
        <p>&copy; {new Date().getFullYear()} Embroidize.</p>
      </div>
    </div>
  );
};

// Main component with Suspense boundary
const Register = () => {
  return (
    <Suspense
      fallback={
        <div className='flex h-screen items-center justify-center'>
          <LoadingSpinner />
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
};

export default Register;
