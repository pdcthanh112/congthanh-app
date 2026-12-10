import { getTranslations, setRequestLocale } from 'next-intl/server';
import ConsentSettings from '@/features/privacy/components/ConsentSettings';
import PrivacyRequests from '@/features/privacy/components/PrivacyRequests';
import type { Locale } from '@/lib/locales';

export default async function PrivacyPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('privacy');
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      <ConsentSettings />
      <PrivacyRequests />
    </section>
  );
}
