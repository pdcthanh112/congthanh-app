import { getTranslations, setRequestLocale } from 'next-intl/server';
import ReturnList from '@/features/return/ReturnList';
import type { Locale } from '@/lib/locales';

export default async function ManageReturnPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('return');
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      <ReturnList />
    </section>
  );
}
