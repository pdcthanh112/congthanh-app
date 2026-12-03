import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import storybook from 'eslint-plugin-storybook';

/**
 * Cấu hình ESLint duy nhất (flat config, dùng thẳng config phẳng của eslint-config-next 16).
 * Từ Next.js 16, `next build` không chạy lint nữa: chạy `npm run lint` trước khi build/commit.
 */
const eslintConfig = [
  { ignores: ['.next/**', 'node_modules/**', 'playwright-report/**', 'test-results/**', 'storybook-static/**', 'cypress.config.ts'] },
  ...nextVitals,
  ...nextTs,
  ...storybook.configs['flat/recommended'],
  {
    rules: {
      // Dùng Sentry / thông báo UI thay cho console; console.warn/error vẫn được phép cho lỗi thật.
      'no-console': ['error', { allow: ['warn', 'error'] }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
];

export default eslintConfig;
