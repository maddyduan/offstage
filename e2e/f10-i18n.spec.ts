// Bilingual UI: switcher, persistence, standalone payment link and layout.
import { test, expect } from '@playwright/test';
import { watchErrors, resetData, signIn } from './helpers';

test.beforeEach(async ({ page }) => { await signIn(page); });

test.describe('Bilingual UI', () => {
  test('I18N-1 switcher toggles the shell and persists after reload', async ({ page }) => {
    const errors = watchErrors(page);
    await resetData(page);
    await page.goto('/#/dashboard');

    await expect(page.getByRole('heading', { name: 'Good afternoon, Maddy' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByText('Task desk')).toBeVisible();

    await page.getByRole('button', { name: /Switch to Chinese|切换到中文/ }).click();
    await expect(page.getByRole('heading', { name: '下午好，Maddy' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: '主导航' }).getByText('任务台')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    expect(await page.evaluate(() => localStorage.getItem('offstage.language'))).toBe('zh');

    await page.reload();
    await expect(page.getByRole('heading', { name: '下午好，Maddy' })).toBeVisible();

    await page.getByRole('button', { name: /Switch to English|切换到英文/ }).click();
    await expect(page.getByRole('heading', { name: 'Good afternoon, Maddy' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    expect(errors.filter(e => !e.includes('favicon'))).toEqual([]);
  });

  test('I18N-2 payment link has its own switcher outside the app shell', async ({ page }) => {
    await resetData(page);
    await page.goto('/#/pay/demo-northwind-0001');

    await expect(page.getByRole('heading', { name: 'This payment link is not valid' })).toHaveCount(0);
    await expect(page.getByText('Fee breakdown', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Switch to Chinese|切换到中文/ }).click();
    await expect(page.getByText('费用明细', { exact: true })).toBeVisible();
    await expect(page.getByText('支付方式', { exact: true })).toBeVisible();
    await expect(page.getByText('付款链接', { exact: true })).toBeVisible();
    await expect(page.getByRole('navigation', { name: '主导航' })).toHaveCount(0);
  });

  test('I18N-3 Chinese dashboard has no horizontal overflow at 390px', async ({ page }) => {
    await resetData(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/dashboard');
    await page.getByRole('button', { name: /Switch to Chinese|切换到中文/ }).click();
    await expect(page.getByRole('heading', { name: '下午好，Maddy' })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('I18N-5 option labels and assistant actions are localized', async ({ page }) => {
    await resetData(page);
    await page.goto('/#/deals');
    await page.getByRole('button', { name: /Switch to Chinese|切换到中文/ }).click();
    await page.getByText('Northwind').first().click();
    await page.getByRole('tab', { name: /沟通/ }).click();
    await expect(page.getByRole('button', { name: /砍价建议/ })).toBeVisible();
    await expect(page.getByText('AI 助手', { exact: true })).toBeVisible();

    await page.goto('/#/pay/demo-northwind-0001');
    await expect(page.getByRole('radio', { name: /银行卡/ })).toBeVisible();
    await expect(page.getByRole('radio', { name: /ACH/ })).toBeVisible();
    await expect(page.getByRole('radio', { name: /Apple Pay/ })).toBeVisible();
    await expect(page.getByText('费用明细', { exact: true })).toBeVisible();
  });

  test('I18N-4 AI scripts generate Chinese output in Chinese mode', async ({ page }) => {
    await resetData(page);
    await page.goto('/#/scripts');
    await page.getByRole('button', { name: /Switch to Chinese|切换到中文/ }).click();
    await page.getByRole('button', { name: '新建', exact: true }).click();
    await page.getByLabel(/卖点/).fill('14 小时续航\n30 分钟充至 80%');
    await page.getByRole('button', { name: '生成', exact: true }).click();
    await expect(page.getByRole('heading', { name: /你的品牌 — 30s Instagram 短视频 Reel/ })).toBeVisible({ timeout: 5000 });
    await expect(page.getByText(/几乎没人认真讲过/).first()).toBeVisible();
  });
});
