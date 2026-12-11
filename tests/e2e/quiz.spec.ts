import { expect, test } from '@playwright/test';
import { isFeatureActive } from '../support/features';
import { mockApi } from './mock-api';
import { T } from '../../src/shared/testids';

const tid = (id: string) => `[data-testid="${id}"]`;

test.describe('[F06] quiz flow e2e', () => {
  test.skip(!isFeatureActive('F06'), 'F06 not started');

  test('full round trip in dark mode', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const [r, g, b] = (bg.match(/\d+/g) ?? ['255', '255', '255']).map(Number);
    expect(0.2126 * r! + 0.7152 * g! + 0.0722 * b!).toBeLessThan(60);
    await page.click(tid(T.start));
    await expect(page.locator(tid(T.shownVerb))).toContainText('to lie');
    await page.fill(tid(T.answer), "s'allonger");
    await page.keyboard.press('Enter');
    await expect(page.locator(tid(T.verdict))).toContainText(/correct/i);
    await expect(page.locator(tid(T.formPP))).toContainText('lain');
  });

  test('no horizontal scroll at 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await mockApi(page);
    await page.goto('/');
    await page.click(tid(T.start));
    await expect(page.locator(tid(T.question))).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe('[F07] progress e2e', () => {
  test.skip(!isFeatureActive('F07'), 'F07 not started');

  test('progress survives a reload', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');
    await page.click(tid(T.start));
    await page.fill(tid(T.answer), "s'allonger");
    await page.keyboard.press('Enter');
    await expect(page.locator(tid(T.correction))).toBeVisible();
    await page.reload();
    await expect(page.locator(tid(T.statSeen))).toContainText('1');
  });
});
