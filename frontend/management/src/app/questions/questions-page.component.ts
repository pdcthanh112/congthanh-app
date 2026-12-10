import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NoticeService } from '../catalog/notice.service';
import { AdminGraphqlService } from '../core/admin-graphql.service';
import { feedback, loaded } from '../core/feedback';
import { formatDateTime } from '../core/format';

type ReviewStatus = 'PUBLISHED' | 'HIDDEN';
type AnswerRole = 'CUSTOMER' | 'SELLER' | 'STAFF';

interface AdminAnswer {
  id: string;
  content: string;
  authorName: string;
  role: AnswerRole;
  verifiedBuyer: boolean;
  status: ReviewStatus;
  createdAt: string;
}

interface AdminQuestion {
  id: string;
  content: string;
  authorName: string;
  status: ReviewStatus;
  createdAt: string;
  answerCount: number;
  answers: AdminAnswer[];
  product: { id: string; name: string };
}

const ROLE_LABELS: Record<AnswerRole, string> = { CUSTOMER: 'Khách', SELLER: 'Người bán', STAFF: 'Nhân viên' };

/** Số câu hỏi mỗi trang. */
const PAGE_SIZE = 20;
const LIST = `query AdminQuestions($page: Int!, $size: Int!, $status: ReviewStatus, $productId: ID) {
  adminQuestions(page: $page, size: $size, status: $status, productId: $productId) {
    total items { id content authorName status createdAt answerCount product { id name }
      answers { id content authorName role verifiedBuyer status createdAt } }
  } }`;
const MODERATE_QUESTION = `mutation ModerateProductQuestion($id: ID!, $status: ReviewStatus!) {
  moderateProductQuestion(id: $id, status: $status) { id } }`;
const MODERATE_ANSWER = `mutation ModerateProductAnswer($id: ID!, $status: ReviewStatus!) {
  moderateProductAnswer(id: $id, status: $status) { id } }`;

/** Duyệt hỏi đáp sản phẩm: lọc theo trạng thái/sản phẩm, ẩn hoặc hiện lại câu hỏi và từng câu trả lời. */
@Component({
  selector: 'app-questions-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <form class="card row" (ngSubmit)="page = 1; load()">
      <label>Trạng thái
        <select name="status" [(ngModel)]="status">
          <option [ngValue]="null">Tất cả</option>
          <option value="PUBLISHED">Đang hiện</option>
          <option value="HIDDEN">Đã ẩn</option>
        </select>
      </label>
      <label>Mã sản phẩm <input name="productId" [(ngModel)]="productId" /></label>
      <button type="submit">Lọc</button>
    </form>

    @for (q of questions(); track q.id) {
      <div class="card">
        <div class="row">
          <strong class="grow">{{ q.content }}</strong>
          <span [class.error]="q.status === 'HIDDEN'">{{ statusLabel(q.status) }}</span>
          <button type="button" [class.danger]="q.status === 'PUBLISHED'" (click)="moderateQuestion(q)">
            {{ q.status === 'PUBLISHED' ? 'Ẩn câu hỏi' : 'Hiện lại' }}
          </button>
        </div>
        <p class="hint">{{ q.authorName }} · {{ dt(q.createdAt) }} · {{ q.product.name }} <span class="mono">#{{ q.product.id }}</span></p>
        @for (a of q.answers; track a.id) {
          <div class="row">
            <span class="grow" [class.hint]="a.status === 'HIDDEN'">
              <strong>{{ a.authorName }}</strong> ({{ roles[a.role] }}{{ a.verifiedBuyer ? ', đã mua' : '' }}) · {{ dt(a.createdAt) }}: {{ a.content }}
            </span>
            <span [class.error]="a.status === 'HIDDEN'">{{ statusLabel(a.status) }}</span>
            <button type="button" class="secondary" (click)="moderateAnswer(a)">{{ a.status === 'PUBLISHED' ? 'Ẩn' : 'Hiện lại' }}</button>
          </div>
        } @empty {
          <p class="hint">Chưa có câu trả lời</p>
        }
      </div>
    } @empty {
      <p class="card">Không có câu hỏi</p>
    }
    <div class="row card">
      <button type="button" class="secondary" [disabled]="page <= 1" (click)="page = page - 1; load()">Trước</button>
      <span>Trang {{ page }} / {{ pages() }} ({{ total() }} câu hỏi)</span>
      <button type="button" class="secondary" [disabled]="page >= pages()" (click)="page = page + 1; load()">Sau</button>
    </div>
  `,
})
export class QuestionsPageComponent implements OnInit {
  private readonly gql = inject(AdminGraphqlService);
  private readonly notices = inject(NoticeService);
  readonly roles = ROLE_LABELS;
  readonly questions = signal<AdminQuestion[]>([]);
  readonly total = signal(0);
  status: ReviewStatus | null = null;
  productId = '';
  page = 1;

  ngOnInit(): void {
    this.load();
  }

  pages(): number {
    return Math.max(1, Math.ceil(this.total() / PAGE_SIZE));
  }

  moderateQuestion(q: AdminQuestion): void {
    const status = toggled(q.status);
    this.gql
      .request(MODERATE_QUESTION, { id: q.id, status })
      .subscribe(feedback(this.notices, status === 'HIDDEN' ? 'Đã ẩn câu hỏi' : 'Đã hiện lại câu hỏi', () => this.load()));
  }

  moderateAnswer(a: AdminAnswer): void {
    const status = toggled(a.status);
    this.gql
      .request(MODERATE_ANSWER, { id: a.id, status })
      .subscribe(feedback(this.notices, status === 'HIDDEN' ? 'Đã ẩn câu trả lời' : 'Đã hiện lại câu trả lời', () => this.load()));
  }

  load(): void {
    const variables = { page: this.page, size: PAGE_SIZE, status: this.status, productId: this.productId.trim() || null };
    this.gql.request<{ adminQuestions: { total: number; items: AdminQuestion[] } }>(LIST, variables).subscribe(
      loaded(this.notices, (r) => {
        this.questions.set(r.adminQuestions.items);
        this.total.set(r.adminQuestions.total);
      })
    );
  }

  statusLabel(status: ReviewStatus): string {
    return status === 'HIDDEN' ? 'Đã ẩn' : 'Đang hiện';
  }

  dt(iso: string): string {
    return formatDateTime(iso);
  }
}

function toggled(status: ReviewStatus): ReviewStatus {
  return status === 'PUBLISHED' ? 'HIDDEN' : 'PUBLISHED';
}
