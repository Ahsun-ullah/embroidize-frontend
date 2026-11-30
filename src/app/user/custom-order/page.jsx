import { accountRedirectHref } from '@/lib/utils/accountTabs';
import { redirect } from 'next/navigation';

// Now the "My Custom Orders" tab of the single account page. This route stays
// for old links and bookmarks (query string kept). Guests still use /orders.
export default async function UserCustomOrdersRedirect({ searchParams }) {
  redirect(accountRedirectHref('custom-orders', await searchParams));
}
