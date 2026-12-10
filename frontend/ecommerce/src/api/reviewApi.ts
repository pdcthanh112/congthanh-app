import { gql } from '@/graphql/client';
import {
  AnswerProductQuestionMutation,
  AskProductQuestionMutation,
  DeleteMyReviewMutation,
  EditReviewMutation,
  MarkReviewHelpfulMutation,
  MyPendingReviewsQuery,
  MyReviewsQuery,
  ProductQuestionsQuery,
  ProductReviewsQuery,
  SubmitReviewMutation,
} from '@/graphql/documents';
import type {
  EditReviewInput,
  MyReview,
  PendingReview,
  ProductAnswer,
  ProductQuestion,
  ProductQuestionPage,
  ReviewPage,
  SubmitReviewInput,
} from '@/graphql/types';
import type { ReviewFilter } from '@/models/types';

export const getProductReviews = async (productId: string, filter: ReviewFilter, page: number, size: number): Promise<ReviewPage> => {
  const { product } = await gql(ProductReviewsQuery, {
    productId,
    page,
    size,
    rating: filter.rating || null,
    withMedia: Boolean(filter.withMedia),
    sort: filter.sort ?? 'HELPFUL',
  });
  return product?.reviews ?? { total: 0, items: [] };
};

export const countReviewsWithMedia = async (productId: string): Promise<number> => (await getProductReviews(productId, { withMedia: true }, 1, 1)).total;

export const submitReview = async (input: SubmitReviewInput): Promise<MyReview> => (await gql(SubmitReviewMutation, { input })).submitReview;

export const editReview = async (id: string, input: EditReviewInput, version: number): Promise<MyReview> => (await gql(EditReviewMutation, { id, input, version })).editReview;

export const deleteMyReview = async (id: string): Promise<boolean> => (await gql(DeleteMyReviewMutation, { id })).deleteMyReview;

export const markReviewHelpful = async (id: string): Promise<boolean> => (await gql(MarkReviewHelpfulMutation, { id })).markReviewHelpful;

export const getMyReviews = async (page: number, size: number): Promise<{ total: number; items: MyReview[] }> => (await gql(MyReviewsQuery, { page, size })).myReviews;

export const getMyPendingReviews = async (limit = 50): Promise<PendingReview[]> => (await gql(MyPendingReviewsQuery, { limit })).myPendingReviews;

export const getProductQuestions = async (productId: string, page: number, size: number): Promise<ProductQuestionPage> =>
  (await gql(ProductQuestionsQuery, { productId, page, size })).product?.questions ?? { total: 0, items: [] };

export const askProductQuestion = async (productId: string, content: string): Promise<ProductQuestion> =>
  (await gql(AskProductQuestionMutation, { productId, content })).askProductQuestion;

export const answerProductQuestion = async (questionId: string, content: string): Promise<ProductAnswer> =>
  (await gql(AnswerProductQuestionMutation, { questionId, content })).answerProductQuestion;
