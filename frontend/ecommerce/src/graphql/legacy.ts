import type { Cart, Category, Product, Response, ResponseWithPagination } from '@/models/types';
import type * as G from './types';

const legacyId = (id: string) => id as unknown as number;

export const ok = <T>(data: T, message = 'Success'): Response<T> => ({ data, message, statusCode: 200 });

const pages = (total: number, limit: number) => Math.max(1, Math.ceil(total / Math.max(limit, 1)));

export const paged = <T>(items: T[], page: number, limit: number, total: number): ResponseWithPagination<T> => ({
  data: {
    responseList: items,
    paginationInfo: { page, limit, totalPage: pages(total, limit), totalElement: total },
    totalPage: pages(total, limit),
  },
  message: 'Success',
  statusCode: 200,
});

export function toProduct(p: G.ProductCard | G.Product): Product {
  const full = 'sku' in p ? p : undefined;
  return {
    id: p.id,
    name: p.name,
    slug: p.slug ?? p.id,
    category: full?.categories ?? [],
    description: full?.description ?? '',
    supplier: full?.sellerId ?? '',
    thumbnail: { id: 0, product: p.id, imagePath: p.thumbnail ?? '' },
    image: (full?.images ?? []).map((imagePath, i) => ({ id: i, product: p.id, imagePath })),
    parent: '',
    hasVariant: false,
    brand: full?.brandName ?? '',
    status: full && !full.active ? 'INACTIVE' : 'ACTIVE',
    variant: [],
    attribute: [],
    metadata: { title: p.name, keywords: '', description: full?.description ?? '' },
    price: p.price,
    originalPrice: p.originalPrice,
    discountPercent: p.discountPercent,
    ratingSummary: p.ratingSummary,
    inWishlist: p.inWishlist,
    stockStatus: full?.stock?.status,
  };
}

export function toCart(c: G.Cart, customerId = ''): Cart {
  return {
    id: legacyId(c.id ?? 'current'),
    product: '',
    quantity: c.itemCount,
    name: 'default',
    customerId,
    status: c.checkoutReady ? 'ACTIVE' : 'NEEDS_REVIEW',
    createdDate: new Date(),
    checkoutDate: new Date(),
    cartItems: c.lines.map((l) => ({
      id: legacyId(l.id),
      quantity: l.quantity,
      product: toProduct({
        id: l.product?.id ?? '',
        name: l.product?.name ?? '',
        slug: l.product?.slug ?? null,
        thumbnail: l.product?.thumbnail ?? null,
        price: l.unitPrice ?? { amount: 0, currency: 'VND', formatted: '' },
        originalPrice: l.unitPrice ?? { amount: 0, currency: 'VND', formatted: '' },
        discountPercent: 0,
        ratingSummary: { average: 0, count: 0 },
        inWishlist: false,
      }),
    })),
  };
}

export const toCategory = (c: G.Category): Category => ({
  id: c.id,
  name: c.name,
  slug: c.slug,
  description: c.description ?? '',
  image: c.image,
  children: c.children.map((x) => ({ ...x, description: '', children: [] })),
});
