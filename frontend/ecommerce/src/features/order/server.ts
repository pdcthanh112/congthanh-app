import 'server-only';
import { cache } from 'react';
import { getOrder, type Order } from '@/api/orderApi';

/**
 * Lấy đơn cho trang chi tiết, gọi ở server bằng token của phiên (đọc từ cookie httpOnly) nên token không xuống
 * trình duyệt. Trả null khi không tìm thấy hoặc gọi lỗi để page trả notFound. Dùng React.cache nên gọi nhiều lần trong
 * cùng một request chỉ tốn một lần gọi API.
 */
export const getOrderForPage = cache(async (orderCode: string): Promise<Order | null> => {
  try {
    return await getOrder(orderCode);
  } catch {
    return null;
  }
});
