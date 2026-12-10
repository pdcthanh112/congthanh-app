import { getTranslations, setRequestLocale } from 'next-intl/server';
import LoyaltyCard from '@/features/wallet/LoyaltyCard';
import LoyaltyHistory from '@/features/wallet/LoyaltyHistory';
import SavedCards from '@/features/wallet/SavedCards';
import StoredValueCard from '@/features/wallet/StoredValueCard';
import type { Locale } from '@/lib/locales';

export default async function WalletPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('wallet');
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      <LoyaltyCard />
      <LoyaltyHistory />
      <StoredValueCard />
      <SavedCards />
    </section>
  );
}
