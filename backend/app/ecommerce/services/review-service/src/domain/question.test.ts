import { describe, expect, it } from 'vitest';
import { Question } from './question.js';

const now = new Date('2026-12-09T00:00:00Z');
const base = { id: 'q1', productId: 'p1', customerId: 'c1', authorName: 'An' };
const answerer = { id: 'a1', authorId: 's1', authorName: 'Shop', role: 'SELLER' as const, verifiedBuyer: false };

describe('Question', () => {
  it('cắt khoảng trắng và từ chối câu hỏi quá ngắn', () => {
    expect(Question.ask(base, '  Pin dùng được bao lâu?  ', now).snapshot().content).toBe('Pin dùng được bao lâu?');
    expect(() => Question.ask(base, 'ngắn', now)).toThrow(/at least/);
  });

  it('trả lời làm tăng số câu trả lời', () => {
    const q = Question.ask(base, 'Có bảo hành không ạ?', now);

    const a = q.answer(answerer, 'Bảo hành 12 tháng', now);

    expect(a.questionId).toBe('q1');
    expect(q.snapshot().answerCount).toBe(1);
  });

  it('không cho trả lời câu hỏi đã ẩn', () => {
    const q = Question.ask(base, 'Có bảo hành không ạ?', now);
    q.moderate('HIDDEN', now);

    expect(() => q.answer(answerer, 'Có', now)).toThrow(/hidden/);
  });

  it('từ chối câu trả lời rỗng', () => {
    const q = Question.ask(base, 'Có bảo hành không ạ?', now);

    expect(() => q.answer(answerer, '   ', now)).toThrow(/answer/);
  });
});
