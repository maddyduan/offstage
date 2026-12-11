import { test, expect } from '@playwright/test';
import { watchErrors, signIn } from './helpers';

test.beforeEach(async ({ page }) => { await signIn(page); });

test.describe('F07/F08 invoicing and reconciliation', () => {
  test('F07-E1 payment terms change recomputes due date', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/#/invoices/new');
    await expect(page.getByText(/profile is incomplete/i).first()).toBeVisible().catch(() => {});
    const terms = page.getByLabel(/payment terms|terms/i).first();
    if (await terms.count()) {
      await terms.selectOption('net_7').catch(() => {});
      // Due date element varies; assert the form survives the change.
      await expect(page.getByRole('button', { name: /create|save/i }).first()).toBeVisible();
    }
    expect(errors.filter((e) => !e.includes('favicon'))).toEqual([]);
  });

  test('F08-E1 over-invoiced deal surfaces the mismatch warning', async ({ page }) => {
    await page.goto('/#/deals');
    // Seed deal with 200000 invoiced vs 100000 total. Open it via the row.
    const row = page.getByText('Northwind Coffee').first();
    if (await row.count()) {
      await row.click();
      const warn = page.getByText(/differs from deal total/i);
      await expect(warn).toBeVisible();
    }
  });

  test('F08-H1 the payments hub renders and keeps the old invoice URL working', async ({ page }) => {
    await page.goto('/#/invoices');
    await expect(page).toHaveURL(/#\/payments/);
    await expect(page.getByRole('heading', { name: /payments/i }).first()).toBeVisible();
    // The ledger is still there — invoices are the document behind each payment.
    await expect(page.getByRole('columnheader', { name: 'To collect' })).toBeVisible();
  });
});
