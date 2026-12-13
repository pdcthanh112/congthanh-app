import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { NoticeService } from '../catalog/notice.service';
import { AdminGraphqlService } from '../core/admin-graphql.service';
import { feedback, loaded } from '../core/feedback';
import { formatDateTime } from '../core/format';
import { MediaUploadService, validateImageFile } from '../core/media-upload.service';
import {
  BANNER_STATE_LABELS,
  Banner,
  BannerDraft,
  bannerState,
  emptyBannerDraft,
  toBannerDraft,
  toBannerInput,
  validateBannerDraft,
} from './banners.models';

const FIELDS = 'id title imageUrl linkUrl sortOrder active startsAt endsAt version updatedAt';
const LIST = `query AdminBanners { adminBanners { ${FIELDS} } }`;
const CREATE = `mutation CreateBanner($input: BannerInput!) { createBanner(input: $input) { ${FIELDS} } }`;
const UPDATE = `mutation UpdateBanner($id: ID!, $version: Int!, $input: BannerInput!) {
  updateBanner(id: $id, version: $version, input: $input) { ${FIELDS} } }`;
const DELETE = `mutation DeleteBanner($id: ID!) { deleteBanner(id: $id) }`;

/**
 * Banner trang chủ storefront (catalog-service, ADR 0039): thêm, sửa, sắp thứ tự, hẹn giờ, bật/tắt, xoá. Storefront chỉ
 * hiện banner đang bật trong khung giờ, tối đa 10 cái theo thứ tự; trang chủ cache khoảng một phút.
 */
@Component({
  selector: 'app-banners-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="card row">
      <span class="grow hint">Lower order shows first. The homepage updates in about a minute.</span>
      <button type="button" (click)="startCreate()">Add banner</button>
    </div>
    <table>
      <thead><tr><th>Image</th><th>Title / link</th><th class="right">Order</th><th>Schedule</th><th>Status</th><th></th></tr></thead>
      <tbody>
        @for (b of banners(); track b.id) {
          <tr [class.selected]="draft?.id === b.id">
            <td><img [src]="b.imageUrl" [alt]="b.title" width="160" height="50" class="preview" /></td>
            <td><strong>{{ b.title }}</strong><br /><span class="mono">{{ b.linkUrl || '(no link)' }}</span></td>
            <td class="right">{{ b.sortOrder }}</td>
            <td>{{ dt(b.startsAt) || 'now' }} → {{ dt(b.endsAt) || 'no expiry' }}</td>
            <td [class.error]="state(b) !== 'SHOWING'">{{ stateLabels[state(b)] }}</td>
            <td>
              <div class="row">
                <button type="button" class="secondary" (click)="edit(b)">Edit</button>
                <button type="button" class="secondary" (click)="toggle(b)">{{ b.active ? 'Disable' : 'Enable' }}</button>
                <button type="button" class="danger" (click)="remove(b)">Delete</button>
              </div>
            </td>
          </tr>
        } @empty {
          <tr><td colspan="6">No banners yet; the homepage will not show a carousel.</td></tr>
        }
      </tbody>
    </table>

    @if (draft; as d) {
      <form class="card grid" (ngSubmit)="save(d)">
        <h3 class="wide">{{ d.id ? 'Edit banner' : 'New banner' }}</h3>
        <label class="wide">Title (image alt text) <input name="title" [(ngModel)]="d.title" maxlength="120" /></label>
        <label class="wide">Image (JPEG, PNG, WebP, AVIF, up to 10 MB; 16:5 ratio recommended)
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" [disabled]="uploading" (change)="upload($event, d)" />
        </label>
        @if (uploading) {
          <p class="hint wide">Uploading image...</p>
        }
        @if (d.imageUrl) {
          <img class="wide preview-large" [src]="d.imageUrl" [alt]="d.title" />
        }
        <label class="wide">Click-through link <input name="link" [(ngModel)]="d.linkUrl" maxlength="1500" placeholder="/category/sale or https://..." /></label>
        <label>Order <input type="number" min="0" name="sortOrder" [(ngModel)]="d.sortOrder" /></label>
        <label class="inline"><input type="checkbox" name="active" [(ngModel)]="d.active" /> Active</label>
        <label>Starts <input type="datetime-local" name="startsAt" [(ngModel)]="d.startsAt" /></label>
        <label>Ends <input type="datetime-local" name="endsAt" [(ngModel)]="d.endsAt" /></label>
        @for (e of errors(); track e) {
          <p class="error wide">{{ e }}</p>
        }
        <div class="row wide">
          <button type="submit" [disabled]="uploading">Save</button>
          <button type="button" class="secondary" (click)="draft = null">Cancel</button>
        </div>
      </form>
    }
  `,
  styles: `
    .preview {
      object-fit: cover;
      border-radius: 4px;
    }
    .preview-large {
      width: 100%;
      aspect-ratio: 16 / 5;
      object-fit: cover;
      border-radius: 4px;
    }
  `,
})
export class BannersPageComponent implements OnInit {
  private readonly gql = inject(AdminGraphqlService);
  private readonly media = inject(MediaUploadService);
  private readonly notices = inject(NoticeService);
  readonly stateLabels = BANNER_STATE_LABELS;
  readonly banners = signal<Banner[]>([]);
  readonly errors = signal<string[]>([]);
  draft: BannerDraft | null = null;
  uploading = false;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.gql.request<{ adminBanners: Banner[] }>(LIST).subscribe(loaded(this.notices, (r) => this.banners.set(r.adminBanners)));
  }

  startCreate(): void {
    const next = this.banners().reduce((max, b) => Math.max(max, b.sortOrder + 1), 0);
    this.errors.set([]);
    this.draft = emptyBannerDraft(next);
  }

  edit(b: Banner): void {
    this.errors.set([]);
    this.draft = toBannerDraft(b);
  }

  upload(event: Event, d: BannerDraft): void {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    field.value = '';
    if (!file) return;
    const invalid = validateImageFile(file);
    if (invalid) {
      this.notices.error(invalid);
      return;
    }
    this.uploading = true;
    this.media
      .upload('BANNER', file)
      .pipe(finalize(() => (this.uploading = false)))
      .subscribe(feedback(this.notices, 'Image uploaded', (m) => (d.imageUrl = m.url)));
  }

  save(d: BannerDraft): void {
    const errors = validateBannerDraft(d);
    this.errors.set(errors);
    if (errors.length > 0) return;
    const input = toBannerInput(d);
    const request = d.id === null ? this.gql.request(CREATE, { input }) : this.gql.request(UPDATE, { id: d.id, version: d.version, input });
    request.subscribe(
      feedback(this.notices, 'Banner saved', () => {
        this.draft = null;
        this.load();
      })
    );
  }

  /** Bật/tắt nhanh: gửi lại nội dung hiện có với `active` đảo lại. */
  toggle(b: Banner): void {
    const input = toBannerInput({ ...toBannerDraft(b), active: !b.active });
    this.gql
      .request(UPDATE, { id: b.id, version: b.version, input })
      .subscribe(feedback(this.notices, b.active ? 'Banner disabled' : 'Banner enabled', () => this.load()));
  }

  remove(b: Banner): void {
    if (!window.confirm(`Delete banner "${b.title}"? This cannot be undone.`)) return;
    this.gql.request(DELETE, { id: b.id }).subscribe(
      feedback(this.notices, 'Banner deleted', () => {
        if (this.draft?.id === b.id) this.draft = null;
        this.load();
      })
    );
  }

  state(b: Banner) {
    return bannerState(b, new Date());
  }

  dt(iso: string | null): string {
    return formatDateTime(iso);
  }
}
