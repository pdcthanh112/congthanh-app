import 'server-only';
import type { Session } from 'next-auth';
import { getMyAddresses } from '@/api/addressApi';
import type { ShippingAddress } from '@/graphql/types';

/** Dữ liệu trang hồ sơ: định danh lấy từ Keycloak (qua phiên NextAuth), địa chỉ mặc định từ customer-service. */
export interface ProfilePageData {
  name: string | null;
  email: string | null;
  image: string | null;
  defaultAddress: ShippingAddress | null;
}

/**
 * Gom dữ liệu hồ sơ của khách đang đăng nhập. Tên, email, ảnh do Keycloak quản lý nên đọc từ phiên; địa chỉ mặc định
 * gọi customer-service bằng token của phiên. Lỗi khi lấy địa chỉ không làm hỏng trang, chỉ coi như chưa có địa chỉ.
 */
export async function getProfileForPage(user: NonNullable<Session['user']>): Promise<ProfilePageData> {
  const addresses = await getMyAddresses().catch(() => null);
  return {
    name: user.name ?? null,
    email: user.email ?? null,
    image: user.image ?? null,
    defaultAddress: addresses?.defaultAddress ?? null,
  };
}
