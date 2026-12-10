import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import InvoiceView from '@/features/order/components/InvoiceView';
import { getOrderForPage } from '@/features/order/server';
import type { Locale } from '@/lib/locales';

type Props = { params: Promise<{ locale: Locale; orderNumber: string }> };

export default async function InvoicePage({ params }: Props) {
  const { locale, orderNumber } = await params;
  setRequestLocale(locale);

  const order = await getOrderForPage(decodeURIComponent(orderNumber));
  if (!order) notFound();

  return <InvoiceView order={order} locale={locale} />;
}
