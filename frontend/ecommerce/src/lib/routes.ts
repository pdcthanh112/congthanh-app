import { PATH } from '@/utils/constants/path';

export const LOGIN = PATH.AUTH_PATH_URL.LOGIN;

export const PROTECTED_ROUTES = [
  '/cart',
  '/checkout',
  '/manage',
  '/order',
  '/payment',
  '/wishlist',
  '/notification',
  '/messages',
] as const;

export const isProtectedPath = (path: string) =>
  PROTECTED_ROUTES.some((route) => path === route || path.startsWith(`${route}/`));
