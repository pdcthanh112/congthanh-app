import { setRequestLocale } from 'next-intl/server';
import CompareView from '@/features/compare/components/CompareView';
import type { Locale } from '@/lib/locales';

export default async function ComparePage({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return <CompareView />;
}
