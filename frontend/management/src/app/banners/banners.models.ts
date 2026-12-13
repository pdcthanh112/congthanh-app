import { isoToLocalInput, localInputToIso } from '../core/format';

/** Banner trang chủ (catalog-service, ADR 0039). */
export interface Banner {
  id: string;
  title: string;
  imageUrl: string;
  linkUrl: string | null;
  sortOrder: number;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
  version: number;
  updatedAt: string;
}

/** Dữ liệu form; thời điểm ở dạng `datetime-local` theo giờ máy. */
export interface BannerDraft {
  id: string | null;
  version: number | null;
  title: string;
  imageUrl: string;
  linkUrl: string;
  sortOrder: number;
  active: boolean;
  startsAt: string;
  endsAt: string;
}

/** Trạng thái hiển thị tính theo giờ hiện tại, khớp điều kiện storefront dùng ở catalog-service. */
export type BannerState = 'SHOWING' | 'SCHEDULED' | 'EXPIRED' | 'OFF';

export const BANNER_STATE_LABELS: Record<BannerState, string> = {
  SHOWING: 'Showing',
  SCHEDULED: 'Scheduled',
  EXPIRED: 'Expired',
  OFF: 'Off',
};

/** Khớp giới hạn của catalog-service. */
const MAX_TITLE = 120;

export function bannerState(b: Pick<Banner, 'active' | 'startsAt' | 'endsAt'>, now: Date): BannerState {
  if (!b.active) return 'OFF';
  if (b.startsAt && new Date(b.startsAt) > now) return 'SCHEDULED';
  if (b.endsAt && new Date(b.endsAt) <= now) return 'EXPIRED';
  return 'SHOWING';
}

/** Banner mới xếp cuối danh sách hiện có. */
export function emptyBannerDraft(nextSortOrder: number): BannerDraft {
  return { id: null, version: null, title: '', imageUrl: '', linkUrl: '', sortOrder: nextSortOrder, active: true, startsAt: '', endsAt: '' };
}

export function toBannerDraft(b: Banner): BannerDraft {
  return {
    id: b.id,
    version: b.version,
    title: b.title,
    imageUrl: b.imageUrl,
    linkUrl: b.linkUrl ?? '',
    sortOrder: b.sortOrder,
    active: b.active,
    startsAt: isoToLocalInput(b.startsAt),
    endsAt: isoToLocalInput(b.endsAt),
  };
}

/** Kiểm form trước khi gửi (catalog-service kiểm lại); trả danh sách lỗi, rỗng là hợp lệ. */
export function validateBannerDraft(d: BannerDraft): string[] {
  const errors: string[] = [];
  const title = d.title.trim();
  if (!title) errors.push('Title is required (used as image alt text).');
  if (title.length > MAX_TITLE) errors.push(`Title must be at most ${MAX_TITLE} characters.`);
  if (!d.imageUrl) errors.push('Please upload a banner image.');
  const link = d.linkUrl.trim();
  const internal = link.startsWith('/') && !link.startsWith('//');
  if (link && !internal && !/^https?:\/\//i.test(link)) errors.push('Link must start with / (in-app) or http(s)://.');
  if (!Number.isInteger(d.sortOrder) || d.sortOrder < 0) errors.push('Order must be a non-negative integer.');
  if (d.startsAt && d.endsAt && new Date(d.endsAt) <= new Date(d.startsAt)) errors.push('End time must be after start time.');
  return errors;
}

/** Input cho createBanner/updateBanner; thời điểm đổi sang ISO UTC. */
export function toBannerInput(d: BannerDraft) {
  return {
    title: d.title.trim(),
    imageUrl: d.imageUrl,
    linkUrl: d.linkUrl.trim() || null,
    sortOrder: d.sortOrder,
    active: d.active,
    startsAt: localInputToIso(d.startsAt),
    endsAt: localInputToIso(d.endsAt),
  };
}
