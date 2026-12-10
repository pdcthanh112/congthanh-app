import { Directive, Field, Float, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import type { ReviewSort } from '../../../application/ports.js';
import type { AnswerRole } from '../../../domain/question.js';
import type { ReviewStatus } from '../../../domain/review.js';

/** Giá trị lấy đúng từ ReviewStatus của domain: thêm/bớt giá trị ở domain mà quên sửa ở đây thì tsc báo lỗi. */
export const ReviewStatusGql = { PUBLISHED: 'PUBLISHED', HIDDEN: 'HIDDEN' } as const satisfies { [K in ReviewStatus]: K };
export type ReviewStatusGql = ReviewStatus;
/** Giá trị lấy đúng từ ReviewSort của domain: thêm/bớt giá trị ở domain mà quên sửa ở đây thì tsc báo lỗi. */
export const ReviewSortGql = { NEWEST: 'NEWEST', HELPFUL: 'HELPFUL', RATING_HIGH: 'RATING_HIGH', RATING_LOW: 'RATING_LOW' } as const satisfies { [K in ReviewSort]: K };
export type ReviewSortGql = ReviewSort;
registerEnumType(ReviewStatusGql, { name: 'ReviewStatus' });
registerEnumType(ReviewSortGql, { name: 'ReviewSort' });
/** Giá trị lấy đúng từ AnswerRole của domain. */
export const AnswerRoleGql = { SELLER: 'SELLER', STAFF: 'STAFF', CUSTOMER: 'CUSTOMER' } as const satisfies { [K in AnswerRole]: K };
export type AnswerRoleGql = AnswerRole;
registerEnumType(AnswerRoleGql, { name: 'AnswerRole' });

@ObjectType('Product')
@Directive('@key(fields: "id")')
export class ProductRef {
  @Field(() => ID) id!: string;
}

@ObjectType('Review')
@Directive('@key(fields: "id")')
export class ReviewModel {
  @Field(() => ID) id!: string;
  @Field(() => ProductRef) product!: ProductRef;
  @Field({ description: 'Tên người viết (đã che bớt với người khác)' }) authorName!: string;
  @Field(() => Int) rating!: number;
  @Field(() => String, { nullable: true }) title!: string | null;
  @Field(() => String, { nullable: true }) content!: string | null;
  @Field(() => [String]) mediaUrls!: string[];
  @Field({ description: 'Luôn true: chỉ người đã mua mới viết được' }) verifiedPurchase!: boolean;
  @Field(() => Int) helpfulCount!: number;
  @Field(() => String, { nullable: true }) sellerReply!: string | null;
  @Field(() => Date, { nullable: true }) repliedAt!: Date | null;
  @Field(() => ReviewStatusGql) status!: ReviewStatusGql;
  @Field(() => String, { nullable: true, description: 'Chỉ tác giả và admin thấy' }) moderationReason!: string | null;
  @Field() createdAt!: Date;
  @Field() updatedAt!: Date;
  @Field(() => Int) version!: number;
}

@ObjectType('ReviewPage')
export class ReviewPageModel {
  @Field(() => [ReviewModel]) items!: ReviewModel[];
  @Field(() => Int) total!: number;
}

@ObjectType('RatingSummary')
export class RatingSummaryModel {
  @Field(() => Float) average!: number;
  @Field(() => Int) count!: number;
  @Field(() => [Int], { description: 'Số lượng theo sao, phần tử 0 = 1 sao ... 4 = 5 sao' }) stars!: number[];
}

@ObjectType('PendingReview', { description: 'Sản phẩm đã mua chưa đánh giá' })
export class PendingReviewModel {
  @Field(() => ID) orderId!: string;
  @Field(() => ProductRef) product!: ProductRef;
  @Field(() => Date, { nullable: true }) purchasedAt!: Date | null;
}

@InputType()
export class SubmitReviewInput {
  @Field(() => ID) orderId!: string;
  @Field(() => ID) productId!: string;
  @Field(() => Int) rating!: number;
  @Field(() => String, { nullable: true }) title?: string | null;
  @Field(() => String, { nullable: true }) content?: string | null;
  @Field(() => [String], { defaultValue: [] }) mediaUrls!: string[];
}

@InputType()
export class EditReviewInput {
  @Field(() => Int) rating!: number;
  @Field(() => String, { nullable: true }) title?: string | null;
  @Field(() => String, { nullable: true }) content?: string | null;
  @Field(() => [String], { defaultValue: [] }) mediaUrls!: string[];
}

@ObjectType('ProductAnswer')
export class AnswerModel {
  @Field(() => ID) id!: string;
  @Field({ description: 'Tên người trả lời (khách khác bị che bớt, người bán và nhân viên giữ nguyên)' })
  authorName!: string;
  @Field(() => AnswerRoleGql) role!: AnswerRoleGql;
  @Field({ description: 'Khách trả lời đã mua sản phẩm' }) verifiedBuyer!: boolean;
  @Field() content!: string;
  @Field(() => ReviewStatusGql) status!: ReviewStatusGql;
  @Field() createdAt!: Date;
}

@ObjectType('ProductQuestion')
export class QuestionModel {
  @Field(() => ID) id!: string;
  @Field(() => ProductRef) product!: ProductRef;
  @Field({ description: 'Tên người hỏi (đã che bớt với người khác)' }) authorName!: string;
  @Field() content!: string;
  @Field(() => ReviewStatusGql) status!: ReviewStatusGql;
  @Field(() => Int) answerCount!: number;
  @Field(() => [AnswerModel]) answers!: AnswerModel[];
  @Field() createdAt!: Date;
}

@ObjectType('ProductQuestionPage')
export class QuestionPageModel {
  @Field(() => [QuestionModel]) items!: QuestionModel[];
  @Field(() => Int) total!: number;
}
