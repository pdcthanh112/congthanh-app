import { expect, type Page, test } from '@playwright/test';

const USER = process.env.E2E_USER;
const PASSWORD = process.env.E2E_PASSWORD;
const CONTINUE_WITH_ACCOUNT = /continue with/i;

async function signIn(page: Page, callbackPath: string) {
  await page.goto(`/en/auth/login?callbackUrl=${encodeURIComponent(callbackPath)}`);
  await page.getByRole('button', { name: CONTINUE_WITH_ACCOUNT }).click();
  await page.locator('#username').fill(USER!);
  await page.locator('#password').fill(PASSWORD!);
  await page.locator('#kc-login').click();
  await page.waitForURL((url) => url.pathname.startsWith(callbackPath));
}

test.describe('Duyệt sản phẩm (không cần đăng nhập)', () => {
  test('sắp xếp theo giá ghi lên URL', async ({ page }) => {
    await page.goto('/en/product');
    await page.getByLabel('Sort by').selectOption('PRICE_ASC');
    await expect(page).toHaveURL(/sort=PRICE_ASC/);
  });

  test('mở trang chi tiết từ danh sách', async ({ page }) => {
    await page.goto('/en/product');
    const first = page.locator('a[href*="/product/"]').first();
    await first.click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Chat with seller' })).toBeVisible();
  });

  test('route không tồn tại hiện trang not-found có dịch', async ({ page }) => {
    await page.goto('/en/product/khong-ton-tai-e2e');
    await expect(page.getByText('Page not found')).toBeVisible();
  });
});

test.describe('Bảo vệ route mới', () => {
  for (const path of ['/en/messages', '/en/manage/review', '/en/manage/wallet']) {
    test(`${path} cần đăng nhập`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/en\/auth\/login\?callbackUrl=/);
    });
  }
});

test.describe('Mua hàng (cần tài khoản test)', () => {
  test.skip(!USER || !PASSWORD, 'đặt E2E_USER và E2E_PASSWORD để chạy');

  test('thêm vào giỏ rồi tới checkout thấy đúng sản phẩm', async ({ page }) => {
    await signIn(page, '/en/product');

    await page.locator('a[href*="/product/"]').first().click();
    const name = (await page.getByRole('heading', { level: 1 }).textContent())?.trim() ?? '';
    await page.getByRole('button', { name: /add to cart/i }).click();

    await page.goto('/en/cart');
    await expect(page.getByText(name).first()).toBeVisible();

    await page.goto('/en/checkout');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText(name).first()).toBeVisible();
  });

  test('trang đánh giá, hộp thư và cài đặt thông báo tải được', async ({ page }) => {
    await signIn(page, '/en/manage/review');
    await expect(page.getByRole('tab', { name: 'To review' })).toBeVisible();

    await page.goto('/en/messages');
    await expect(page.getByRole('heading', { name: 'Messages' })).toBeVisible();

    await page.goto('/en/manage/notification-settings');
    await expect(page.getByRole('heading', { name: 'Notification settings' })).toBeVisible();
  });
});
