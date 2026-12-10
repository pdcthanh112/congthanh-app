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

const FACET_PREFIX = { attributes: 'attr.', options: 'opt.' } as const;

const entries = (params: Params): [string, string][] =>
  params instanceof URLSearchParams ? [...params.entries()] : Object.entries(params).flatMap(([k, v]) => (v === undefined ? [] : [[k, Array.isArray(v) ? (v[0] ?? '') : v]]));

function readFacets(params: Params, prefix: string): Record<string, string[]> | undefined {
  const out: Record<string, string[]> = {};
  for (const [k, v] of entries(params)) {
    if (!k.startsWith(prefix) || k.length === prefix.length) continue;
    const values = v.split(',').filter(Boolean);
    if (values.length > 0) out[k.slice(prefix.length)] = values;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function writeFacets(q: Record<string, string>, prefix: string, groups?: Record<string, string[]>) {
  for (const [key, values] of Object.entries(groups ?? {}).sort(([a], [b]) => a.localeCompare(b))) {
    if (values.length > 0) q[`${prefix}${key}`] = [...values].sort().join(',');
  }
}

const parseSort = (v?: string): ProductSort | undefined => PRODUCT_SORTS.find((s) => s === v);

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
    attributes: readFacets(params, FACET_PREFIX.attributes),
    options: readFacets(params, FACET_PREFIX.options),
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
  writeFacets(q, FACET_PREFIX.attributes, filter.attributes);
  writeFacets(q, FACET_PREFIX.options, filter.options);
  return q;
}

export const productListKey = (filter: ProductFilter) => ['product', 'list', filterToQuery(filter)] as const;
