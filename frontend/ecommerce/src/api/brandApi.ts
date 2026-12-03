import { gqlWith } from '@/graphql/client';
import { BrandsQuery } from '@/graphql/documents';
import type { Brand } from '@/graphql/types';

export const getBrands = async (): Promise<Brand[]> =>
  (await gqlWith({ anonymous: true, revalidate: 300 }, BrandsQuery)).brands;
