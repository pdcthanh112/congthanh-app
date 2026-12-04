import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NoticeService } from '../catalog/notice.service';
import { feedback, loaded } from '../core/feedback';
import { formatMoney } from '../core/format';
import { LedgerApiService } from './ledger-api.service';
import {
  JournalEntry,
  ManualEntry,
  ManualEntryDraft,
  POSTING_SIDES,
  TrialBalance,
  accountCode,
  emptyManualEntryDraft,
  emptyPosting,
  validateManualEntry,
} from './ledger.models';

/**
 * Sổ cái (ledger-service): bảng cân đối thử, bút toán theo tài khoản hoặc theo chứng từ nguồn, duyệt/từ chối bút toán
 * tay, đề nghị bút toán tay mới và đề nghị đảo bút toán. Người đề nghị không tự duyệt được (ledger-service kiểm).
 */
@Component({
  selector: 'app-ledger-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <form class="card row" (ngSubmit)="loadTrialBalance()">
      <label>Đến ngày <input type="date" name="asOf" [(ngModel)]="asOf" /></label>
      <button type="submit">Xem cân đối thử</button>
      @if (trial(); as t) {
        <strong [class.error]="!t.balanced">{{ t.balanced ? 'Cân' : 'Lệch' }} tại {{ t.asOf }}</strong>
      }
    </form>
    <table>
      <thead><tr><th>Tài khoản</th><th>Loại</th><th class="right">Nợ</th><th class="right">Có</th><th class="right">Số dư</th></tr></thead>
      <tbody>
        @for (a of trial()?.accounts ?? []; track a.account + a.currency) {
          <tr [class.selected]="account === a.account">
            <td class="mono"><a href="" (click)="$event.preventDefault(); account = a.account; loadAccount()">{{ a.account }}</a></td>
            <td>{{ a.type }}</td>
            <td class="right">{{ money(a.debits, a.currency) }}</td>
            <td class="right">{{ money(a.credits, a.currency) }}</td>
            <td class="right">{{ money(a.balance, a.currency) }}</td>
          </tr>
        } @empty {
          <tr><td colspan="5">Chưa có số liệu</td></tr>
        }
      </tbody>
    </table>

    <div class="card grid">
      <form class="row" (ngSubmit)="loadAccount()">
        <label class="grow">Tài khoản <input name="account" [(ngModel)]="account" placeholder="asset:cash:VN" /></label>
        <label>Từ <input type="date" name="from" [(ngModel)]="from" /></label>
        <label>Đến <input type="date" name="to" [(ngModel)]="to" /></label>
        <button type="submit" [disabled]="!account.trim()">Xem bút toán</button>
      </form>
      <form class="row" (ngSubmit)="loadSource()">
        <label>Loại chứng từ <input name="sourceType" [(ngModel)]="sourceType" placeholder="order, refund, manual..." /></label>
        <label class="grow">Id chứng từ <input name="sourceId" [(ngModel)]="sourceId" /></label>
        <button type="submit" [disabled]="!sourceType.trim() || !sourceId.trim()">Tìm theo chứng từ</button>
      </form>
    </div>
    @if (entries(); as list) {
      <div class="card">
        <h3>{{ entriesTitle }}</h3>
        @for (e of list; track e.id) {
          <div class="entry">
            <div class="row">
              <strong class="grow">{{ e.bookingDate }} · {{ e.description }}</strong>
              <span class="mono">{{ e.sourceType }}/{{ e.sourceId }} · {{ e.createdBy }}</span>
              <button type="button" class="secondary" (click)="reversalOf = e; reversalReason = ''">Đề nghị đảo</button>
            </div>
            <table>
              @for (p of e.postings; track $index) {
                <tr>
                  <td class="mono">{{ p.account }}</td>
                  <td class="right">{{ p.side === 'DEBIT' ? money(p.amount, p.currency) : '' }}</td>
                  <td class="right">{{ p.side === 'CREDIT' ? money(p.amount, p.currency) : '' }}</td>
                </tr>
              }
            </table>
          </div>
        } @empty {
          <p class="hint">Không có bút toán.</p>
        }
      </div>
    }
    @if (reversalOf; as e) {
      <form class="card row" (ngSubmit)="proposeReversal(e)">
        <label class="grow">Lý do đảo bút toán {{ e.id }} <input name="reversalReason" [(ngModel)]="reversalReason" maxlength="500" /></label>
        <button type="submit" class="danger" [disabled]="!reversalReason.trim()">Gửi đề nghị đảo</button>
        <button type="button" class="secondary" (click)="reversalOf = null">Huỷ</button>
      </form>
    }

    <div class="card">
      <h3>Bút toán tay chờ duyệt</h3>
      <table>
        <thead><tr><th>Ngày</th><th>Diễn giải</th><th>Dòng</th><th>Người đề nghị</th><th></th></tr></thead>
        <tbody>
          @for (m of pending(); track m.id) {
            <tr>
              <td>{{ m.bookingDate }}</td>
              <td>{{ m.description }}{{ m.reversesEntryId ? ' (đảo ' + m.reversesEntryId + ')' : '' }}</td>
              <td>
                @for (p of m.postings; track $index) {
                  <div class="mono">{{ p.side === 'DEBIT' ? 'Nợ' : 'Có' }} {{ code(p.account) }} {{ money(p.amount, p.currency) }}</div>
                }
              </td>
              <td class="mono">{{ m.maker }}</td>
              <td>
                <div class="row">
                  <button type="button" (click)="approve(m)">Duyệt</button>
                  <button type="button" class="danger" (click)="reject(m)">Từ chối</button>
                </div>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="5">Không có bút toán chờ duyệt</td></tr>
          }
        </tbody>
      </table>
    </div>

    <form class="card grid" (ngSubmit)="propose()">
      <h3 class="wide">Đề nghị bút toán tay</h3>
      <label class="wide">Diễn giải <input name="description" [(ngModel)]="draft.description" maxlength="500" /></label>
      <label>Ngày hạch toán <input type="date" name="bookingDate" [(ngModel)]="draft.bookingDate" /></label>
      <table class="wide">
        <thead><tr><th>Tài khoản</th><th>Nợ/Có</th><th>Số tiền</th><th>Currency</th><th></th></tr></thead>
        <tbody>
          @for (p of draft.postings; track i; let i = $index) {
            <tr>
              <td><input [name]="'acc' + i" [(ngModel)]="p.account" placeholder="asset:cash:VN" /></td>
              <td>
                <select [name]="'side' + i" [(ngModel)]="p.side">
                  @for (s of sides; track s) {
                    <option [value]="s">{{ s === 'DEBIT' ? 'Nợ' : 'Có' }}</option>
                  }
                </select>
              </td>
              <td><input [name]="'amount' + i" [(ngModel)]="p.amount" inputmode="decimal" /></td>
              <td><input [name]="'cur' + i" [(ngModel)]="p.currency" maxlength="3" /></td>
              <td><button type="button" class="secondary" [disabled]="draft.postings.length <= 2" (click)="draft.postings.splice(i, 1)">Bỏ</button></td>
            </tr>
          }
        </tbody>
      </table>
      @for (e of errors(); track e) {
        <p class="error wide">{{ e }}</p>
      }
      <div class="row wide">
        <button type="button" class="secondary" (click)="draft.postings.push(newPosting())">Thêm dòng</button>
        <button type="submit">Gửi đề nghị</button>
      </div>
    </form>
  `,
  styles: `
    .entry {
      margin-bottom: 12px;
    }
  `,
})
export class LedgerPageComponent implements OnInit {
  private readonly api = inject(LedgerApiService);
  private readonly notices = inject(NoticeService);
  readonly sides = POSTING_SIDES;
  readonly code = accountCode;
  readonly trial = signal<TrialBalance | null>(null);
  readonly entries = signal<JournalEntry[] | null>(null);
  readonly pending = signal<ManualEntry[]>([]);
  readonly errors = signal<string[]>([]);
  asOf = '';
  account = '';
  from = '';
  to = '';
  sourceType = '';
  sourceId = '';
  entriesTitle = '';
  reversalOf: JournalEntry | null = null;
  reversalReason = '';
  draft: ManualEntryDraft = emptyManualEntryDraft();

  ngOnInit(): void {
    this.loadTrialBalance();
    this.loadPending();
  }

  loadTrialBalance(): void {
    this.api.trialBalance(this.asOf).subscribe(loaded(this.notices, (t) => this.trial.set(t)));
  }

  loadAccount(): void {
    const account = this.account.trim();
    this.entriesTitle = `Bút toán của ${account}`;
    this.api.accountEntries(account, this.from, this.to).subscribe(loaded(this.notices, (e) => this.entries.set(e)));
  }

  loadSource(): void {
    const sourceType = this.sourceType.trim();
    const sourceId = this.sourceId.trim();
    this.entriesTitle = `Bút toán của chứng từ ${sourceType}/${sourceId}`;
    this.api.entriesBySource(sourceType, sourceId).subscribe(loaded(this.notices, (e) => this.entries.set(e)));
  }

  loadPending(): void {
    this.api.pending().subscribe(loaded(this.notices, (p) => this.pending.set(p)));
  }

  newPosting() {
    return emptyPosting('DEBIT');
  }

  propose(): void {
    const errors = validateManualEntry(this.draft);
    this.errors.set(errors);
    if (errors.length > 0) return;
    this.api.propose(this.draft).subscribe(
      feedback(this.notices, 'Đã gửi đề nghị, chờ người khác duyệt', () => {
        this.draft = emptyManualEntryDraft();
        this.loadPending();
      })
    );
  }

  proposeReversal(e: JournalEntry): void {
    this.api.proposeReversal(e.id, this.reversalReason.trim()).subscribe(
      feedback(this.notices, 'Đã gửi đề nghị đảo, chờ người khác duyệt', () => {
        this.reversalOf = null;
        this.loadPending();
      })
    );
  }

  approve(m: ManualEntry): void {
    if (!window.confirm(`Duyệt bút toán "${m.description}"? Bút toán đã ghi sổ không sửa được, chỉ đảo.`)) return;
    this.api.approve(m.id).subscribe(
      feedback(this.notices, 'Đã duyệt và ghi sổ', () => {
        this.loadPending();
        this.loadTrialBalance();
      })
    );
  }

  reject(m: ManualEntry): void {
    const reason = window.prompt(`Lý do từ chối "${m.description}"?`)?.trim();
    if (!reason) return;
    this.api.reject(m.id, reason).subscribe(feedback(this.notices, 'Đã từ chối', () => this.loadPending()));
  }

  money(amount: number, currency: string): string {
    return formatMoney(amount, currency);
  }
}
