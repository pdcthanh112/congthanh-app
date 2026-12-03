import { redirect } from '@/i18n/routing';
import type { Locale } from '@/lib/locales';

export function redirectToCategory(locale: Locale, slug: string): never {
  redirect({ href: { pathname: '/product', query: { category: slug } }, locale });
  throw new Error('unreachable');
}
