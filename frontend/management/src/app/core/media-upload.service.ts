import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, from, map, switchMap } from 'rxjs';
import { APP_CONFIG } from './config';

/** Mục đích upload của media-service; mỗi mục đích có giới hạn loại file, dung lượng và quyền riêng. */
export type MediaPurpose = 'PRODUCT_IMAGE' | 'BANNER';

/** Ảnh nhận cho PRODUCT_IMAGE và BANNER, tối đa 10 MB (luật của media-service). */
export const IMAGE_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] as const;
export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;

/** Kiểm file ảnh trước khi xin URL upload; trả null khi hợp lệ. */
export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!(IMAGE_CONTENT_TYPES as readonly string[]).includes(file.type.toLowerCase())) return 'Chỉ nhận ảnh JPEG, PNG, WebP hoặc AVIF.';
  if (file.size <= 0 || file.size > IMAGE_MAX_BYTES) return 'Ảnh phải nhỏ hơn 10 MB.';
  return null;
}

/** File đã lên object storage và được media-service xác nhận; `url` là URL công khai. */
export interface UploadedMedia {
  id: string;
  url: string;
}

interface Envelope<T> {
  data: T;
}

/** Vé upload của media-service: PUT file thẳng lên object storage bằng URL ký sẵn kèm header bắt buộc. */
interface UploadTicket {
  media: { id: string };
  uploadUrl: string;
  headers: Record<string, string> | null;
}

/**
 * Upload file qua media-service: xin URL ký sẵn, PUT file lên object storage bằng `fetch` (không gắn Bearer token vì đó
 * là host khác), rồi báo hoàn tất để lấy URL công khai.
 */
@Injectable({ providedIn: 'root' })
export class MediaUploadService {
  private readonly http = inject(HttpClient);
  private readonly base = `${APP_CONFIG.apiBase}/media`;

  upload(purpose: MediaPurpose, file: File): Observable<UploadedMedia> {
    return this.http
      .post<Envelope<UploadTicket>>(`${this.base}/uploads`, {
        purpose,
        fileName: file.name,
        contentType: file.type,
        sizeBytes: file.size,
      })
      .pipe(
        switchMap((r) => from(putObject(r.data, file)).pipe(map(() => r.data.media.id))),
        switchMap((id) => this.http.post<Envelope<UploadedMedia>>(`${this.base}/${encodeURIComponent(id)}/complete`, {})),
        map((r) => r.data)
      );
  }
}

/** PUT file lên URL ký sẵn; lỗi HTTP đổi thành Error để observer chung báo lỗi. */
async function putObject(ticket: UploadTicket, file: File): Promise<void> {
  const res = await fetch(ticket.uploadUrl, { method: 'PUT', headers: { ...(ticket.headers ?? {}), 'Content-Type': file.type }, body: file });
  if (!res.ok) throw new Error(`upload failed with status ${res.status}`);
}
