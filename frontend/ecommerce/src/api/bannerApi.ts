import { gqlWith } from '@/graphql/client';
import { BannersQuery } from '@/graphql/documents';
import type { Banner } from '@/graphql/types';

const BANNER_REVALIDATE_SECONDS = 60;

export const getBanners = async (): Promise<Banner[]> => (await gqlWith({ anonymous: true, revalidate: BANNER_REVALIDATE_SECONDS }, BannersQuery)).banners;
