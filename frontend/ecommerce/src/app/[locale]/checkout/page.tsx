import { setRequestLocale } from 'next-intl/server';
import CheckoutView from '@/features/checkout/components/CheckoutView';
import type { Locale } from '@/lib/locales';

export default async function CheckoutPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CheckoutView />;
}
