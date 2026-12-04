import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config';
import { Promotion, PromotionPage, PromotionRequest } from './promotions.models';

/** REST promotion-service (ADMIN/SELLER). */
@Injectable({ providedIn: 'root' })
export class PromotionsApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${APP_CONFIG.apiBase}/promotions`;

  /** `active` null là mọi trạng thái; `codePrefix` lọc theo đầu mã (không phân biệt hoa thường). */
  list(active: boolean | null, codePrefix: string, page: number, size: number): Observable<PromotionPage> {
    const params: Record<string, string> = { page: String(page), size: String(size) };
    if (active !== null) params['active'] = String(active);
    if (codePrefix.trim()) params['q'] = codePrefix.trim();
    return this.http.get<PromotionPage>(this.base, { params });
  }

  byCode(code: string): Observable<Promotion> {
    return this.http.get<Promotion>(this.base, { params: { code } });
  }

  save(id: number | null, body: PromotionRequest): Observable<Promotion> {
    return id === null ? this.http.post<Promotion>(this.base, body) : this.http.put<Promotion>(`${this.base}/${id}`, body);
  }

  deactivate(id: number): Observable<void> {
    return this.http.post<void>(`${this.base}/${id}/deactivate`, {});
  }
}
