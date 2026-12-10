import 'server-only';
import { cookies } from 'next/headers';
import { DEFAULT_PER_PAGE, PER_PAGE_COOKIE, parsePerPage } from './perPage';

// URL ?limit= first, then the visitor's saved choice, then the default.
export async function resolvePerPage(limitParam) {
  const fromUrl = parsePerPage(limitParam);
  if (fromUrl) return fromUrl;
  const store = await cookies();
  return parsePerPage(store.get(PER_PAGE_COOKIE)?.value) ?? DEFAULT_PER_PAGE;
}
