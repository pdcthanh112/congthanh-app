import { gqlWith } from '@/graphql/client';
import { CategoriesQuery } from '@/graphql/documents';
import { ok, toCategory } from '@/graphql/legacy';
import type { Category as GqlCategory } from '@/graphql/types';
import { Category, Response } from '@/models/types';

const CATALOG = { anonymous: true, revalidate: 300 } as const;

export const getAllCategory = async (_page?: number, _limit?: number): Promise<Response<Category[]>> => {
  const { categories } = await gqlWith(CATALOG, CategoriesQuery, { parentId: null });
  return ok(
    categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description ?? '',
      parentId: c.parentId ?? '',
    }))
  );
};

export const getAllCategoryJson = async (): Promise<Response<Category[]>> => {
  const { categories } = await gqlWith(CATALOG, CategoriesQuery, { parentId: null });
  return ok(categories.map(toCategory));
};

export const getRootCategories = async (): Promise<GqlCategory[]> =>
  (await gqlWith(CATALOG, CategoriesQuery, { parentId: null })).categories;
