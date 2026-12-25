import ProductsTableWrapper from '@/features/products/components/ProductsTableWrapper';
import {
  DEFAULT_PER_PAGE,
  PER_PAGE_OPTIONS,
} from '@/features/products/components/productListPaging';
import { getAllProductsForDashboard } from '@/lib/apis/public/products';

export default async function AllProductsListPage({ searchParams }) {
  const params = await searchParams;

  const page = Number(params?.page) || 1;
  const search = params?.search || '';
  const categoryId = params?.category || '';
  const subCategoryId = params?.sub_category || '';
  // '' = both. Anything else is passed through and validated server-side.
  const status = params?.status || '';
  // Page size is the admin's pick (?per_page=). Only these values: the API caps
  // a page at 100, and anything else in the URL falls back to the default.
  const perPage = PER_PAGE_OPTIONS.includes(Number(params?.per_page))
    ? Number(params.per_page)
    : DEFAULT_PER_PAGE;

  // 2. Fetch Data on the Server
  const { products, totalCount, totalPages } = await getAllProductsForDashboard(
    search,
    page,
    perPage,
    categoryId,
    subCategoryId,
    status,
    { tier: params?.tier || '', sort: params?.sort || '' },
  );


  const columns = [
    { name: 'Admin Choice', uid: 'isAdminChoice' },
    { name: 'SL NO', uid: 'serial_no' },
    { name: 'NAME', uid: 'name' },
    { name: 'CATEGORY', uid: 'category' },
    { name: 'SUB CATEGORY', uid: 'sub_category' },
    { name: 'PRICE', uid: 'price' },
    { name: 'TIER', uid: 'isFree' },
    { name: 'STATUS', uid: 'isActive' },
    { name: 'SKU', uid: 'sku_code' },
    { name: 'ACTIONS', uid: 'actions' },
  ];

  return (
    <>
      <ProductsTableWrapper
        // Pass Data
        initialData={products}
        // Pass Pagination Info
        pagination={{
          total: totalCount,
          page: page,
          totalPages: totalPages,
          limit: perPage,
        }}
        // Pass Configuration
        columns={columns}
        searchableFieldsName={['name', 'category', 'price', 'sub_category']}
      />
    </>
  );
}
