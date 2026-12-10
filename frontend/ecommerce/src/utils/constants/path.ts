const PRODUCT_BASE_URL = '/product';
const MANAGE_BASE_URL = '/manage';
const CART_BASE_URL = '/cart';
const ORDER_BASE_URL = '/order';
const WISHLIST_BASE_URL = '/wishlist';
const HISTORY_BASE_URL = '/history';
const NOTIFICATION_BASE_URL = '/notification';
const SUPPLIER_BASE_URL = '/supplier';

/** Trang thông tin tĩnh (/info/<slug>); nội dung lấy từ namespace "info" của next-intl. */
export const INFO_PAGES = ['about', 'faq', 'contact', 'returns', 'shipping', 'privacy', 'terms'] as const;
export type InfoPage = (typeof INFO_PAGES)[number];

export const STATIC_PAGES = {
  ABOUT: '/info/about',
  FAQ: '/info/faq',
  CONTACT: '/info/contact',
  RETURN_POLICY: '/info/returns',
  SHIPPING_POLICY: '/info/shipping',
  PRIVACY_POLICY: '/info/privacy',
  TERMS: '/info/terms',
} as const satisfies Record<string, `/info/${InfoPage}`>;

export const PATH = {
  HOME: '/home',
  DEALS: '/deals',
  COMPARE: '/compare',
  AUTH_PATH_URL: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    FORGET_PASSWORD: '/auth/forget-password',
    RESET_PASSWORD: '/auth/reset-password',
    LOG_OUT: '/logout',
  },
  MANAGE_PATH_URL: {
    ACCOUNT: `${MANAGE_BASE_URL}/account`,
    CHANGE_PASSWORD: `${MANAGE_BASE_URL}/change-password`,
    PROFILE: `${MANAGE_BASE_URL}/profile`,
    ADDRESS: `${MANAGE_BASE_URL}/address`,
    REVIEW: `${MANAGE_BASE_URL}/review`,
    WALLET: `${MANAGE_BASE_URL}/wallet`,
    RETURN: `${MANAGE_BASE_URL}/return`,
    SUBSCRIPTION: `${MANAGE_BASE_URL}/subscription`,
    NOTIFICATION_SETTINGS: `${MANAGE_BASE_URL}/notification-settings`,
    PRIVACY: `${MANAGE_BASE_URL}/privacy`,
  },
  PRODUCT_PATH_URL: {
    PRODUCT: PRODUCT_BASE_URL,
    PRODUCT_LIST: `${PRODUCT_BASE_URL}/`,
    PRODUCT_DETAIL: `${PRODUCT_BASE_URL}/`,
  },
  CART_PATH_URL: {
    CART: `${CART_BASE_URL}/`,
  },
  ORDER_PATH_URL: {
    ORDER: `${ORDER_BASE_URL}/`,
  },
  WISHLIST_PATH_URL: {
    WISHLIST: `${WISHLIST_BASE_URL}/`,
  },
  HISTORY_PATH_URL: {
    HISTORY: `${HISTORY_BASE_URL}/`,
  },
  NOTIFICATION_PATH_URL: {
    NOTIFICATION: `${NOTIFICATION_BASE_URL}/`,
  },
  MESSAGE_PATH_URL: {
    INBOX: '/messages',
  },
  SUPPLIER_PATH_URL: {
    SUPPLIER_DATAIL: `${SUPPLIER_BASE_URL}/`,
  },
};

import AppLogo from '@/assets/images/app-logo.png';
import DefaultImage from '@/assets/images/default-image.jpg';
import CartEmptyImage from '@/assets/images/cart-empty-image.png';

export const IMAGE = {
  appLogo: AppLogo,
  defaultImage: DefaultImage,
  appLogoBlack: '/assets/icons/ic_logo_black.svg',
  appLogoSmall: '/assets/images/app_logo_small.png',
  loginPageImage: '/assets/images/login-page-image.png',
  cartEmpty: CartEmptyImage,
};
