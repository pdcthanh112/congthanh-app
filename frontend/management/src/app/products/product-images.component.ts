import { Component, inject, input, model } from '@angular/core';
import { finalize } from 'rxjs';
import { NoticeService } from '../catalog/notice.service';
import { feedback } from '../core/feedback';
import { ProductsApiService } from './products-api.service';
import { validateImageFile } from '../core/media-upload.service';
import { ProductImage } from './products.models';

/**
 * Ảnh của một sản phẩm: xem, upload thêm (ảnh đầu tiên thành ảnh mặc định), xoá. Danh sách ảnh do trang cha truyền vào
 * từ chi tiết sản phẩm và được cập nhật lại sau mỗi thao tác.
 */
@Component({
  selector: 'app-product-images',
  standalone: true,
  template: `
    <div class="card">
      <h3>Images</h3>
      <div class="row">
        @for (img of images(); track img.id) {
          <figure class="thumb">
            <img [src]="img.imagePath" [alt]="'Image ' + img.displayOrder" width="120" height="120" />
            <figcaption>
              {{ img.isDefault ? 'Default' : '#' + img.displayOrder }}
              <button type="button" class="danger" (click)="remove(img)">Delete</button>
            </figcaption>
          </figure>
        } @empty {
          <span class="hint">No images yet.</span>
        }
      </div>
      <label>Add image (JPEG, PNG, WebP, AVIF, up to 10 MB)
        <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" [disabled]="uploading" (change)="upload($event)" />
      </label>
      @if (uploading) {
        <p class="hint">Uploading...</p>
      }
    </div>
  `,
  styles: `
    .thumb {
      margin: 0;
      display: grid;
      gap: 4px;
      justify-items: center;
    }
    .thumb img {
      object-fit: cover;
      border: 1px solid #e5e7eb;
      border-radius: 4px;
    }
  `,
})
export class ProductImagesComponent {
  readonly productId = input.required<string>();
  readonly images = model<ProductImage[]>([]);
  private readonly api = inject(ProductsApiService);
  private readonly notices = inject(NoticeService);
  uploading = false;

  upload(event: Event): void {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    field.value = '';
    if (!file) return;
    const invalid = validateImageFile(file);
    if (invalid) {
      this.notices.error(invalid);
      return;
    }
    const current = this.images();
    const nextOrder = current.reduce((max, i) => Math.max(max, i.displayOrder), 0) + 1;
    this.uploading = true;
    this.api
      .uploadImage(this.productId(), file, nextOrder, current.length === 0)
      .pipe(finalize(() => (this.uploading = false)))
      .subscribe(feedback(this.notices, 'Image added', (img) => this.images.set([...this.images(), img])));
  }

  remove(img: ProductImage): void {
    if (!window.confirm('Remove this image from the product?')) return;
    this.api
      .removeImage(this.productId(), img.id)
      .subscribe(feedback(this.notices, 'Image removed', () => this.images.set(this.images().filter((i) => i.id !== img.id))));
  }
}
