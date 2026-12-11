// Regenerate the Chinese UI evidence screenshots after the final i18n fixes.
// Usage: node scripts/capture-i18n.mjs   (dev server must be on 127.0.0.1:5173)
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const BASE = 'http://127.0.0.1:5173';
const OUT = path.resolve('../replica/clone-screens');
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();

// A fresh context defaults to English. Click the switcher once; the choice is
// persisted in localStorage, so later pages already render in Chinese.
async function goToChinese(url) {
  await page.goto(BASE + url);
  const btn = page.getByRole('button', { name: /Switch to Chinese|切换到中文/ });
  if (await btn.count()) await btn.click();
  await page.waitForTimeout(300);
}

async function shot(name, file = `i18n-zh-${name}.png`) {
  await page.screenshot({ path: path.join(OUT, file) });
  console.log('captured', file);
}

// English brand overview (a fresh context defaults to English).
await page.goto(BASE + '/dashboard');
await page.waitForTimeout(300);
await shot('en-dashboard', 'offstage-en-dashboard.png');

await goToChinese('/dashboard');
await shot('dashboard');

await goToChinese('/scripts');
await shot('scripts');

await goToChinese('/invoices');
await shot('invoices');

await goToChinese('/pay/demo-northwind-0001');
await shot('paylink');

await goToChinese('/deals');
await page.getByText('Northwind').first().click();
await page.getByRole('tab', { name: /沟通/ }).click();
await page.waitForTimeout(300);
await shot('messages');

await browser.close();
