import { NoticeService } from '../catalog/notice.service';
import { errorMessage } from './errors';

/** Observer chuẩn cho thao tác ghi: báo thành công rồi chạy tiếp `after`, lỗi thì báo lỗi đã dịch. */
export function feedback<T>(notices: NoticeService, message: string, after?: (value: T) => void) {
  return {
    next: (value: T) => {
      notices.success(message);
      after?.(value);
    },
    error: (e: unknown) => notices.error(errorMessage(e)),
  };
}

/** Observer cho thao tác đọc: chỉ báo lỗi. */
export function loaded<T>(notices: NoticeService, next: (value: T) => void) {
  return { next, error: (e: unknown) => notices.error(errorMessage(e)) };
}
