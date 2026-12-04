import type { CartClient, InventoryClient, OrderClient, ProductClient, PromotionClient } from "@ecommerce/clients";

export type ProductPort = Pick<ProductClient, "byIds" | "detail" | "bySlug" | "list" | "byCategory" | "search">;
export type InventoryPort = Pick<InventoryClient, "levels" | "adjust">;
export type CartPort = Pick<CartClient, "defaultCart">;
export type PromotionPort = Pick<PromotionClient, "byCode">;
export type OrderPort = Pick<OrderClient, "get" | "cancel">;

export const PRODUCTS = Symbol("PRODUCTS");
export const INVENTORY = Symbol("INVENTORY");
export const CARTS = Symbol("CARTS");
export const PROMOTIONS = Symbol("PROMOTIONS");
export const ORDERS = Symbol("ORDERS");

/** Tài khoản khách trong Keycloak (nguồn sự thật cho định danh). */
export interface CustomerAccount {
  id: string;
  username: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  enabled: boolean;
  emailVerified: boolean;
  createdAt: Date | null;
}

/** Tìm tài khoản theo username/email/tên; ném DomainError.unavailable khi thư mục chưa cấu hình hoặc không gọi được. */
export interface CustomerDirectory {
  search(query: string, first: number, max: number): Promise<{ items: CustomerAccount[]; total: number }>;
}

export const CUSTOMERS = Symbol("CUSTOMERS");
