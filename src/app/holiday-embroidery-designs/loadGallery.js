import 'server-only';
import { getGalleryDesigns } from '@/lib/apis/public/landingGallery';
import { cache } from 'react';
import { GALLERY_CATEGORIES } from './galleryCategories';

/**
 * Every Q4 category with its 12 live designs. A category whose query returns
 * nothing is dropped (card and slide together) rather than shown empty.
 * cache(): the cards and the slider share one set of requests per page view.
 */
export const loadGalleryCategories = cache(async () => {
  const filled = await Promise.all(
    GALLERY_CATEGORIES.map(async ({ filters, ...c }) => ({
      ...c,
      images: await getGalleryDesigns(filters, 12),
    })),
  );
  return filled.filter((c) => c.images.length > 0);
});
