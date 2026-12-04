import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config';
import { AccountBalance, JournalEntry, ManualEntry, ManualEntryDraft, TrialBalance, toManualEntryRequest } from './ledger.models';

/** Số tối đa bút toán tải khi xem một tài khoản. */
const ENTRY_LIMIT = 200;

/** REST ledger-service (role FINANCE hoặc ADMIN). Không có API sửa/xoá bút toán, chỉ đảo qua maker/checker. */
@Injectable({ providedIn: 'root' })
export class LedgerApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${APP_CONFIG.apiBase}/ledger`;

  /** `asOf` rỗng là đến hôm nay (ngày hạch toán theo America/New_York, ADR 0015). */
  trialBalance(asOf: string): Observable<TrialBalance> {
    return this.http.get<TrialBalance>(`${this.base}/trial-balance`, { params: asOf ? { asOf } : {} });
  }

  balance(account: string): Observable<AccountBalance[]> {
    return this.http.get<AccountBalance[]>(`${this.base}/accounts/${encodeURIComponent(account)}/balance`);
  }

  accountEntries(account: string, from: string, to: string): Observable<JournalEntry[]> {
    const params: Record<string, string> = { limit: String(ENTRY_LIMIT) };
    if (from) params['from'] = from;
    if (to) params['to'] = to;
    return this.http.get<JournalEntry[]>(`${this.base}/accounts/${encodeURIComponent(account)}/entries`, { params });
  }

  entriesBySource(sourceType: string, sourceId: string): Observable<JournalEntry[]> {
    return this.http.get<JournalEntry[]>(`${this.base}/entries`, { params: { sourceType, sourceId } });
  }

  pending(): Observable<ManualEntry[]> {
    return this.http.get<ManualEntry[]>(`${this.base}/manual-entries`);
  }

  propose(draft: ManualEntryDraft): Observable<ManualEntry> {
    return this.http.post<ManualEntry>(`${this.base}/manual-entries`, toManualEntryRequest(draft));
  }

  proposeReversal(entryId: string, reason: string): Observable<ManualEntry> {
    return this.http.post<ManualEntry>(`${this.base}/entries/${encodeURIComponent(entryId)}/reversal`, { reason });
  }

  approve(id: string): Observable<{ journalEntryId: string }> {
    return this.http.post<{ journalEntryId: string }>(`${this.base}/manual-entries/${encodeURIComponent(id)}/approve`, {});
  }

  reject(id: string, reason: string): Observable<void> {
    return this.http.post<void>(`${this.base}/manual-entries/${encodeURIComponent(id)}/reject`, { reason });
  }
}
