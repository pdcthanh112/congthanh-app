export const PRODUCT_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const ADJUSTMENT_KINDS = ['RESTOCK', 'CORRECTION', 'RETURN', 'FOUND', 'DAMAGE', 'LOSS'] as const;
export type AdjustmentKind = (typeof ADJUSTMENT_KINDS)[number];

export const ADJUSTMENT_LABELS: Record<AdjustmentKind, string> = {
  RESTOCK: 'Nhập hàng',
  CORRECTION: 'Điều chỉnh kiểm kê',
  RETURN: 'Hàng trả về',
  FOUND: 'Tìm thấy',
  DAMAGE: 'Hư hỏng',
  LOSS: 'Thất lạc',
};

export interface StockLevel {
  productId: string;
  available: number;
  reserved: number;
  total: number;
  reorderPoint: number;
  needsReorder: boolean;
  status: string;
}

export interface ProductListItem {
  id: string;
  name: string;
  sku: string;
  slug: string | null;
  status: string | null;
  active: boolean;
  thumbnail: string | null;
  brandName: string | null;
  sellerId: string;
  price: { amount: number; currency: string; formatted: string };
  categories: { id: string; name: string }[];
  stock: StockLevel | null;
}

export interface ProductListPage {
  page: number;
  totalPages: number;
  totalItems: number;
  items: ProductListItem[];
}

/** ProductDTO của REST product-service (write model). */
export interface ProductDetail {
  id: string;
  name: string;
  slug: string | null;
  sku: string | null;
  gtin: string | null;
  price: number | null;
  currency: string | null;
  description: string | null;
  supplier: string | null;
  /** Id thương hiệu dạng chuỗi. */
  brand: string | null;
  featured: boolean;
  status: string;
  version: number;
  category: { categoryId: string }[] | null;
  /** Ảnh đã gắn (id là media id của media-service). */
  image?: ProductImage[] | null;
  /** Có giá trị khi chính sản phẩm này là một biến thể. */
  parentId?: string | null;
}

/** Ảnh sản phẩm (ProductImageDTO); `imagePath` là URL công khai của media. */
export interface ProductImage {
  id: string;
  product: string;
  imagePath: string;
  displayOrder: number;
  isDefault: boolean;
}

/** Ảnh sản phẩm phải là ảnh, tối đa 10 MB (luật PRODUCT_IMAGE của media-service). */
export const IMAGE_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] as const;
export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;

/** Kiểm file ảnh trước khi xin URL upload; trả null khi hợp lệ. */
export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!(IMAGE_CONTENT_TYPES as readonly string[]).includes(file.type.toLowerCase())) return 'Chỉ nhận ảnh JPEG, PNG, WebP hoặc AVIF.';
  if (file.size <= 0 || file.size > IMAGE_MAX_BYTES) return 'Ảnh phải nhỏ hơn 10 MB.';
  return null;
}

export interface VariantOption {
  id: string;
  name: string;
}

/** Biến thể của một sản phẩm cha (ProductVariantVm); `options` là optionId → giá trị. */
export interface ProductVariant {
  id: string;
  name: string | null;
  slug: string | null;
  sku: string;
  gtin: string | null;
  price: number | null;
  currency: string | null;
  options: Record<string, string>;
}

export interface VariantDraft {
  name: string;
  sku: string;
  gtin: string;
  price: string;
  currency: string;
  /** optionId → giá trị; giá trị rỗng là không dùng tuỳ chọn đó. */
  values: Record<string, string>;
}

export function emptyVariantDraft(): VariantDraft {
  return { name: '', sku: '', gtin: '', price: '', currency: '', values: {} };
}

/** Kiểm biến thể: cần SKU và ít nhất một tuỳ chọn; có giá thì bắt buộc currency (ADR 0029). */
export function validateVariantDraft(d: VariantDraft): string[] {
  const errors: string[] = [];
  if (!d.sku.trim()) errors.push('Cần nhập SKU cho biến thể.');
  if (Object.values(d.values).every((v) => !v.trim())) errors.push('Chọn giá trị cho ít nhất một tuỳ chọn.');
  const price = d.price.trim();
  if (price && !/^\d+(\.\d{1,4})?$/.test(price)) errors.push('Giá phải là số không âm, tối đa 4 chữ số lẻ.');
  if (price && !/^[A-Za-z]{3}$/.test(d.currency.trim())) errors.push('Có giá thì phải nhập currency 3 chữ cái (ví dụ VND).');
  return errors;
}

/** Body cho POST /products/{parentId}/variants; giá để trống thì biến thể không có giá riêng. */
export function toVariantRequest(d: VariantDraft) {
  return {
    name: d.name.trim() || null,
    sku: d.sku.trim(),
    gtin: d.gtin.trim() || null,
    price: d.price.trim() || null,
    currency: d.currency.trim().toUpperCase() || null,
    options: Object.entries(d.values)
      .filter(([, value]) => value.trim())
      .map(([optionId, value]) => ({ optionId, value: value.trim() })),
  };
}

export interface ProductDraft {
  id: string | null;
  version: number | null;
  name: string;
  slug: string;
  sku: string;
  gtin: string;
  price: string;
  currency: string;
  description: string;
  supplier: string;
  brandId: string | null;
  featured: boolean;
  status: ProductStatus;
  categoryIds: string[];
}

export function emptyProductDraft(): ProductDraft {
  return {
    id: null,
    version: null,
    name: '',
    slug: '',
    sku: '',
    gtin: '',
    price: '',
    currency: '',
    description: '',
    supplier: '',
    brandId: null,
    featured: false,
    status: 'INACTIVE',
    categoryIds: [],
  };
}

export function toProductDraft(p: ProductDetail): ProductDraft {
  return {
    id: p.id,
    version: p.version,
    name: p.name ?? '',
    slug: p.slug ?? '',
    sku: p.sku ?? '',
    gtin: p.gtin ?? '',
    price: p.price === null || p.price === undefined ? '' : String(p.price),
    currency: p.currency ?? '',
    description: p.description ?? '',
    supplier: p.supplier ?? '',
    brandId: p.brand,
    featured: p.featured,
    status: p.status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE',
    categoryIds: (p.category ?? []).map((c) => c.categoryId),
  };
}

/**
 * Kiểm tra form trước khi gửi; trả danh sách lỗi (rỗng = hợp lệ). Có giá thì bắt buộc currency ISO 4217 (ADR 0029).
 */
export function validateProductDraft(d: ProductDraft): string[] {
  const errors: string[] = [];
  if (!d.name.trim()) errors.push('Cần nhập tên sản phẩm.');
  if (d.categoryIds.length === 0) errors.push('Chọn ít nhất một danh mục.');
  const price = d.price.trim();
  if (price && !/^\d+(\.\d{1,4})?$/.test(price)) errors.push('Giá phải là số không âm, tối đa 4 chữ số lẻ.');
  if (price && !/^[A-Za-z]{3}$/.test(d.currency.trim())) errors.push('Có giá thì phải nhập currency 3 chữ cái (ví dụ VND).');
  return errors;
}
