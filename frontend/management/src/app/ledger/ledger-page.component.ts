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
      <label>As of <input type="date" name="asOf" [(ngModel)]="asOf" /></label>
      <button type="submit">View trial balance</button>
      @if (trial(); as t) {
        <strong [class.error]="!t.balanced">{{ t.balanced ? 'Balanced' : 'Unbalanced' }} as of {{ t.asOf }}</strong>
      }
    </form>
    <table>
      <thead><tr><th>Account</th><th>Type</th><th class="right">Debit</th><th class="right">Credit</th><th class="right">Balance</th></tr></thead>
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
          <tr><td colspan="5">No data yet</td></tr>
        }
      </tbody>
    </table>

    <div class="card grid">
      <form class="row" (ngSubmit)="loadAccount()">
        <label class="grow">Account <input name="account" [(ngModel)]="account" placeholder="asset:cash:VN" /></label>
        <label>From <input type="date" name="from" [(ngModel)]="from" /></label>
        <label>To <input type="date" name="to" [(ngModel)]="to" /></label>
        <button type="submit" [disabled]="!account.trim()">View entries</button>
      </form>
      <form class="row" (ngSubmit)="loadSource()">
        <label>Source type <input name="sourceType" [(ngModel)]="sourceType" placeholder="order, refund, manual..." /></label>
        <label class="grow">Source id <input name="sourceId" [(ngModel)]="sourceId" /></label>
        <button type="submit" [disabled]="!sourceType.trim() || !sourceId.trim()">Find by source</button>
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
              <button type="button" class="secondary" (click)="reversalOf = e; reversalReason = ''">Propose reversal</button>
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
          <p class="hint">No entries.</p>
        }
      </div>
    }
    @if (reversalOf; as e) {
      <form class="card row" (ngSubmit)="proposeReversal(e)">
        <label class="grow">Reason to reverse entry {{ e.id }} <input name="reversalReason" [(ngModel)]="reversalReason" maxlength="500" /></label>
        <button type="submit" class="danger" [disabled]="!reversalReason.trim()">Submit reversal</button>
        <button type="button" class="secondary" (click)="reversalOf = null">Cancel</button>
      </form>
    }

    <div class="card">
      <h3>Manual entries pending approval</h3>
      <table>
        <thead><tr><th>Date</th><th>Description</th><th>Lines</th><th>Proposed by</th><th></th></tr></thead>
        <tbody>
          @for (m of pending(); track m.id) {
            <tr>
              <td>{{ m.bookingDate }}</td>
              <td>{{ m.description }}{{ m.reversesEntryId ? ' (reverses ' + m.reversesEntryId + ')' : '' }}</td>
              <td>
                @for (p of m.postings; track $index) {
                  <div class="mono">{{ p.side === 'DEBIT' ? 'Debit' : 'Credit' }} {{ code(p.account) }} {{ money(p.amount, p.currency) }}</div>
                }
              </td>
              <td class="mono">{{ m.maker }}</td>
              <td>
                <div class="row">
                  <button type="button" (click)="approve(m)">Approve</button>
                  <button type="button" class="danger" (click)="reject(m)">Reject</button>
                </div>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="5">No entries pending approval</td></tr>
          }
        </tbody>
      </table>
    </div>

    <form class="card grid" (ngSubmit)="propose()">
      <h3 class="wide">Propose manual entry</h3>
      <label class="wide">Description <input name="description" [(ngModel)]="draft.description" maxlength="500" /></label>
      <label>Booking date <input type="date" name="bookingDate" [(ngModel)]="draft.bookingDate" /></label>
      <table class="wide">
        <thead><tr><th>Account</th><th>Debit/Credit</th><th>Amount</th><th>Currency</th><th></th></tr></thead>
        <tbody>
          @for (p of draft.postings; track i; let i = $index) {
            <tr>
              <td><input [name]="'acc' + i" [(ngModel)]="p.account" placeholder="asset:cash:VN" /></td>
              <td>
                <select [name]="'side' + i" [(ngModel)]="p.side">
                  @for (s of sides; track s) {
                    <option [value]="s">{{ s === 'DEBIT' ? 'Debit' : 'Credit' }}</option>
                  }
                </select>
              </td>
              <td><input [name]="'amount' + i" [(ngModel)]="p.amount" inputmode="decimal" /></td>
              <td><input [name]="'cur' + i" [(ngModel)]="p.currency" maxlength="3" /></td>
              <td><button type="button" class="secondary" [disabled]="draft.postings.length <= 2" (click)="draft.postings.splice(i, 1)">Remove</button></td>
            </tr>
          }
        </tbody>
      </table>
      @for (e of errors(); track e) {
        <p class="error wide">{{ e }}</p>
      }
      <div class="row wide">
        <button type="button" class="secondary" (click)="draft.postings.push(newPosting())">Add row</button>
        <button type="submit">Submit proposal</button>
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
    this.entriesTitle = `Entries for ${account}`;
    this.api.accountEntries(account, this.from, this.to).subscribe(loaded(this.notices, (e) => this.entries.set(e)));
  }

  loadSource(): void {
    const sourceType = this.sourceType.trim();
    const sourceId = this.sourceId.trim();
    this.entriesTitle = `Entries for source ${sourceType}/${sourceId}`;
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
      feedback(this.notices, 'Proposal submitted, awaiting another approver', () => {
        this.draft = emptyManualEntryDraft();
        this.loadPending();
      })
    );
  }

  proposeReversal(e: JournalEntry): void {
    this.api.proposeReversal(e.id, this.reversalReason.trim()).subscribe(
      feedback(this.notices, 'Reversal submitted, awaiting another approver', () => {
        this.reversalOf = null;
        this.loadPending();
      })
    );
  }

  approve(m: ManualEntry): void {
    if (!window.confirm(`Approve entry "${m.description}"? Posted entries cannot be edited, only reversed.`)) return;
    this.api.approve(m.id).subscribe(
      feedback(this.notices, 'Approved and posted', () => {
        this.loadPending();
        this.loadTrialBalance();
      })
    );
  }

  reject(m: ManualEntry): void {
    const reason = window.prompt(`Reason for rejecting "${m.description}"?`)?.trim();
    if (!reason) return;
    this.api.reject(m.id, reason).subscribe(feedback(this.notices, 'Rejected', () => this.loadPending()));
  }

  money(amount: number, currency: string): string {
    return formatMoney(amount, currency);
  }
}
