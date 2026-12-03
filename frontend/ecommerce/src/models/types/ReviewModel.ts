import type { ReviewSort } from '@/graphql/types';

export type ReviewFilter = { rating?: number | null; withMedia?: boolean; sort?: ReviewSort };
