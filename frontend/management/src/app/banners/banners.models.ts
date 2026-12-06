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
  SHOWING: 'Đang hiển thị',
  SCHEDULED: 'Chờ tới giờ',
  EXPIRED: 'Hết hạn',
  OFF: 'Đang tắt',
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
  if (!title) errors.push('Cần nhập tiêu đề (dùng làm mô tả ảnh).');
  if (title.length > MAX_TITLE) errors.push(`Tiêu đề tối đa ${MAX_TITLE} ký tự.`);
  if (!d.imageUrl) errors.push('Cần tải ảnh banner lên.');
  const link = d.linkUrl.trim();
  const internal = link.startsWith('/') && !link.startsWith('//');
  if (link && !internal && !/^https?:\/\//i.test(link)) errors.push('Đường dẫn phải bắt đầu bằng / (trong app) hoặc http(s)://.');
  if (!Number.isInteger(d.sortOrder) || d.sortOrder < 0) errors.push('Thứ tự phải là số nguyên không âm.');
  if (d.startsAt && d.endsAt && new Date(d.endsAt) <= new Date(d.startsAt)) errors.push('Thời điểm kết thúc phải sau thời điểm bắt đầu.');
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
