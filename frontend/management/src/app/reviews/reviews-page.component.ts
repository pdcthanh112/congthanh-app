import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NoticeService } from '../catalog/notice.service';
import { AdminGraphqlService } from '../core/admin-graphql.service';
import { feedback, loaded } from '../core/feedback';
import { formatDateTime } from '../core/format';

type ReviewStatus = 'PUBLISHED' | 'HIDDEN';

interface AdminReview {
  id: string;
  version: number;
  rating: number;
  title: string | null;
  content: string | null;
  mediaUrls: string[];
  authorName: string;
  status: ReviewStatus;
  moderationReason: string | null;
  sellerReply: string | null;
  createdAt: string;
  product: { id: string; name: string };
}

/** Số đánh giá mỗi trang. */
const PAGE_SIZE = 20;
const LIST = `query AdminReviews($page: Int!, $size: Int!, $status: ReviewStatus, $rating: Int, $productId: ID) {
  adminReviews(page: $page, size: $size, status: $status, rating: $rating, productId: $productId) {
    total items { id version rating title content mediaUrls authorName status moderationReason sellerReply createdAt product { id name } }
  } }`;
const MODERATE = `mutation ModerateReview($id: ID!, $status: ReviewStatus!, $reason: String, $version: Int!) {
  moderateReview(id: $id, status: $status, reason: $reason, version: $version) { id } }`;
const REPLY = `mutation ReplyToReview($id: ID!, $reply: String!, $version: Int!) { replyToReview(id: $id, reply: $reply, version: $version) { id } }`;

/** Kiểm duyệt đánh giá: lọc theo trạng thái/số sao/sản phẩm, ẩn (kèm lý do) hoặc hiện lại, trả lời khách. */
@Component({
  selector: 'app-reviews-page',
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
      <label>Số sao
        <select name="rating" [(ngModel)]="rating">
          <option [ngValue]="null">Tất cả</option>
          @for (s of [1, 2, 3, 4, 5]; track s) {
            <option [ngValue]="s">{{ s }} sao</option>
          }
        </select>
      </label>
      <label>Mã sản phẩm <input name="productId" [(ngModel)]="productId" /></label>
      <button type="submit">Lọc</button>
    </form>

    @for (r of reviews(); track r.id) {
      <div class="card">
        <div class="row">
          <strong class="grow">{{ stars(r.rating) }} {{ r.title }}</strong>
          <span [class.error]="r.status === 'HIDDEN'">{{ r.status === 'HIDDEN' ? 'Đã ẩn' : 'Đang hiện' }}</span>
        </div>
        <p class="hint">{{ r.authorName }} · {{ dt(r.createdAt) }} · {{ r.product.name }} <span class="mono">#{{ r.product.id }}</span></p>
        <p>{{ r.content }}</p>
        @if (r.mediaUrls.length) {
          <div class="row">
            @for (url of r.mediaUrls; track url) {
              <a [href]="url" target="_blank" rel="noopener noreferrer">Ảnh/video</a>
            }
          </div>
        }
        @if (r.moderationReason) {
          <p class="error">Lý do ẩn: {{ r.moderationReason }}</p>
        }
        @if (r.sellerReply) {
          <p><em>Phản hồi: {{ r.sellerReply }}</em></p>
        }
        <div class="row">
          <input class="grow" [name]="'reason-' + r.id" [(ngModel)]="reasons[r.id]" placeholder="Lý do ẩn" maxlength="500" />
          @if (r.status === 'PUBLISHED') {
            <button type="button" class="danger" [disabled]="!reasons[r.id]?.trim()" (click)="moderate(r, 'HIDDEN')">Ẩn</button>
          } @else {
            <button type="button" (click)="moderate(r, 'PUBLISHED')">Hiện lại</button>
          }
        </div>
        <div class="row">
          <input class="grow" [name]="'reply-' + r.id" [(ngModel)]="replies[r.id]" placeholder="Trả lời khách" maxlength="2000" />
          <button type="button" class="secondary" [disabled]="!replies[r.id]?.trim()" (click)="reply(r)">Gửi trả lời</button>
        </div>
      </div>
    } @empty {
      <p class="card">Không có đánh giá</p>
    }
    <div class="row card">
      <button type="button" class="secondary" [disabled]="page <= 1" (click)="page = page - 1; load()">Trước</button>
      <span>Trang {{ page }} / {{ pages() }} ({{ total() }} đánh giá)</span>
      <button type="button" class="secondary" [disabled]="page >= pages()" (click)="page = page + 1; load()">Sau</button>
    </div>
  `,
})
export class ReviewsPageComponent implements OnInit {
  private readonly gql = inject(AdminGraphqlService);
  private readonly notices = inject(NoticeService);
  readonly reviews = signal<AdminReview[]>([]);
  readonly total = signal(0);
  status: ReviewStatus | null = null;
  rating: number | null = null;
  productId = '';
  page = 1;
  reasons: Record<string, string | undefined> = {};
  replies: Record<string, string | undefined> = {};

  ngOnInit(): void {
    this.load();
  }

  pages(): number {
    return Math.max(1, Math.ceil(this.total() / PAGE_SIZE));
  }

  moderate(r: AdminReview, status: ReviewStatus): void {
    const reason = status === 'HIDDEN' ? (this.reasons[r.id] ?? '').trim() : null;
    this.gql
      .request(MODERATE, { id: r.id, status, reason, version: r.version })
      .subscribe(feedback(this.notices, status === 'HIDDEN' ? 'Đã ẩn đánh giá' : 'Đã hiện lại đánh giá', () => this.load()));
  }

  reply(r: AdminReview): void {
    this.gql
      .request(REPLY, { id: r.id, reply: (this.replies[r.id] ?? '').trim(), version: r.version })
      .subscribe(feedback(this.notices, 'Đã gửi trả lời', () => this.load()));
  }

  load(): void {
    const variables = { page: this.page, size: PAGE_SIZE, status: this.status, rating: this.rating, productId: this.productId.trim() || null };
    this.gql.request<{ adminReviews: { total: number; items: AdminReview[] } }>(LIST, variables).subscribe(
      loaded(this.notices, (r) => {
        this.reviews.set(r.adminReviews.items);
        this.total.set(r.adminReviews.total);
        this.reasons = {};
        this.replies = {};
      })
    );
  }

  stars(n: number): string {
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }

  dt(iso: string): string {
    return formatDateTime(iso);
  }
}
