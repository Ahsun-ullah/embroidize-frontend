import { accountRedirectHref } from '@/lib/utils/accountTabs';
import { redirect } from 'next/navigation';

// Now a tab of the single account page. This route stays so emails, the
// gateway return URLs and old bookmarks keep working (query string kept).
export default async function MyPlanRedirect({ searchParams }) {
  redirect(accountRedirectHref('my-plan', await searchParams));
}
