export const SUPPLIER_STATUSES = ['PENDING', 'ACTIVE', 'SUSPENDED', 'CLOSED'] as const;
export type SupplierStatus = (typeof SUPPLIER_STATUSES)[number];

export const SUPPLIER_STATUS_LABELS: Record<SupplierStatus, string> = {
  PENDING: 'Chờ duyệt',
  ACTIVE: 'Đang hoạt động',
  SUSPENDED: 'Tạm khoá',
  CLOSED: 'Đã đóng',
};

/** Hành động đổi trạng thái hiển thị trên nút. */
export const SUPPLIER_ACTION_LABELS: Record<SupplierStatus, string> = {
  PENDING: '',
  ACTIVE: 'Duyệt / mở lại',
  SUSPENDED: 'Tạm khoá',
  CLOSED: 'Đóng gian hàng',
};

/** Chuyển trạng thái hợp lệ, khớp vòng đời ở supplier-service (domain.py); CLOSED là trạng thái cuối. */
const TRANSITIONS: Record<SupplierStatus, readonly SupplierStatus[]> = {
  PENDING: ['ACTIVE', 'CLOSED'],
  ACTIVE: ['SUSPENDED', 'CLOSED'],
  SUSPENDED: ['ACTIVE', 'CLOSED'],
  CLOSED: [],
};

export function nextSupplierStatuses(status: string): readonly SupplierStatus[] {
  return (SUPPLIER_STATUSES as readonly string[]).includes(status) ? TRANSITIONS[status as SupplierStatus] : [];
}

/** Gian hàng như ADMIN thấy (SupplierSerializer đầy đủ). */
export interface Supplier {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string | null;
  avatarUrl: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface SupplierPage {
  items: Supplier[];
  totalItems: number;
  page: number;
  size: number;
}
