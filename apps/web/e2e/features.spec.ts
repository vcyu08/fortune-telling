import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const LINK =
  '/#v=1&d=2024-02-20&t=10%3A00&tz=Asia%2FShanghai&g=m&place=Shanghai&region=Shanghai&cc=CN&lat=31.22&lon=121.46&y=2034';

test.describe('links, saving and export', () => {
  test('a shared link opens the chart, the year and the form values', async ({ page }) => {
    await page.goto(LINK);
    await expect(page.getByTestId('chart-grid')).toHaveAttribute('data-overlay', 'on');
    await expect(page.locator('.palace[data-role="life"]')).toContainText('Wen Qu');
    await expect(page.getByLabel('Time of birth')).toHaveValue('10:00');
    await expect(page.getByRole('combobox', { name: 'Birthplace' })).toHaveValue(/Shanghai/);
  });

  test('“Copy link” copies a link that reopens the same chart', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');
    await page.getByRole('button', { name: 'Try an example' }).click();
    await page.getByRole('button', { name: 'Copy link' }).click();
    await expect(page.getByRole('status')).toContainText('Link copied');
    const url = await page.evaluate(() => navigator.clipboard.readText());
    expect(url).toContain('#v=1&d=2024-02-20&t=10%3A00');
    // Drawing a chart does not write birth details into the address bar by itself.
    expect(new URL(page.url()).hash).toBe('');

    const other = await context.newPage();
    await other.goto(url);
    await expect(other.locator('.palace[data-role="life"]')).toContainText('Wen Qu');
  });

  test('a saved chart survives a reload and can be deleted and restored', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Try an example' }).click();
    await page.getByRole('button', { name: 'Save…' }).click();
    await page.getByLabel('Name for this chart').fill('Example');
    await page.getByLabel('Name for this chart').press('Enter');
    await page.reload();

    const saved = page.getByRole('region', { name: 'Saved charts' });
    await saved.getByRole('button', { name: 'Example', exact: true }).click();
    await expect(page.locator('.palace[data-role="life"]')).toContainText('Wen Qu');

    await saved.getByRole('button', { name: 'Delete Example' }).click();
    await expect(saved).toHaveCount(0);
    await page.getByRole('status').getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('region', { name: 'Saved charts' })).toContainText('Example');
  });

  test('exports an SVG and a PNG of the chart', async ({ page }) => {
    await page.goto(LINK);
    const svgDownload = page.waitForEvent('download');
    await page.getByRole('button', { name: 'SVG' }).click();
    const svg = await svgDownload;
    expect(svg.suggestedFilename()).toBe('zwds-2024-02-20-1000-y2034.svg');
    const text = readFileSync((await svg.path())!, 'utf8');
    expect(text).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    expect(text).toContain('Wen Qu');
    expect(text).toContain('2034 · age 11');

    const pngDownload = page.waitForEvent('download');
    await page.getByRole('button', { name: 'PNG' }).click();
    const png = readFileSync((await (await pngDownload).path())!);
    expect([...png.subarray(1, 4)].map((c) => String.fromCharCode(c)).join('')).toBe('PNG');
    // Twice the SVG's size, for high-density screens.
    expect(png.readUInt32BE(16)).toBe(2 * 1256);
  });

  test('offers the adjacent hour near a boundary', async ({ page }) => {
    await page.goto('/#v=1&d=2024-02-20&t=08%3A55&tz=Asia%2FShanghai&g=m');
    await expect(page.getByText(/within 10 minutes of the/)).toBeVisible();
    await page.getByRole('button', { name: 'Show the Si hour' }).click();
    await expect(page.getByTestId('center-panel')).toContainText('09:15');
    await page.getByRole('button', { name: 'Back to the Chen hour' }).click();
    await expect(page.getByTestId('center-panel')).toContainText('08:55');
  });

  test('choosing a school preset sets the school settings', async ({ page }) => {
    await page.goto('/');
    const settings = page.locator('details.advanced');
    await settings.locator('summary').click();
    await expect(settings.locator('summary')).toContainText('Quanshu 全書');
    await page.getByLabel('School', { exact: true }).selectOption('zhongzhou');
    await expect(settings.locator('summary')).toContainText('Zhongzhou 中州');
    await expect(page.getByLabel('Four Transformations')).toHaveValue('zhongzhou');
    // Changing one setting by hand makes the combination custom.
    await page.getByLabel('23:00–24:00 (late Zi)').selectOption('sameDay');
    await expect(settings.locator('summary')).toContainText('Custom');
  });

  test('the chart names its school', async ({ page }) => {
    await page.goto(
      '/#v=1&d=2024-02-20&t=10%3A00&tz=Asia%2FShanghai&g=m&transformations=zhongzhou&brightnessTable=zhongzhou',
    );
    await expect(page.getByTestId('center-panel')).toContainText('School: Zhongzhou 中州');
  });
});
