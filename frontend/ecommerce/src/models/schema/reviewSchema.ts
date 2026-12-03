import { z } from 'zod';
import { REVIEW_CONTENT_MAX, REVIEW_TITLE_MAX } from '@/utils/constants/limits';

export const reviewSchema = (t: (key: string) => string) =>
  z.object({
    rating: z.number().int().min(1, t('validation.rating')).max(5),
    title: z.string().trim().max(REVIEW_TITLE_MAX, t('validation.title_too_long')),
    content: z.string().trim().max(REVIEW_CONTENT_MAX, t('validation.content_too_long')),
  });

export type ReviewFormValues = z.infer<ReturnType<typeof reviewSchema>>;
