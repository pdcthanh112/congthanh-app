import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { AdminGraphqlService } from '../core/admin-graphql.service';
import { APP_CONFIG } from '../core/config';
import { MediaUploadService } from '../core/media-upload.service';
import {
  AdjustmentKind,
  ProductDetail,
  ProductDraft,
  ProductImage,
  ProductListPage,
  ProductStatus,
  ProductVariant,
  StockLevel,
  VariantDraft,
  VariantOption,
  toVariantRequest,
} from './products.models';

interface Envelope<T> {
  data: T;
}

const LIST = `query AdminProducts($categoryId: ID, $page: Int!, $limit: Int!) {
  adminProducts(categoryId: $categoryId, page: $page, limit: $limit) {
    page totalPages totalItems
    items {
      id name sku slug status active thumbnail brandName sellerId
      price { amount currency formatted }
      categories { id name }
      stock { productId available reserved total reorderPoint needsReorder status }
    }
  } }`;
const PRODUCT_TAGS = `query ProductTags($id: ID!) { adminProduct(id: $id) { id tags { id } } }`;
const SET_TAGS = `mutation SetProductTags($productId: ID!, $tagIds: [Int!]!) { setProductTags(productId: $productId, tagIds: $tagIds) { id } }`;
const ADJUST = `mutation AdjustInventory($input: AdjustInventoryInput!) {
  adjustInventory(input: $input) { newQuantity stock { productId available reserved total reorderPoint needsReorder status } } }`;

/** Sản phẩm: đọc danh sách qua supergraph backoffice, ghi qua REST product-service; tồn kho qua inventory-service. */
@Injectable({ providedIn: 'root' })
export class ProductsApiService {
  private readonly http = inject(HttpClient);
  private readonly gql = inject(AdminGraphqlService);
  private readonly media = inject(MediaUploadService);
  private readonly base = `${APP_CONFIG.apiBase}/products`;

  list(categoryId: string | null, page: number, limit: number): Observable<ProductListPage> {
    return this.gql
      .request<{ adminProducts: ProductListPage }>(LIST, { categoryId, page, limit })
      .pipe(map((r) => r.adminProducts));
  }

  detail(id: string): Observable<ProductDetail> {
    return this.http.get<Envelope<ProductDetail>>(`${this.base}/${encodeURIComponent(id)}/detail`).pipe(map((r) => r.data));
  }

  /** Tạo mới (version null) hoặc sửa; giá gửi dạng chuỗi để backend đọc thẳng thành BigDecimal. */
  save(draft: ProductDraft): Observable<ProductDetail> {
    const body = {
      name: draft.name.trim(),
      slug: draft.slug.trim() || null,
      sku: draft.sku.trim() || null,
      gtin: draft.gtin.trim() || null,
      price: draft.price.trim() || null,
      currency: draft.currency.trim().toUpperCase() || null,
      description: draft.description,
      supplier: draft.supplier.trim() || null,
      brandId: draft.brandId,
      featured: draft.featured,
      categoryIds: draft.categoryIds,
    };
    const request =
      draft.id === null
        ? this.http.post<Envelope<ProductDetail>>(this.base, { ...body, status: draft.status })
        : this.http.put<Envelope<ProductDetail>>(this.base, { ...body, id: draft.id, version: draft.version });
    return request.pipe(map((r) => r.data));
  }

  changeStatus(id: string, status: ProductStatus): Observable<ProductDetail> {
    return this.http
      .patch<Envelope<ProductDetail>>(`${this.base}/${encodeURIComponent(id)}/status`, { status })
      .pipe(map((r) => r.data));
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/delete/${encodeURIComponent(id)}`);
  }

  tagIds(productId: string): Observable<number[]> {
    return this.gql
      .request<{ adminProduct: { tags: { id: number }[] } | null }>(PRODUCT_TAGS, { id: productId })
      .pipe(map((r) => r.adminProduct?.tags.map((t) => t.id) ?? []));
  }

  setTags(productId: string, tagIds: number[]): Observable<unknown> {
    return this.gql.request(SET_TAGS, { productId, tagIds });
  }

  /** Upload một ảnh qua media-service rồi gắn vào sản phẩm (ProductImage có id = media id, imagePath = URL công khai). */
  uploadImage(productId: string, file: File, displayOrder: number, isDefault: boolean): Observable<ProductImage> {
    return this.media.upload('PRODUCT_IMAGE', file).pipe(
      switchMap((media) =>
        this.http.post<Envelope<ProductImage>>(`${APP_CONFIG.apiBase}/product-image/create`, {
          id: media.id,
          product: productId,
          imagePath: media.url,
          displayOrder,
          isDefault,
        })
      ),
      map((r) => r.data)
    );
  }

  removeImage(productId: string, imageId: string): Observable<void> {
    return this.http.delete<void>(
      `${APP_CONFIG.apiBase}/product-image/${encodeURIComponent(productId)}/${encodeURIComponent(imageId)}`
    );
  }

  /** Biến thể đang bán của sản phẩm cha (product-service chỉ trả biến thể ACTIVE). */
  variants(parentId: string): Observable<ProductVariant[]> {
    return this.http.get<ProductVariant[]>(`${this.base}/backoffice/product-variations/${encodeURIComponent(parentId)}`);
  }

  variantOptions(): Observable<VariantOption[]> {
    return this.http.get<Envelope<VariantOption[]>>(`${APP_CONFIG.apiBase}/variant-options`).pipe(map((r) => r.data));
  }

  createVariantOption(name: string): Observable<VariantOption> {
    return this.http
      .post<Envelope<VariantOption>>(`${APP_CONFIG.apiBase}/variant-options`, { name: name.trim() })
      .pipe(map((r) => r.data));
  }

  createVariant(parentId: string, draft: VariantDraft): Observable<ProductVariant> {
    return this.http
      .post<Envelope<ProductVariant>>(`${APP_CONFIG.apiBase}/products/${encodeURIComponent(parentId)}/variants`, toVariantRequest(draft))
      .pipe(map((r) => r.data));
  }

  adjustInventory(productId: string, change: number, kind: AdjustmentKind, reason: string): Observable<StockLevel | null> {
    return this.gql
      .request<{ adjustInventory: { stock: StockLevel | null } }>(ADJUST, { input: { productId, change, kind, reason } })
      .pipe(map((r) => r.adjustInventory.stock));
  }
}
