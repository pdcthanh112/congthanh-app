import { queryOptions } from '@tanstack/react-query';
import { getAllProduct } from '@/api/productApi';
import { PRODUCT_KEY } from '@/utils/constants/queryKey';
import { HOME_PAGE_SIZE } from '@/utils/constants/limits';

/** Dùng chung cho prefetch ở server và useQuery ở client để key/hàm luôn khớp nhau. */
export const homeProductsQuery = (page: number) =>
  queryOptions({
    queryKey: [PRODUCT_KEY, 'home', page],
    queryFn: async () => (await getAllProduct({ page, limit: HOME_PAGE_SIZE })).data,
  });
