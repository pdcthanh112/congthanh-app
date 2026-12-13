import { withSentryConfig } from '@sentry/nextjs/config';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();
const isDev = process.env.NODE_ENV === 'development';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // Thư mục cha frontend/ có package-lock.json riêng: chỉ rõ gốc để Turbopack và standalone không lấy nhầm.
  turbopack: { root: import.meta.dirname },
  outputFileTracingRoot: import.meta.dirname,
  reactStrictMode: true,
  // "/" do proxy next-intl chuyển sang "/<locale>", rồi app/[locale]/page.tsx chuyển tiếp tới /home
  // (redirect tạm thời, không cache vĩnh viễn trong trình duyệt như redirect permanent cũ).
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*',
      },
      // Ảnh admin upload qua media-service nằm trên MinIO local (MEDIA_PUBLIC_URL của docker-compose).
      ...(isDev ? [{ protocol: 'http', hostname: 'localhost', port: '9000', pathname: '/ecommerce-media/**' }] : []),
    ],
    // Next 16 mặc định chặn tối ưu ảnh từ IP nội bộ (chống SSRF); chỉ mở khi dev để đọc MinIO localhost.
    dangerouslyAllowLocalIP: isDev,
  },
};

export default withSentryConfig(withNextIntl(nextConfig), {
  // https://www.npmjs.com/package/@sentry/webpack-plugin#options
  org: 'fpt-software-0g',
  project: 'congthanhapp-ecommerce',
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // Chỉ in log upload source map trên CI.
  silent: !process.env.CI,
  widenClientFileUpload: true,
  // Gửi sự kiện Sentry qua /monitoring (cùng origin) để tránh bị ad-blocker chặn; proxy đã loại trừ route này.
  tunnelRoute: '/monitoring',
  // Bỏ log debug của SDK khỏi bundle (chạy cho cả Turbopack lẫn webpack).
  bundleSizeOptimizations: { excludeDebugStatements: true },
  webpack: { automaticVercelMonitors: true },
});
