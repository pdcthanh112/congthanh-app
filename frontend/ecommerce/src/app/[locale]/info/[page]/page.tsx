import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import InfoPageView from '@/features/info/components/InfoPageView';
import { isValidLocale, locales } from '@/lib/locales';
import { INFO_PAGES, type InfoPage } from '@/utils/constants/path';

type Props = { params: Promise<{ locale: string; page: string }> };

const parsePage = (v: string): InfoPage | undefined => INFO_PAGES.find((p) => p === v);

export function generateStaticParams() {
  return locales.flatMap((locale) => INFO_PAGES.map((page) => ({ locale, page })));
}

export async function generateMetadata({ params }: Props) {
  const { locale, page } = await params;
  const info = parsePage(page);
  if (!info || !isValidLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'info' });
  return { title: t(`${info}.title`), description: t(`${info}.intro`) };
}

export default async function InfoPage({ params }: Props) {
  const { locale, page } = await params;
  const info = parsePage(page);
  if (!info || !isValidLocale(locale)) notFound();
  setRequestLocale(locale);
  return <InfoPageView page={info} />;
}
