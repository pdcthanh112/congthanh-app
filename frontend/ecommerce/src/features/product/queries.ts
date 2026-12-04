import { infiniteQueryOptions } from '@tanstack/react-query';
import { getAllProduct } from '@/api/productApi';
import { ProductFilter } from '@/models/types';
import { PRODUCT_PAGE_SIZE } from '@/utils/constants/limits';
import { productListKey } from './filters';

/**
 * Danh sách sản phẩm theo bộ lọc, tải thêm từng trang. Dùng chung cho prefetch ở server và useInfiniteQuery ở client
 * để key/hàm luôn khớp nhau.
 */
export const productListQuery = (filter: ProductFilter) =>
  infiniteQueryOptions({
    queryKey: productListKey(filter),
    queryFn: async ({ pageParam }) => (await getAllProduct({ page: pageParam, limit: PRODUCT_PAGE_SIZE }, filter)).data,
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.paginationInfo.page < last.paginationInfo.totalPage ? last.paginationInfo.page + 1 : undefined,
  });
