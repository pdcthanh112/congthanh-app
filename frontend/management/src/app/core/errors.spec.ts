import { HttpErrorResponse } from '@angular/common/http';
import { GraphqlRequestError } from './admin-graphql.service';
import { errorMessage } from './errors';

describe('errorMessage', () => {
  it('lấy detail của ProblemDetail cho lỗi 400', () => {
    const e = new HttpErrorResponse({ status: 400, error: { detail: 'Chất liệu: accepts a single value' } });
    expect(errorMessage(e)).toBe('Chất liệu: accepts a single value');
  });

  it('không lộ chi tiết lỗi 5xx', () => {
    const e = new HttpErrorResponse({ status: 500, error: { detail: 'SQL error at products' } });
    expect(errorMessage(e)).toBe('The server is having trouble, please try again later.');
  });

  it('hiện message của lỗi GraphQL nghiệp vụ', () => {
    expect(errorMessage(new GraphqlRequestError('order ABC cannot be cancelled', 'CONFLICT'))).toBe('order ABC cannot be cancelled');
  });

  it('không lộ message của lỗi GraphQL nội bộ', () => {
    expect(errorMessage(new GraphqlRequestError('connect ECONNREFUSED', 'INTERNAL_SERVER_ERROR'))).toBe(
      'The server is having trouble, please try again later.'
    );
  });
});
