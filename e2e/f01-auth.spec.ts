import { test, expect } from '@playwright/test';
import { watchErrors } from './helpers';

/**
 * Public demo build: `PUBLIC_DEMO = true` in src/auth.ts removes the login gate,
 * so the auth screens forward straight into the workspace. These cases check that
 * forwarding stays in place and never crashes — flip the flag back to `false` and
 * restore the former login-form assertions.
 */
test.describe('F01 public demo entry (login gate removed)', () => {
  test('F01-H1 /#/login forwards into the workspace', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/#/login');
    await expect(page).toHaveURL(/#\/dashboard/);
    expect(errors.filter((e) => !e.includes('favicon'))).toEqual([]);
  });

  test('F01-E1 /#/signup forwards into the workspace', async ({ page }) => {
    await page.goto('/#/signup');
    await expect(page).toHaveURL(/#\/dashboard/);
  });

  test('F01-N1 root lands on the dashboard', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/#\/dashboard/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});
