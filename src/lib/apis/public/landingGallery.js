import 'server-only';
import { unstable_rethrow } from 'next/navigation';
import { getProducts } from './products';

// Landing-page galleries ("See What You Can Create") are filled with LIVE
// published designs from the catalogue instead of a hand-typed list of image
// URLs, so new uploads show up on their own and an unpublished design can
// never linger on a paid-traffic page.
//
// Images are served from the CDN host. A product image stored on the Spaces
// ORIGIN host is rewritten to the CDN: the origin took 35–94 s per image on
// the holiday page, which is why the hand-picked lists were CDN-only.
const ORIGIN_HOST = 'embroidize-assets.nyc3.digitaloceanspaces.com';
const CDN_HOST = 'embroidize-assets.nyc3.cdn.digitaloceanspaces.com';

const toCdn = (url) =>
  typeof url === 'string' ? url.replace(`//${ORIGIN_HOST}/`, `//${CDN_HOST}/`) : '';

/**
 * Up to `limit` designs matching the public listing `filters`
 * (category / sub_category / search / sort), as gallery tiles.
 * Never throws: a failed fetch returns [] and the caller hides that block.
 */
export async function getGalleryDesigns(filters, limit = 12) {
  try {
    const { products } = await getProducts(
      filters.search || '',
      1,
      limit,
      Object.fromEntries(
        Object.entries(filters).filter(([k]) => k !== 'search'),
      ),
    );
    return (products || [])
      .filter((p) => p?.image?.url && p?.slug)
      .map((p) => ({
        id: p._id || p.slug,
        src: toCdn(p.image.url),
        alt: p.name || 'Embroidery design',
        href: `/product/${p.slug}`,
      }));
  } catch (error) {
    // Next signals dynamic rendering by throwing; let that through.
    unstable_rethrow(error);
    console.error('Landing gallery fetch failed:', filters, error?.message);
    return [];
  }
}

/**
 * Deal designs from several listings round-robin (A1, B1, C1, A2, B2 …), so
 * neighbouring tiles come from different themes, dropping duplicates.
 */
export async function getMixedGalleryDesigns(filterList, perList, total) {
  const lists = await Promise.all(
    filterList.map((f) => getGalleryDesigns(f, perList)),
  );
  const seen = new Set();
  const out = [];
  for (let i = 0; i < perList && out.length < total; i++) {
    for (const list of lists) {
      const d = list[i];
      if (d && !seen.has(d.id)) {
        seen.add(d.id);
        out.push(d);
        if (out.length >= total) break;
      }
    }
  }
  return out;
}
