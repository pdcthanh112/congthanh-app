import { DomainError } from '@ecommerce/platform/errors';

export type QuestionStatus = 'PUBLISHED' | 'HIDDEN';
/** Ai trả lời: người bán của sản phẩm, nhân viên (ADMIN/SUPPORT) hay khách khác. */
export type AnswerRole = 'SELLER' | 'STAFF' | 'CUSTOMER';

export const MIN_QUESTION = 10;
export const MAX_QUESTION = 1000;
export const MAX_ANSWER = 2000;

export interface QuestionProps {
  id: string;
  productId: string;
  customerId: string;
  authorName: string;
  content: string;
  status: QuestionStatus;
  answerCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface AnswerProps {
  id: string;
  questionId: string;
  authorId: string;
  authorName: string;
  role: AnswerRole;
  /** Khách trả lời đã mua sản phẩm (đơn CONFIRMED). */
  verifiedBuyer: boolean;
  content: string;
  status: QuestionStatus;
  createdAt: Date;
}

function requireText(value: string, field: string, min: number, max: number): string {
  const text = value.trim();
  if (text.length < min) throw DomainError.invalid(`${field} must have at least ${min} characters`);
  if (text.length > max) throw DomainError.invalid(`${field} must have at most ${max} characters`);
  return text;
}

/** Câu hỏi của khách về một sản phẩm; ai đăng nhập cũng hỏi được, không cần đã mua. */
export class Question {
  private constructor(private props: QuestionProps) {}

  static ask(base: Pick<QuestionProps, 'id' | 'productId' | 'customerId' | 'authorName'>, content: string, now: Date) {
    return new Question({
      ...base,
      content: requireText(content, 'question', MIN_QUESTION, MAX_QUESTION),
      status: 'PUBLISHED',
      answerCount: 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  static rehydrate(props: QuestionProps): Question {
    return new Question({ ...props });
  }

  /** Trả lời câu hỏi; câu hỏi đã ẩn thì không nhận câu trả lời mới. */
  answer(base: Omit<AnswerProps, 'questionId' | 'content' | 'status' | 'createdAt'>, content: string, now: Date) {
    if (this.props.status !== 'PUBLISHED') throw DomainError.conflict('question is hidden', 'QUESTION_HIDDEN');
    const answer: AnswerProps = {
      ...base,
      questionId: this.props.id,
      content: requireText(content, 'answer', 1, MAX_ANSWER),
      status: 'PUBLISHED',
      createdAt: now,
    };
    this.props = { ...this.props, answerCount: this.props.answerCount + 1, updatedAt: now };
    return answer;
  }

  moderate(status: QuestionStatus, now: Date): void {
    this.props = { ...this.props, status, updatedAt: now };
  }

  get id() {
    return this.props.id;
  }
  get productId() {
    return this.props.productId;
  }
  get status() {
    return this.props.status;
  }
  snapshot(): Readonly<QuestionProps> {
    return { ...this.props };
  }
}
