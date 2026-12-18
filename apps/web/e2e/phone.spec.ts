import { expect, test } from '@playwright/test';

test.describe('phone layout', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Try an example' }).tap();
    await expect(page.getByTestId('chart-grid')).toBeVisible();
  });

  test('fits the screen without sideways scrolling', async ({ page }) => {
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBe(390);
  });

  test('lists palaces in role order, Life first, under the chart details', async ({ page }) => {
    const order = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.chart-grid > *')]
        .map((el) => ({
          top: el.getBoundingClientRect().top,
          role: el.dataset.role ?? (el.classList.contains('center') ? 'centre' : '?'),
        }))
        .sort((a, b) => a.top - b.top)
        .map((x) => x.role),
    );
    expect(order).toEqual([
      'centre',
      'life',
      'siblings',
      'spouse',
      'children',
      'wealth',
      'health',
      'travel',
      'friends',
      'career',
      'property',
      'fortune',
      'parents',
    ]);
  });

  test('the minimap selects a palace, scrolls to it and stays in view', async ({ page }) => {
    const map = page.getByRole('navigation', { name: 'Palace map' });
    await map.getByRole('button', { name: 'Career palace' }).tap();
    const career = page.locator('.palace[data-role="career"]');
    await expect(career).toHaveAttribute('data-highlight', 'self');
    await expect(career).toBeInViewport();
    await expect(map).toBeInViewport();
    // The palace is not hidden under the header and minimap.
    const mapBottom = (await map.boundingBox())!.y + (await map.boundingBox())!.height;
    expect((await career.boundingBox())!.y).toBeGreaterThanOrEqual(mapBottom - 1);
  });

  test('the logo’s characters sit inside its square', async ({ page }) => {
    const outside = await page.evaluate(() => {
      const seal = document.querySelector('.seal')!.getBoundingClientRect();
      return [...document.querySelectorAll('.seal > span')]
        .map((el) => {
          // The glyphs' own box, not the 1em slot they sit in.
          const range = document.createRange();
          range.selectNodeContents(el);
          const r = range.getBoundingClientRect();
          const inside =
            r.top >= seal.top - 0.5 &&
            r.bottom <= seal.bottom + 0.5 &&
            r.left >= seal.left - 0.5 &&
            r.right <= seal.right + 0.5;
          return inside
            ? null
            : `${el.textContent}: ${r.top.toFixed(1)}–${r.bottom.toFixed(1)} vs ${seal.top.toFixed(1)}–${seal.bottom.toFixed(1)}`;
        })
        .filter(Boolean);
    });
    expect(outside).toEqual([]);
  });

  test('phone layout looks right', async ({ page }) => {
    // Drawing a chart scrolls smoothly down to it. Let that finish first, or it
    // carries on after the jump back to the top (slow CI machines catch it mid-way).
    await expect
      .poll(async () => {
        const before = await page.evaluate(() => window.scrollY);
        await page.waitForTimeout(150);
        return before > 0 && before === (await page.evaluate(() => window.scrollY));
      })
      .toBe(true);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await page.mouse.move(0, 0);
    // The whole page: a screenshot of just the (taller than the screen) list would
    // scroll while capturing and catch the sticky header and minimap part-way down.
    await expect(page).toHaveScreenshot('phone-page.png', { fullPage: true });
  });
});
