import { getTranslations, setRequestLocale } from 'next-intl/server';
import SubscriptionList from '@/features/subscription/SubscriptionList';
import type { Locale } from '@/lib/locales';

export default async function SubscriptionPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('subscription');
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      <SubscriptionList />
    </section>
  );
}
