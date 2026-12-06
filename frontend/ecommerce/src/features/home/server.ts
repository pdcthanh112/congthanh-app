import { getBanners } from '@/api/bannerApi';
import { getRootCategories } from '@/api/categoryApi';
import type { Banner, Category } from '@/graphql/types';
import 'server-only';

export async function getHomeBanners(): Promise<Banner[]> {
  try {
    return await getBanners();
  } catch {
    return [];
  }
}

export async function getHomeCategories(): Promise<Category[]> {
  try {
    return await getRootCategories();
  } catch {
    return [];
  }
}
