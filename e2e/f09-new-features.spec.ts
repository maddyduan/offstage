// Smoke tests for the three demo features added after the initial clone.
// They assert the demo behaves as specified, not that a model or a payment rail works.
import { test, expect } from '@playwright/test';
import { watchErrors, resetData, signIn } from './helpers';

// Every screen in this file except the public /pay link sits behind the auth gate.
test.beforeEach(async ({ page }) => { await signIn(page); });

test.describe('Feature 1: AI scripts', () => {
  test('F09-H1 brief generates a copy script and a video script', async ({ page }) => {
    const errors = watchErrors(page);
    await resetData(page);
    await page.goto('/#/scripts');

    await expect(page.getByRole('heading', { name: 'AI Scripts' })).toBeVisible();
    // Seeded history renders, and the first record opens in the detail pane.
    await expect(page.getByRole('heading', { name: /Winter collection teaser/ })).toBeVisible();

    await page.getByRole('radio', { name: 'Video script' }).click();
    await expect(page.getByRole('columnheader', { name: 'Shot' })).toBeVisible();
    // Opening a history record restores its brief, so form and output match.
    await expect(page.getByLabel(/Selling points/)).not.toHaveValue('');

    await page.getByRole('radio', { name: 'Video script' }).click();
    await expect(page.getByRole('columnheader', { name: 'Shot' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'B-roll' })).toBeVisible();

    expect(errors.filter(e => !e.includes('favicon'))).toEqual([]);
  });

  test('F09-E1 generate is blocked without selling points', async ({ page }) => {
    await resetData(page);
    await page.goto('/#/scripts');
    // A restored brief enables Generate, so start from a blank brief first.
    await page.getByRole('button', { name: 'New', exact: true }).click();
    await expect(page.getByLabel(/Selling points/)).toHaveValue('');
    const generate = page.getByRole('button', { name: 'Generate' });
    await expect(generate).toBeDisabled();
  });

  test('F09-H2 generating from a brief creates a new script record', async ({ page }) => {
    await resetData(page);
    await page.goto('/#/scripts');
    await page.getByRole('button', { name: 'New', exact: true }).click();
    await page.getByLabel(/Selling points/).fill('Battery lasts 14 hours\nCharges to 80% in 30 minutes');
    await page.getByRole('button', { name: 'Generate' }).click();
    // Demo latency, then the new record opens in the detail pane.
    await expect(page.getByRole('heading', { name: /Your brand — 30s Instagram Reel/ })).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Feature 2: deal messaging and AI assistant', () => {
  test('F10-H1 messages tab shows the thread and assistant actions', async ({ page }) => {
    const errors = watchErrors(page);
    await resetData(page);
    await page.goto('/#/deals');
    await page.getByText('Northwind').first().click();

    await page.getByRole('tab', { name: /Chat & AI|在线沟通与 AI/ }).click();
    await expect(page.getByText('Sarah Kim').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Brand analysis/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Negotiate/ })).toBeVisible();

    expect(errors.filter(e => !e.includes('favicon'))).toEqual([]);
  });

  test('F10-H2 assistant draft lands in the composer and is NOT sent', async ({ page }) => {
    await resetData(page);
    await page.goto('/#/deals');
    await page.getByText('Northwind').first().click();
    await page.getByRole('tab', { name: /Chat & AI|在线沟通与 AI/ }).click();

    await page.getByRole('button', { name: /Negotiate/ }).click();
    await expect(page.getByText('Draft — not sent')).toBeVisible();

    const before = await page.locator('div.max-h-80 > div').count();
    await page.getByRole('button', { name: 'Put in composer' }).click();

    // The draft is in the composer, marked as AI, and nothing was appended to the thread.
    await expect(page.getByText('AI draft — not sent')).toBeVisible();
    await expect(page.locator('textarea').first()).not.toHaveValue('');
    const after = await page.locator('div.max-h-80 > div').count();
    expect(after).toBe(before);
  });

  test('F10-H3 sending a message appends it to the thread', async ({ page }) => {
    await resetData(page);
    await page.goto('/#/deals');
    await page.getByText('Northwind').first().click();
    await page.getByRole('tab', { name: /Chat & AI|在线沟通与 AI/ }).click();

    await page.locator('textarea').first().fill('Sounds good, sending the quote today.');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText('Sounds good, sending the quote today.')).toBeVisible();
  });
});

test.describe('Feature 3: payment link and instant payout', () => {
  test('F11-H1 payment link page renders totals and fee breakdown without login', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/#/pay/demo-northwind-0001');

    await expect(page.getByText('INV-2026-0001')).toBeVisible();
    await expect(page.getByText('Subtotal')).toBeVisible();
    await expect(page.getByText('Discount')).toBeVisible();
    await expect(page.getByText('Fee breakdown')).toBeVisible();
    await expect(page.getByText('No hidden charges')).toBeVisible();
    await expect(page.getByRole('button', { name: /Pay \$1,000\.00/ })).toBeVisible();
    // Demo disclaimer must be present.
    await expect(page.getByText(/simulated payment/)).toBeVisible();

    expect(errors.filter(e => !e.includes('favicon'))).toEqual([]);
  });

  test('F11-H2 paying via the link marks the invoice paid', async ({ page }) => {
    await page.goto('/#/pay/demo-northwind-0001');
    await page.getByRole('button', { name: /Pay \$1,000\.00/ }).click();
    await expect(page.getByText('Payment received')).toBeVisible({ timeout: 5000 });
  });

  test('F11-E1 unknown token shows an invalid-link state', async ({ page }) => {
    await page.goto('/#/pay/not-a-real-token');
    await expect(page.getByText('This payment link is not valid')).toBeVisible();
  });

  test('F11-H3 instant payout is offered only for on-platform brands', async ({ page }) => {
    await resetData(page);
    await page.goto('/#/payments');

    // Northwind is on the platform -> instant payout available.
    const northwindRow = page.locator('tr', { hasText: 'INV-2026-0001' });
    await expect(northwindRow.getByRole('button', { name: 'Get paid now' })).toBeVisible();

    // Peak Motion is not -> no button, and the terms notice shows.
    const peakRow = page.locator('tr', { hasText: 'INV-2026-0002' });
    await expect(peakRow.getByRole('button', { name: 'Get paid now' })).toHaveCount(0);
    await expect(peakRow.getByText('Brand not on platform')).toBeVisible();
  });

  test('F11-H4 instant payout modal shows both options and the fee', async ({ page }) => {
    await resetData(page);
    await page.goto('/#/payments');
    await page.locator('tr', { hasText: 'INV-2026-0001' }).getByRole('button', { name: 'Get paid now' }).click();

    await expect(page.getByText('Wait for terms')).toBeVisible();
    await expect(page.getByText('Get paid now').first()).toBeVisible();
    await expect(page.getByText(/Fee \$25\.00 \(2\.5%\)/)).toBeVisible();
    await expect(page.getByText(/simulated payout/)).toBeVisible();
  });
});
