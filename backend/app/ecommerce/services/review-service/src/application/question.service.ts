import { DomainError } from '@ecommerce/platform/errors';
import { Inject, Injectable } from '@nestjs/common';
import { type AnswerProps, type AnswerRole, Question, type QuestionStatus } from '../domain/question.js';
import {
  CLOCK,
  type Clock,
  ID_GENERATOR,
  type IdGenerator,
  PRODUCT_DIRECTORY,
  type ProductDirectory,
  type QuestionQuery,
  READ_REPOSITORIES,
  type ReadRepositories,
  UNIT_OF_WORK,
  type UnitOfWork,
} from './ports.js';

/** Số câu hỏi tối đa mỗi trang. */
const MAX_PAGE_SIZE = 50;

export interface Asker {
  id: string;
  name: string;
  /** ADMIN hoặc SUPPORT: câu trả lời gắn nhãn nhân viên. */
  staff: boolean;
}

export interface QuestionWithAnswers {
  question: Question;
  answers: AnswerProps[];
}

/** Hỏi đáp sản phẩm: khách hỏi, người bán/nhân viên/khách khác trả lời, backoffice ẩn nội dung vi phạm. */
@Injectable()
export class QuestionService {
  constructor(
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(READ_REPOSITORIES) private readonly read: ReadRepositories,
    @Inject(PRODUCT_DIRECTORY) private readonly products: ProductDirectory,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
  ) {}

  /** Danh sách câu hỏi kèm câu trả lời; includeHidden chỉ dành cho backoffice. */
  async search(q: QuestionQuery, includeHidden = false): Promise<{ items: QuestionWithAnswers[]; total: number }> {
    const res = await this.read.questions.search({ ...q, limit: Math.min(Math.max(q.limit, 1), MAX_PAGE_SIZE) });
    const answers = await this.read.questions.answersOf(
      res.items.map((x) => x.id),
      includeHidden,
    );
    return { total: res.total, items: res.items.map((question) => ({ question, answers: answers.get(question.id) ?? [] })) };
  }

  async ask(author: Asker, productId: string, content: string): Promise<Question> {
    if (!productId) throw DomainError.invalid('productId is required');
    const question = Question.ask({ id: this.ids.next(), productId, customerId: author.id, authorName: author.name }, content, this.clock.now());
    await this.uow.run((tx) => tx.questions.insert(question));
    return question;
  }

  /** Người bán của sản phẩm và nhân viên trả lời với nhãn riêng; khách đã mua được gắn "đã mua". */
  async answer(author: Asker, questionId: string, content: string): Promise<AnswerProps> {
    const existing = await this.read.questions.findById(questionId);
    if (!existing) throw DomainError.notFound(`question ${questionId} not found`);
    // Gọi product-service ngoài transaction để không giữ kết nối DB khi chờ mạng.
    const [seller, verifiedBuyer] = await Promise.all([this.products.sellerOf(existing.productId), this.read.purchases.hasConfirmed(author.id, existing.productId)]);
    const role: AnswerRole = seller === author.id ? 'SELLER' : author.staff ? 'STAFF' : 'CUSTOMER';
    return this.uow.run(async (tx) => {
      const question = await tx.questions.findById(questionId);
      if (!question) throw DomainError.notFound(`question ${questionId} not found`);
      const answer = question.answer({ id: this.ids.next(), authorId: author.id, authorName: author.name, role, verifiedBuyer }, content, this.clock.now());
      await tx.questions.insertAnswer(answer);
      await tx.questions.update(question);
      return answer;
    });
  }

  async moderateQuestion(questionId: string, status: QuestionStatus): Promise<Question> {
    return this.uow.run(async (tx) => {
      const question = await tx.questions.findById(questionId);
      if (!question) throw DomainError.notFound(`question ${questionId} not found`);
      question.moderate(status, this.clock.now());
      await tx.questions.update(question);
      return question;
    });
  }

  async moderateAnswer(answerId: string, status: QuestionStatus): Promise<AnswerProps> {
    return this.uow.run(async (tx) => {
      const answer = await tx.questions.findAnswer(answerId);
      if (!answer) throw DomainError.notFound(`answer ${answerId} not found`);
      await tx.questions.setAnswerStatus(answerId, status);
      return { ...answer, status };
    });
  }
}
