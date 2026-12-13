import { HttpErrorResponse } from '@angular/common/http';
import { GraphqlRequestError } from './admin-graphql.service';

/**
 * Thông báo lỗi cho người dùng. product-service trả ProblemDetail ({detail}) hoặc envelope cũ ({message}); lỗi mạng
 * hay 5xx thì báo chung, không hiện chi tiết nội bộ. Lỗi GraphQL chỉ hiện message của lỗi nghiệp vụ (BAD_USER_INPUT,
 * NOT_FOUND, CONFLICT), mã khác báo chung.
 */
export function errorMessage(error: unknown): string {
  if (error instanceof GraphqlRequestError) return graphqlText(error);
  if (!(error instanceof HttpErrorResponse)) return 'Something went wrong, please try again.';
  if (error.status === 0) return 'Cannot reach the server.';
  if (error.status === 401) return 'Your session has expired, please sign in again.';
  if (error.status === 403) return 'You do not have permission to do this.';
  if (error.status === 409) return conflictText(error) ?? 'This data was just changed by someone else. Reload and try again.';
  if (error.status >= 500) return 'The server is having trouble, please try again later.';
  const body = error.error as { detail?: string; message?: string } | null;
  return body?.detail ?? body?.message ?? 'Invalid request.';
}

function conflictText(error: HttpErrorResponse): string | undefined {
  const body = error.error as { detail?: string; message?: string } | null;
  return body?.detail ?? body?.message;
}

function graphqlText(error: GraphqlRequestError): string {
  switch (error.code) {
    case 'UNAUTHENTICATED':
      return 'Your session has expired, please sign in again.';
    case 'FORBIDDEN':
      return 'You do not have permission to do this.';
    case 'BAD_USER_INPUT':
    case 'NOT_FOUND':
    case 'CONFLICT':
      return error.message;
    default:
      return 'The server is having trouble, please try again later.';
  }
}
