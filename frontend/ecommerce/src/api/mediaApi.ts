import axios from 'axios';
import axiosInstance from '@/config/axiosConfig';
import type { Media, MediaUpload } from '@/models/types';
import type { MediaPurpose } from '@/utils/constants/enum';

/**
 * Tải một tệp lên media-service theo 3 bước: xin URL ký sẵn, PUT thẳng tệp lên object storage (không đi qua gateway),
 * rồi báo hoàn tất để nhận URL công khai.
 */
export const uploadMedia = async (file: File, purpose: MediaPurpose): Promise<Media> => {
  const { data } = await axiosInstance.post<{ data: MediaUpload }>('media/uploads', {
    purpose,
    fileName: file.name,
    contentType: file.type,
    sizeBytes: file.size,
  });
  const upload = data.data;
  await axios.put(upload.uploadUrl, file, { headers: { ...upload.headers, 'Content-Type': file.type } });
  const done = await axiosInstance.post<{ data: Media }>(`media/${encodeURIComponent(upload.media.id)}/complete`);
  return done.data.data;
};
