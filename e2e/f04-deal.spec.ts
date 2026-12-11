import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { watchErrors, resetData, signIn, settleAnimations } from './helpers';

test.beforeEach(async ({ page }) => { await signIn(page); });

test.describe('F04 create deal with deliverable (vertical slice)', () => {
  test('F04-H1 / F02-E2 rate drives deal total and deal is created', async ({ page }) => {
    const errors = watchErrors(page);
    await resetData(page);
    await page.goto('/#/deals/new');

    // Both brand name and client are required (canSubmit = brandName && clientId).
    await page.getByLabel(/brand name/i).fill('Test Studio');
    const client = page.getByLabel(/client/i).first();
    await client.selectOption({ index: 1 });

    // Rate field on the deliverable block; filling it should update the live total.
    await page.getByLabel(/rate/i).first().fill('750');
    await expect(page.getByText(/total:.*750/i).first()).toBeVisible();

    const create = page.getByRole('button', { name: /create deal/i });
    await expect(create).toBeEnabled();
    await create.click();
    await expect(page).toHaveURL(/\/deals/);

    expect(errors.filter((e) => !e.includes('favicon'))).toEqual([]);
  });

  test('F04-E1 usage rights all off does not block creation', async ({ page }) => {
    await resetData(page);
    await page.goto('/#/deals/new');
    await page.getByLabel(/brand name/i).fill('All Rights Off');
    await page.getByLabel(/client/i).first().selectOption({ index: 1 });
    const create = page.getByRole('button', { name: /create deal/i });
    expect(await create.isEnabled()).toBe(true);
  });

  test('GLOBAL-1 axe accessibility scan on New Deal', async ({ page }) => {
    await page.goto('/#/deals/new');
    await settleAnimations(page);
    const results = await new AxeBuilder({ page }).analyze();
    // Fail only on serious/critical; document the rest in bugs.md.
    const severe = results.violations.filter((v) =>
      v.impact === 'serious' || v.impact === 'critical');
    expect(severe.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});
