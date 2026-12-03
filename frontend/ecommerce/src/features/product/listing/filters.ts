import type { ProductSort } from '@/graphql/types';
import { ProductFilter } from '@/models/types';
import { PRODUCT_SORTS } from '@/utils/constants/enum';

type Params = URLSearchParams | Record<string, string | string[] | undefined>;

const read = (params: Params, key: string) => {
  const v = params instanceof URLSearchParams ? params.get(key) : params[key];
  return (Array.isArray(v) ? v[0] : v) || undefined;
};

const num = (v?: string) => (v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : undefined);

const CURRENCY = /^[A-Z]{3}$/;

const parseSort = (v?: string): ProductSort | undefined => PRODUCT_SORTS.find((s) => s === v);

/** URL là nguồn sự thật cho bộ lọc: đọc được cả ở server (searchParams) lẫn client (useSearchParams). */
export function parseProductFilter(params: Params): ProductFilter {
  const category = read(params, 'category');
  const brand = read(params, 'brand');
  const currency = read(params, 'currency');
  return {
    keyword: read(params, 'keyword'),
    category: category ? [category] : undefined,
    brand: brand ? brand.split(',').filter(Boolean) : undefined,
    rating: num(read(params, 'rating')),
    startPrice: num(read(params, 'startPrice')),
    endPrice: num(read(params, 'endPrice')),
    currency: currency && CURRENCY.test(currency) ? currency : undefined,
    sort: parseSort(read(params, 'sort')),
  };
}

export function filterToQuery(filter: ProductFilter): Record<string, string> {
  const q: Record<string, string> = {};
  if (filter.keyword) q.keyword = filter.keyword;
  if (filter.category?.[0]) q.category = filter.category[0];
  if (filter.brand?.length) q.brand = filter.brand.join(',');
  if (filter.rating) q.rating = String(filter.rating);
  if (filter.startPrice !== undefined) q.startPrice = String(filter.startPrice);
  if (filter.endPrice !== undefined) q.endPrice = String(filter.endPrice);
  const hasPrice = filter.startPrice !== undefined || filter.endPrice !== undefined;
  if (hasPrice && filter.currency) q.currency = filter.currency;
  if (filter.sort) q.sort = filter.sort;
  return q;
}

/** Key ổn định (không phụ thuộc thứ tự thuộc tính) cho React Query. */
export const productListKey = (filter: ProductFilter) => ['product', 'list', filterToQuery(filter)] as const;
