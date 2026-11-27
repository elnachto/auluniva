import { cookies, headers } from 'next/headers';
import { localeCookie, resolveLocale } from './catalog';

export async function requestLocale() {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  return resolveLocale(
    cookieStore.get(localeCookie)?.value,
    requestHeaders.get('accept-language') ?? '',
  );
}
