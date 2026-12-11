import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { watchErrors, signIn, settleAnimations } from './helpers';

// Every screen listed below is behind the demo auth gate.
test.beforeEach(async ({ page }) => { await signIn(page); });

const SCREENS = [
  '/dashboard', '/prospects', '/deals', '/deliverables', '/scripts', '/calendar',
  '/payments', '/clients', '/expenses', '/settings',
  '/settings/notifications',
];

test.describe('Global: console, a11y, mobile', () => {
  for (const route of SCREENS) {
    test(`GLOBAL-2 no console errors / 5xx on ${route}`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto('/#' + route);
      await page.waitForLoadState('networkidle');
      expect(errors.filter((e) => !e.includes('favicon'))).toEqual([]);
    });
  }

  test('GLOBAL-1 axe serious violations on dashboard', async ({ page }) => {
    await page.goto('/#/dashboard');
    await settleAnimations(page);
    const results = await new AxeBuilder({ page }).analyze();
    const severe = results.violations.filter((v) =>
      v.impact === 'serious' || v.impact === 'critical');
    expect(severe.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test('F06-E1 dashboard has no horizontal overflow at 390px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/dashboard');
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);
  });
});
