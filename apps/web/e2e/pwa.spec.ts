import { expect, test } from '@playwright/test';

test.describe('installable app', () => {
  test('has a manifest with install icons', async ({ page, request }) => {
    await page.goto('/');
    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    const manifest = await (await request.get(href!)).json();
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(
      expect.arrayContaining(['192x192', '512x512']),
    );
    expect(manifest.icons.some((i: { purpose: string }) => i.purpose === 'maskable')).toBe(true);
    for (const icon of manifest.icons) {
      expect((await request.get(icon.src)).ok(), icon.src).toBe(true);
    }
    const touch = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
    expect((await request.get(touch!)).ok()).toBe(true);
  });

  test('works in airplane mode once opened', async ({ page, context }) => {
    await page.goto('/');
    // Wait for the service worker to install and take control.
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r));
      }
    });

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('button', { name: 'Draw chart' })).toBeVisible();

    // City search reads the cached city list.
    await page.getByRole('combobox', { name: 'Birthplace' }).fill('Sydney');
    await expect(page.getByRole('option', { name: /Sydney/ }).first()).toBeVisible();

    await page.getByRole('button', { name: 'Try an example' }).click();
    await expect(page.getByTestId('chart-grid')).toBeVisible();
    await expect(page.locator('.palace[data-role="life"]')).toContainText('Wen Qu');
  });
});
