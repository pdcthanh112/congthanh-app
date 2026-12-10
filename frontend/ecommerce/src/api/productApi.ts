import axiosInstance from '@/config/axiosConfig';
import { gql, gqlWith } from '@/graphql/client';
import {
  CategoryQuery,
  ProductDetailQuery,
  ProductQuery,
  ProductRecommendationsQuery,
  ProductsQuery,
  RecommendedForYouQuery,
  SearchCatalogQuery,
  SearchFacetsQuery,
  SearchProductsQuery,
  TrackProductViewMutation,
  TrendingProductsQuery,
} from '@/graphql/documents';
import { paged, toProduct } from '@/graphql/legacy';
import type { FacetFilterInput, FacetGroup, ProductDetail, ProductSearchInput, Recommendation, RecommendationKind } from '@/graphql/types';
import { FlashSaleListing, PaginationParams, Product, ProductFilter, ResponseWithPagination } from '@/models/types';

const CATALOG = { anonymous: true, revalidate: 60 } as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const resolveCategoryId = async (idOrSlug?: string | null) => {
  if (!idOrSlug) return null;
  if (UUID.test(idOrSlug)) return idOrSlug;
  return (await gqlWith(CATALOG, CategoryQuery, { slug: idOrSlug })).category?.id ?? idOrSlug;
};

const matchesRating = (p: Product, filter: ProductFilter) =>
  !filter.rating || (p.ratingSummary?.average ?? 0) >= filter.rating;

const hasPriceFilter = (filter: ProductFilter) =>
  Boolean(filter.currency) && (filter.startPrice !== undefined || filter.endPrice !== undefined);

const toFacetFilters = (groups?: Record<string, string[]>): FacetFilterInput[] | null => {
  const list = Object.entries(groups ?? {})
    .filter(([, values]) => values.length > 0)
    .map(([key, values]) => ({ key, values }));
  return list.length > 0 ? list : null;
};

const needsCatalogSearch = (filter: ProductFilter) =>
  Boolean(
    filter.keyword?.trim() ||
      filter.brand?.length ||
      filter.sort ||
      filter.onSale ||
      hasPriceFilter(filter) ||
      toFacetFilters(filter.attributes) ||
      toFacetFilters(filter.options)
  );

const toSearchInput = async (pagination: PaginationParams, filter: ProductFilter): Promise<ProductSearchInput> => {
  const input: ProductSearchInput = {
    text: filter.keyword?.trim() || null,
    categoryId: await resolveCategoryId(filter.category?.[0]),
    brandIds: filter.brand?.length ? filter.brand : null,
    attributes: toFacetFilters(filter.attributes),
    options: toFacetFilters(filter.options),
    onSale: filter.onSale ?? null,
    sort: filter.sort ?? null,
    page: pagination.page,
    limit: pagination.limit,
  };

  if (hasPriceFilter(filter)) {
    input.currency = filter.currency;
    input.minPrice = filter.startPrice ?? null;
    input.maxPrice = filter.endPrice ?? null;
  }
  return input;
};

export const getAllProduct = async (
  pagination: PaginationParams,
  filter: ProductFilter = {}
): Promise<ResponseWithPagination<Product>> => {
  if (needsCatalogSearch(filter)) {
    const { searchCatalog } = await gqlWith(CATALOG, SearchCatalogQuery, {
      input: await toSearchInput(pagination, filter),
    });
    return paged(
      searchCatalog.items.map(toProduct).filter((p) => matchesRating(p, filter)),
      searchCatalog.page,
      searchCatalog.limit,
      searchCatalog.total
    );
  }
  const { products } = await gqlWith(CATALOG, ProductsQuery, {
    categoryId: await resolveCategoryId(filter.category?.[0]),
    page: pagination.page,
    limit: pagination.limit,
  });
  return paged(
    products.items.map(toProduct).filter((p) => matchesRating(p, filter)),
    products.page,
    products.limit,
    products.totalItems
  );
};

/** Facet thuộc tính và trục variant cho bộ lọc hiện tại (đếm theo kết quả đã lọc, ADR 0030). */
export const getProductFacets = async (filter: ProductFilter): Promise<{ attributes: FacetGroup[]; options: FacetGroup[] }> => {
  const { searchCatalog } = await gqlWith(CATALOG, SearchFacetsQuery, {
    input: await toSearchInput({ page: 1, limit: 1 }, filter),
  });
  return searchCatalog;
};

export const getProductById = async (productId: string): Promise<Product> => {
  const { product } = await gqlWith(CATALOG, ProductQuery, { id: productId });
  if (!product) throw new Error('Product not found');
  return toProduct(product);
};

export const getProductByCategory = async (categoryIdOrSlug: string, page: number, limit: number) => {
  const categoryId = await resolveCategoryId(categoryIdOrSlug);
  const { products } = await gqlWith(CATALOG, ProductsQuery, { categoryId, page: page + 1, limit });
  return paged(products.items.map(toProduct), products.page, products.limit, products.totalItems);
};

export const searchProducts = async (keyword: string): Promise<Product[]> => {
  const { searchProducts } = await gqlWith(CATALOG, SearchProductsQuery, { keyword });
  return searchProducts.map(toProduct);
};

export const getProductDetail = async (slug: string): Promise<ProductDetail | null> =>
  (await gqlWith(CATALOG, ProductDetailQuery, { slug })).product;

export const getProductRecommendations = async (
  productId: string,
  kind: RecommendationKind,
  limit: number
): Promise<Recommendation[]> =>
  (await gql(ProductRecommendationsQuery, { productId, kind, limit })).product?.recommendations ?? [];

export const trackProductView = async (productId: string): Promise<boolean> =>
  (await gql(TrackProductViewMutation, { productId })).trackProductView;

export const getTrendingProducts = async (limit: number, categoryId?: string | null): Promise<Recommendation[]> =>
  (await gqlWith(CATALOG, TrendingProductsQuery, { limit, categoryId: categoryId ?? null })).trendingProducts;

export const getRecommendedForYou = async (limit: number): Promise<Recommendation[]> =>
  (await gql(RecommendedForYouQuery, { limit })).recommendedForYou;

/** Flash sale đang mở hoặc sắp mở; công khai. */
export const getActiveFlashSales = async (): Promise<FlashSaleListing[]> =>
  (await axiosInstance.get<{ data: FlashSaleListing[] }>('flash-sales')).data.data ?? [];

/** Sản phẩm đang giảm giá, giảm nhiều nhất trước (search-service). */
export const getDiscountedProducts = async (limit: number): Promise<Product[]> =>
  (await getAllProduct({ page: 1, limit }, { sort: 'DISCOUNT', onSale: true })).data.responseList;
