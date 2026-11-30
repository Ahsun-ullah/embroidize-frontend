import UserDetailsComponent from '@/components/user/userDetails/UserDetailsComponent';

export const metadata = {
  title: 'Account settings | Embroidize',
  robots: { index: false, follow: false },
};

// The single account page. The open tab is ?tabName= (read on the client, see
// lib/utils/accountTabs). `search` / `fileType` are set when a product page
// sends the user here because they already own that design in that format —
// pre-filtering the history so the row is on screen rather than buried in a
// paginated list.
export default async function UserDetailsPage({ searchParams }) {
  const { search, fileType } = (await searchParams) || {};

  return (
    <section className='container'>
      <UserDetailsComponent defaultSearch={search} defaultFileType={fileType} />
    </section>
  );
}
