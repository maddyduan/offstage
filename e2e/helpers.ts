// Shared test helpers: fail on console errors and 5xx on every page.
import type { Page } from '@playwright/test';

export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 500) errors.push(`${r.status()} ${r.url()}`); });
  return errors;
}

// localStorage is seeded on first load; reset to a clean seed between tests.
export async function resetData(page: Page) {
  await page.goto('/#/');
  await page.evaluate(() => {
    localStorage.removeItem('offstage.v1');
    localStorage.removeItem('offstage.v2');
    localStorage.removeItem('offstage.language');
  });
  await page.reload();
}

/**
 * The demo auth gate (src/auth.ts) treats localStorage 'offstage.auth' === '1'
 * as signed in; every business route redirects to /login without it. Call this
 * in beforeEach so protected screens are reachable. addInitScript runs before
 * the app boots on every navigation, so it survives resetData's reload.
 */
export async function signIn(page: Page) {
  await page.addInitScript(() => {
    try { localStorage.setItem('offstage.auth', '1'); } catch { /* storage unavailable */ }
  });
}

/**
 * Page headers enter with the `u-enter` opacity animation (420ms). axe sampled
 * mid-flight reads the semi-transparent colour and reports false
 * color-contrast failures, so let running animations finish before analysing.
 * Bounded by a 1s cap so a looping animation can never hang the test.
 */
export async function settleAnimations(page: Page) {
  await page.evaluate(() => Promise.race([
    Promise.all(document.getAnimations().map(a => a.finished.catch(() => undefined))),
    new Promise(resolve => setTimeout(resolve, 1000)),
  ]));
}
