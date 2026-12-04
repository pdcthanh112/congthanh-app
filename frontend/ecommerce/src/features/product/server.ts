import 'server-only';
import { cache } from 'react';
import type { Metadata } from 'next';
import { getProductById, getProductDetail } from '@/api/productApi';
import type { ProductDetail } from '@/graphql/types';
import { sanitizeRichText } from '@/lib/sanitize';

/** Độ dài mô tả SEO tối đa (Google cắt khoảng 155-160 ký tự). */
const META_DESCRIPTION_MAX = 160;

/**
 * Lấy chi tiết sản phẩm cho trang sản phẩm. Dùng chung cho generateMetadata và page trong cùng một request
 * (React.cache) để không gọi API hai lần. Mô tả được sanitize ngay ở server trước khi đưa xuống client component.
 * Trả null khi không tìm thấy hoặc gọi lỗi.
 */
export const getProductForPage = cache(async (slug: string): Promise<ProductDetail | null> => {
  try {
    const product = await getProductDetail(slug);
    return product && { ...product, description: sanitizeRichText(product.description ?? '') };
  } catch {
    return null;
  }
});

/** Slug của sản phẩm cha, dùng khi slug đang mở là của một biến thể. Trả null khi không lấy được. */
export const getParentSlug = async (parentId: string): Promise<string | null> =>
  (await getProductById(parentId).catch(() => null))?.slug ?? null;

const plainText = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, META_DESCRIPTION_MAX);

/** Metadata SEO/OpenGraph của trang sản phẩm. */
export function buildProductMetadata(product: ProductDetail, slug: string): Metadata {
  const description = plainText(product.description ?? '') || product.name;
  return {
    title: product.name,
    description,
    openGraph: {
      title: product.name,
      description,
      images: product.thumbnail ? [{ url: product.thumbnail }] : [],
    },
    alternates: {
      canonical: process.env.NEXT_PUBLIC_API_URL + '/product/' + slug,
    },
  };
}
