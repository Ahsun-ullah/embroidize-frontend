/**
 * A live count as marketing copy: "20,000+", "300+", "40+".
 *
 * Rounded DOWN to the largest sensible step (thousands from 1,000, hundreds
 * from 100, tens from 10), so the "+" claim is always literally true. Below 10,
 * or for anything that is not a real number, it returns null — callers then
 * drop the number (or the whole tile) instead of printing a figure nobody can
 * stand behind.
 */
export function countClaim(n) {
  const value = Number(n);
  if (!Number.isFinite(value) || value < 10) return null;
  const step = value >= 1000 ? 1000 : value >= 100 ? 100 : 10;
  return `${(Math.floor(value / step) * step).toLocaleString('en-US')}+`;
}
