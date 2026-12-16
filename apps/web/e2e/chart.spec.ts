import { expect, test } from '@playwright/test';

test.describe('chart', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Try an example' }).click();
    await expect(page.getByTestId('chart-grid')).toBeVisible();
  });

  test('grid looks right in English', async ({ page }) => {
    await expect(page.getByTestId('chart-grid')).toHaveScreenshot('grid-en.png');
  });

  test('grid looks right in Chinese', async ({ page }) => {
    await page.getByRole('radio', { name: '中文' }).click();
    await expect(page.getByTestId('chart-grid')).toHaveScreenshot('grid-zh.png');
  });

  test('grid looks right in dark mode', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.getByTestId('chart-grid')).toHaveScreenshot('grid-dark.png');
  });

  test('grid looks right with another palace selected', async ({ page }) => {
    await page.locator('.palace[data-role="career"] .palace-select').click();
    await expect(page.locator('.palace[data-role="career"]')).toHaveAttribute(
      'data-highlight',
      'self',
    );
    // Move the pointer away so no hover state or pop-up is captured.
    await page.mouse.move(0, 0);
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await expect(page.getByTestId('chart-grid')).toHaveScreenshot('grid-career-selected.png');
  });

  test('glossary pop-up stays on screen', async ({ page }) => {
    await page.locator('[data-star="pojun"]').click();
    const tip = page.getByRole('tooltip');
    await expect(tip).toContainText('Army Breaker');
    const box = (await tip.boundingBox())!;
    const viewport = page.viewportSize()!;
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
  });
});

test('city search fills the time zone and coordinates', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Birthplace' }).fill('Sydney');
  await page.getByRole('option', { name: /Sydney, New South Wales, Australia/ }).click();
  await expect(page.getByLabel('Time zone')).toHaveValue('Australia/Sydney');
  await expect(page.getByText(/-33\.87°, 151\.21°/)).toBeVisible();

  await page.getByLabel('Date of birth').fill('2020-01-15');
  await page.getByLabel('Time of birth').fill('15:20');
  await page.getByLabel('Male', { exact: true }).check();
  await page.getByRole('button', { name: 'Draw chart' }).click();
  // Summer time in Sydney: the engine moves 15:20 back to 14:20 standard time.
  await expect(page.getByTestId('center-panel')).toContainText('2020-01-15 14:20');
  await expect(page.getByTestId('center-panel')).toContainText('Daylight saving time');
});

test('no console errors while using the app', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/');
  await page.getByRole('button', { name: 'Try an example' }).click();
  await page.getByRole('radio', { name: 'Pinyin' }).click();
  await page.locator('[data-star="ziwei"]').hover();
  await page.locator('.palace[data-role="wealth"] .palace-select').click();
  expect(errors).toEqual([]);
});
