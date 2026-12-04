import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import ProductDetailView from '@/features/product/components/ProductDetailView';
import { buildProductMetadata, getParentSlug, getProductForPage } from '@/features/product/server';
import { redirect } from '@/i18n/routing';
import type { Locale } from '@/lib/locales';

type Params = Promise<{ slug: string; locale: Locale }>;
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductForPage(slug);
  if (!product) notFound();
  return buildProductMetadata(product, slug);
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { slug, locale } = await params;
  setRequestLocale(locale);
  const { pvid } = await searchParams;

  const product = await getProductForPage(slug);
  if (!product) notFound();
  // Slug của một biến thể: chuyển về trang sản phẩm cha và chọn sẵn biến thể đó.
  if (product.parentId) {
    const parentSlug = await getParentSlug(product.parentId);
    if (!parentSlug) notFound();
    redirect({ href: { pathname: `/product/${parentSlug}`, query: { pvid: product.id } }, locale });
  }

  return <ProductDetailView product={product} pvid={typeof pvid === 'string' ? pvid : null} />;
}
