import { getTranslations, setRequestLocale } from 'next-intl/server';
import NotificationSettings from '@/features/notification/NotificationSettings';
import type { Locale } from '@/lib/locales';

export default async function NotificationSettingsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('notification.settings');
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      <NotificationSettings />
    </section>
  );
}
