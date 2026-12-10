import { getTranslations, setRequestLocale } from 'next-intl/server';
import DealsView from '@/features/deal/components/DealsView';
import type { Locale } from '@/lib/locales';
import { DEAL_TYPES, type DealType } from '@/utils/constants/enum';

type Props = { params: Promise<{ locale: Locale }>; searchParams: Promise<{ type?: string }> };

const parseType = (v?: string): DealType | null => DEAL_TYPES.find((t) => t === v) ?? null;

export async function generateMetadata({ params }: Props) {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'deal' });
  return { title: t('title') };
}

export default async function DealsPage({ params, searchParams }: Props) {
  setRequestLocale((await params).locale);
  return <DealsView type={parseType((await searchParams).type)} />;
}
