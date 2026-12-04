import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { APP_CONFIG } from './config';

/** Lỗi GraphQL trả về trong body (HTTP 200) của router backoffice. */
export class GraphqlRequestError extends Error {
  constructor(
    message: string,
    readonly code: string | undefined
  ) {
    super(message);
    this.name = 'GraphqlRequestError';
  }
}

interface GraphqlResponse<T> {
  data?: T | null;
  errors?: { message: string; extensions?: { code?: string } }[];
}

/** Gọi supergraph backoffice (đơn, tồn kho, danh mục, thương hiệu, tag, đánh giá, thông báo, hội thoại). */
@Injectable({ providedIn: 'root' })
export class AdminGraphqlService {
  private readonly http = inject(HttpClient);

  /** Chạy một operation; có lỗi GraphQL thì ném GraphqlRequestError với mã lỗi đầu tiên. */
  request<T>(query: string, variables: Record<string, unknown> = {}): Observable<T> {
    return this.http.post<GraphqlResponse<T>>(APP_CONFIG.adminGraphqlUrl, { query, variables }).pipe(
      map((res) => {
        const first = res.errors?.[0];
        if (first) throw new GraphqlRequestError(first.message, first.extensions?.code);
        if (!res.data) throw new GraphqlRequestError('empty response', undefined);
        return res.data;
      })
    );
  }
}
