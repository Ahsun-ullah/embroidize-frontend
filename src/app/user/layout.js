import Footer from '@/components/user/HomePage/Footer';
import { Header } from '@/components/user/HomePage/Header';
import { AuthProvider } from '@/lib/providers/AuthProvider';
import { Divider } from '@heroui/react';
import { Suspense } from 'react';
import OfferDashboardBanner from '@/components/Common/Offer/OfferDashboardBanner';

export default function UserLayout({ children }) {
  return (
    <>
      <Header />
      <Divider />
      <AuthProvider
        protectedRoutes={['/admin','/user']}
        exactProtectedRoutes={[]}
        loginPath='/auth/login'
        defaultRedirect='/'
      >
        {/* useSearchParams inside: keep it from blocking the page. */}
        <Suspense fallback={null}>
          <OfferDashboardBanner />
        </Suspense>
        <main className='admin-content'>{children}</main>
      </AuthProvider>
      <Footer />
    </>
  );
}
