// Khởi tạo Sentry phía trình duyệt. Next.js 16 (Turbopack) nạp file này thay cho sentry.client.config.ts.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: 'https://acf4c29938f2b9da853c88e9dd425be8@o4508873077948416.ingest.us.sentry.io/4508873084960768',

  integrations: [Sentry.replayIntegration()],

  // Tỉ lệ lấy mẫu trace; giảm ở production hoặc dùng tracesSampler.
  tracesSampleRate: 1,

  // Replay: 10% phiên thường, 100% phiên có lỗi.
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,

  debug: false,
});

// Đo chuyển trang của App Router.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
