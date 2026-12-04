import { queryOptions } from '@tanstack/react-query';
import { getAllCategoryJson } from '@/api/categoryApi';
import { CATEGORY_KEY } from '@/utils/constants/queryKey';

/** Cây danh mục. Dùng chung cho prefetch ở server và useQuery ở client để key/hàm luôn khớp nhau. */
export const categoryTreeQuery = () =>
  queryOptions({
    queryKey: [CATEGORY_KEY, 'tree'],
    queryFn: async () => (await getAllCategoryJson()).data,
  });
