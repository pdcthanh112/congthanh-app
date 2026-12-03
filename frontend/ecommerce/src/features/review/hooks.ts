'use client';

import { deleteMyReview, editReview, getMyPendingReviews, getMyReviews, markReviewHelpful, submitReview } from '@/api/reviewApi';
import type { EditReviewInput, SubmitReviewInput } from '@/graphql/types';
import { MY_REVIEW_PAGE_SIZE } from '@/utils/constants/limits';
import { REVIEW_KEY } from '@/utils/constants/queryKey';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';

export const usePendingReviews = () => {
  const { status } = useSession();
  return useQuery({
    queryKey: [REVIEW_KEY, 'pending'],
    queryFn: () => getMyPendingReviews(),
    enabled: status === 'authenticated',
  });
};

export const useMyReviews = (page: number) => {
  const { status } = useSession();
  return useQuery({
    queryKey: [REVIEW_KEY, 'mine', page],
    queryFn: () => getMyReviews(page, MY_REVIEW_PAGE_SIZE),
    enabled: status === 'authenticated',
    placeholderData: keepPreviousData,
  });
};

const useInvalidateReviews = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: [REVIEW_KEY] });
};

export const useSubmitReview = () => {
  const invalidate = useInvalidateReviews();
  return useMutation({ mutationFn: (input: SubmitReviewInput) => submitReview(input), onSuccess: invalidate });
};

export const useEditReview = () => {
  const invalidate = useInvalidateReviews();
  return useMutation({
    mutationFn: ({ id, input, version }: { id: string; input: EditReviewInput; version: number }) => editReview(id, input, version),
    onSuccess: invalidate,
  });
};

export const useDeleteMyReview = () => {
  const invalidate = useInvalidateReviews();
  return useMutation({ mutationFn: (id: string) => deleteMyReview(id), onSuccess: invalidate });
};

export const useMarkReviewHelpful = () => useMutation({ mutationFn: (id: string) => markReviewHelpful(id) });
