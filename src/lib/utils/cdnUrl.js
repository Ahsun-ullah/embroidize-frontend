// Product images are stored with the Spaces ORIGIN host in their URL. Served
// from the origin they can crawl along at a few KB/s (measured 2026-12-01: a
// 391 KB product image took 100 s and arrived half-drawn), while the same
// object on the CDN host loads in about a second. Rewrite to the CDN whenever
// an image goes to the browser unoptimized.
const ORIGIN_HOST = 'embroidize-assets.nyc3.digitaloceanspaces.com';
const CDN_HOST = 'embroidize-assets.nyc3.cdn.digitaloceanspaces.com';

export const toCdn = (url) =>
  typeof url === 'string'
    ? url.replace(`//${ORIGIN_HOST}/`, `//${CDN_HOST}/`)
    : url;
