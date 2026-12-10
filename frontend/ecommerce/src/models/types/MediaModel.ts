import type { MediaPurpose } from '@/utils/constants/enum';

export type Media = {
  id: string;
  purpose: MediaPurpose;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  status: 'PENDING' | 'READY';
  url?: string;
};

export type MediaUpload = {
  media: Media;
  uploadUrl: string;
  headers: Record<string, string>;
  expiresAt: string;
};
