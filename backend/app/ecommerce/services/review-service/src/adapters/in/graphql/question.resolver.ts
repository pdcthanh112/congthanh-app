import { CurrentPrincipal, hasAnyRole, type Principal, Role, Roles } from "@ecommerce/platform";
import { Args, ID, Int, Mutation, Parent, Query, ResolveField, Resolver } from "@nestjs/graphql";
import { type Asker, QuestionService, type QuestionWithAnswers } from "../../../application/question.service.js";
import type { AnswerProps, Question } from "../../../domain/question.js";
import { maskName } from "../../../domain/review.js";
import { AnswerModel, ProductRef, QuestionModel, QuestionPageModel, ReviewStatusGql } from "./types.js";

const isStaff = (p: Principal | undefined) => !!p && hasAnyRole(p, [Role.ADMIN, Role.SUPPORT]);

const askerOf = (p: Principal): Asker => ({ id: p.id, name: p.name ?? p.username ?? "Khách hàng", staff: isStaff(p) });

function toAnswerModel(a: AnswerProps, viewer: Principal | undefined): AnswerModel {
  const visible = a.role !== "CUSTOMER" || isStaff(viewer) || viewer?.id === a.authorId;
  return {
    id: a.id,
    authorName: visible ? a.authorName : maskName(a.authorName),
    role: a.role,
    verifiedBuyer: a.verifiedBuyer,
    content: a.content,
    status: a.status as ReviewStatusGql,
    createdAt: a.createdAt,
  };
}

function toQuestionModel(q: Question, answers: AnswerProps[], viewer: Principal | undefined): QuestionModel {
  const s = q.snapshot();
  const visible = isStaff(viewer) || viewer?.id === s.customerId;
  return {
    id: s.id,
    product: { id: s.productId },
    authorName: visible ? s.authorName : maskName(s.authorName),
    content: s.content,
    status: s.status as ReviewStatusGql,
    answerCount: s.answerCount,
    answers: answers.map((a) => toAnswerModel(a, viewer)),
    createdAt: s.createdAt,
  };
}

const toPage = (res: { items: QuestionWithAnswers[]; total: number }, viewer: Principal | undefined) => ({
  total: res.total,
  items: res.items.map((x) => toQuestionModel(x.question, x.answers, viewer)),
});

@Resolver(() => ProductRef)
export class ProductQuestionsResolver {
  constructor(private readonly service: QuestionService) {}

  @ResolveField(() => QuestionPageModel, { description: "Hỏi đáp về sản phẩm, câu nhiều trả lời trước" })
  async questions(
    @Parent() p: ProductRef,
    @CurrentPrincipal() viewer: Principal | undefined,
    @Args("page", { type: () => Int, defaultValue: 1 }) page: number,
    @Args("size", { type: () => Int, defaultValue: 10 }) size: number,
  ): Promise<QuestionPageModel> {
    const res = await this.service.search({ productId: p.id, limit: size, offset: (Math.max(page, 1) - 1) * size });
    return toPage(res, viewer);
  }
}

@Resolver(() => QuestionModel)
export class QuestionResolver {
  constructor(private readonly questions: QuestionService) {}

  @Query(() => QuestionPageModel, { description: "Backoffice: lọc câu hỏi để kiểm duyệt (gồm cả nội dung đã ẩn)" })
  @Roles(Role.ADMIN, Role.SUPPORT)
  async adminQuestions(
    @CurrentPrincipal() p: Principal,
    @Args("productId", { type: () => ID, nullable: true }) productId?: string,
    @Args("status", { type: () => ReviewStatusGql, nullable: true }) status?: ReviewStatusGql,
    @Args("page", { type: () => Int, defaultValue: 1 }) page = 1,
    @Args("size", { type: () => Int, defaultValue: 20 }) size = 20,
  ): Promise<QuestionPageModel> {
    const res = await this.questions.search({ ...(productId ? { productId } : {}), status: status ?? "ALL", limit: size, offset: (Math.max(page, 1) - 1) * size }, true);
    return toPage(res, p);
  }

  @Mutation(() => QuestionModel, { description: "Đặt câu hỏi về sản phẩm (cần đăng nhập)" })
  async askProductQuestion(@CurrentPrincipal() p: Principal, @Args("productId", { type: () => ID }) productId: string, @Args("content") content: string): Promise<QuestionModel> {
    return toQuestionModel(await this.questions.ask(askerOf(p), productId, content), [], p);
  }

  @Mutation(() => AnswerModel, { description: "Trả lời câu hỏi; người bán và nhân viên được gắn nhãn" })
  async answerProductQuestion(
    @CurrentPrincipal() p: Principal,
    @Args("questionId", { type: () => ID }) questionId: string,
    @Args("content") content: string,
  ): Promise<AnswerModel> {
    return toAnswerModel(await this.questions.answer(askerOf(p), questionId, content), p);
  }

  @Mutation(() => QuestionModel)
  @Roles(Role.ADMIN, Role.SUPPORT)
  async moderateProductQuestion(
    @CurrentPrincipal() p: Principal,
    @Args("id", { type: () => ID }) id: string,
    @Args("status", { type: () => ReviewStatusGql }) status: ReviewStatusGql,
  ): Promise<QuestionModel> {
    return toQuestionModel(await this.questions.moderateQuestion(id, status), [], p);
  }

  @Mutation(() => AnswerModel)
  @Roles(Role.ADMIN, Role.SUPPORT)
  async moderateProductAnswer(
    @CurrentPrincipal() p: Principal,
    @Args("id", { type: () => ID }) id: string,
    @Args("status", { type: () => ReviewStatusGql }) status: ReviewStatusGql,
  ): Promise<AnswerModel> {
    return toAnswerModel(await this.questions.moderateAnswer(id, status), p);
  }
}
