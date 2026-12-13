import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable, from, map, switchMap } from "rxjs";
import { APP_CONFIG } from "./config";

export type MediaPurpose = "PRODUCT_IMAGE" | "BANNER" | "CATEGORY_IMAGE";

export const IMAGE_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;

export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;

export const CATEGORY_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export function validateImageFile(file: { type: string; size: number }, maxBytes = IMAGE_MAX_BYTES): string | null {
  if (!(IMAGE_CONTENT_TYPES as readonly string[]).includes(file.type.toLowerCase())) return "Only JPEG, PNG, WebP or AVIF images are accepted.";
  if (file.size <= 0 || file.size > maxBytes) return `Image must be smaller than ${maxBytes / (1024 * 1024)} MB.`;
  return null;
}

export interface UploadedMedia {
  id: string;
  url: string;
}

interface Envelope<T> {
  data: T;
}

interface UploadTicket {
  media: { id: string };
  uploadUrl: string;
  headers: Record<string, string> | null;
}

@Injectable({ providedIn: "root" })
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
        map((r) => r.data),
      );
  }
}

async function putObject(ticket: UploadTicket, file: File): Promise<void> {
  const res = await fetch(ticket.uploadUrl, { method: "PUT", headers: { ...(ticket.headers ?? {}), "Content-Type": file.type }, body: file });
  if (!res.ok) throw new Error(`upload failed with status ${res.status}`);
}
