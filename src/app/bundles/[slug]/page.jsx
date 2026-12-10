import { resolvePerPage } from '@/lib/perPage.server';
import PerPageSelect from '@/components/Common/PerPageSelect';
import { Suspense } from 'react';
import Pagination from '@/components/Common/Pagination'; // Adjust path if needed
import ProductCard from '@/components/Common/ProductCard';
import Footer from '@/components/user/HomePage/Footer';
import Header from '@/components/user/HomePage/Header';
import { BreadCrumb } from '@/features/products/components/BreadCrumb';
import { getSingleBundle } from '@/lib/apis/protected/bundles';
import {
  capitalize,
  preserveParagraphLineBreaks,
} from '@/utils/functions/page';
import { marked } from 'marked';
import { notFound } from 'next/navigation';

export async function generateMetadata({ params }) {
  const { slug } = params;
  const bundleData = await getSingleBundle(slug);

  if (!bundleData) return {};

  const baseUrl = 'https://embroidize.com';
  const imageUrl = bundleData?.image?.url.startsWith('http')
    ? bundleData.image.url
    : `${baseUrl}${bundleData?.image?.url}`;

  return {
    metadataBase: new URL(baseUrl),
    title: bundleData?.meta_title,
    description: bundleData?.meta_description,
    alternates: {
      canonical: `${baseUrl}/bundles/${bundleData?.slug}`,
    },
    openGraph: {
      title: bundleData?.meta_title,
      description: bundleData?.meta_description,
      url: `${baseUrl}/bundles/${bundleData?.slug}`,
      siteName: 'Embroidize',
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: bundleData?.meta_title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: bundleData?.meta_title,
      description: bundleData?.meta_description,
      images: [imageUrl],
    },
  };
}

export default async function SingleBundlePage({ params, searchParams }) {
  const { slug } = params;
  const bundleData = await getSingleBundle(slug);

  if (!bundleData) return notFound();

  // --- Pagination Logic ---
  const perPageData = await resolvePerPage(searchParams?.limit);
  const currentPage = Number(searchParams?.page) || 1;
  const totalProducts = bundleData?.products?.length || 0;
  const totalPages = Math.ceil(totalProducts / perPageData);

  // Calculate slice range [web:21][web:24]
  const startIndex = (currentPage - 1) * perPageData;
  const endIndex = startIndex + perPageData;
  const paginatedProducts =
    bundleData?.products?.slice(startIndex, endIndex) || [];

  return (
    <div className='bg-[#f4f4f4]'>
      <Header />

      <section className='container mx-auto text-black'>
        <BreadCrumb
          items={[
            { label: 'Home', href: '/' },
            { label: 'Bundles', href: '/bundles' },
            {
              label: `${capitalize(bundleData?.name)}`,
              href: `/bundles/${bundleData?.slug}`,
            },
          ]}
        />

        <h1 className='text-center capitalize text-3xl font-bold mt-16 mb-16 text-gray-900'>
          {bundleData?.name}
        </h1>

        {/* <div className='flex justify-center mb-10'>
          <img
            src={
              bundleData?.image?.url.startsWith('http')
                ? bundleData.image.url
                : `https://embroidize.com${bundleData?.image?.url}`
            }
            alt={bundleData?.name}
            className='max-w-4xl w-full h-auto rounded-lg shadow-md'
          />
        </div> */}

        {totalProducts > 20 && (
          <div className='mb-4 flex justify-end'>
            <Suspense fallback={null}>
              <PerPageSelect perPage={perPageData} />
            </Suspense>
          </div>
        )}

        {/* Product Grid */}
        <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-6'>
          {paginatedProducts.length > 0 ? (
            paginatedProducts.map((item, index) => (
              <ProductCard key={item._id} item={item} index={index} />
            ))
          ) : (
            <div className='col-span-full text-center py-10 text-gray-500'>
              No products found in this bundle.
            </div>
          )}
        </div>

        {/* Pagination Component */}
        <div className='mt-12'>
          <Pagination totalPages={totalPages} perPageData={perPageData} />
        </div>

        {/* Description — shown after all products */}
        {bundleData?.description && (
          <div
            className='custom-blog-content  mt-16 mb-12 px-4'
            dangerouslySetInnerHTML={{
              __html: preserveParagraphLineBreaks(
                marked(bundleData.description),
              ),
            }}
          />
        )}
      </section>

      <Footer />
    </div>
  );
}
