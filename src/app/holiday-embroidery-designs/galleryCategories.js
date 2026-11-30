// The five Q4 categories behind the "Designs for Every Q4 Moment" cards and
// the gallery slider below them. Both read this list, so a card's
// "See These Designs" link and the slide it opens can never drift apart.
//
// The designs themselves are LIVE: each category is a query against the real
// catalogue (loadGallery.js), not a typed list of image URLs. `filters` are the
// /public/product listing params; the subcategory slugs are the real ones in
// Admin → Categories. There is no "gifts" subcategory, so Holiday Gifts is a
// relevance-ranked "christmas gift" search.
export const GALLERY_CATEGORIES = [
  {
    id: 'halloween',
    label: 'Halloween',
    title: ['Halloween', 'Embroidery'],
    text: 'Pumpkins, ghosts, witches, spooky sayings, trick-or-treat designs and more.',
    filters: { sub_category: 'halloween-embroidery-designs', sort: 'popular' },
  },
  {
    id: 'fall-thanksgiving',
    label: 'Fall & Thanksgiving',
    title: ['Fall & Thanksgiving', 'Designs'],
    text: 'Autumn leaves, gratitude sayings, turkeys, harvest themes and more.',
    filters: { sub_category: 'thanksgiving-embroidery-designs', sort: 'popular' },
  },
  {
    id: 'christmas',
    label: 'Christmas',
    title: ['Christmas', 'Embroidery'],
    text: 'Christmas trees, Santa, reindeer, ornaments, festive sayings and more.',
    filters: { sub_category: 'christmas-embroidery-designs', sort: 'popular' },
  },
  {
    id: 'holiday-gifts',
    label: 'Holiday Gifts',
    title: ['Holiday Gift', 'Projects'],
    text: 'Monograms, names, gift bags, towels, apparel, home décor and more.',
    filters: { search: 'christmas gift', sort: 'relevance' },
  },
  {
    id: 'new-year',
    label: 'New Year',
    title: ['New Year', 'Designs'],
    text: 'Celebration graphics, festive typography, fireworks and more.',
    filters: { sub_category: 'new-years-eve-embroidery-designs', sort: 'popular' },
  },
];

export const galleryHref = (id) => `#gallery-${id}`;
