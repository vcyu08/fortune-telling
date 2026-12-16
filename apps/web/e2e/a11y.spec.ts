import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** WCAG 2.2 A and AA, which includes text contrast (4.5:1, or 3:1 for large text). */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function audit(page: Page) {
  // Let entrance animations finish, so colours are measured at rest.
  await page.waitForTimeout(600);
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const report = violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help}\n` +
      v.nodes
        .slice(0, 5)
        .map((n) => `  ${n.target.join(' ')}: ${n.failureSummary?.split('\n').slice(1).join(' ')}`)
        .join('\n'),
  );
  expect(report, report.join('\n\n')).toEqual([]);
}

const LINK =
  '/#v=1&d=2024-02-20&t=10%3A00&tz=Asia%2FShanghai&g=m&place=Shanghai&region=Shanghai&cc=CN&lat=31.22&lon=121.46';

test.describe('accessibility audit (axe, WCAG 2.2 AA)', () => {
  test('empty form with school settings open', async ({ page }) => {
    await page.goto('/');
    await page.locator('details.advanced summary').click();
    await audit(page);
  });

  test('form errors', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Draw chart' }).click();
    await audit(page);
  });

  for (const mode of ['English', 'Pinyin', '中文']) {
    test(`chart with overlays, ${mode}`, async ({ page }) => {
      await page.goto(`${LINK}&y=2034`);
      await page.getByRole('radio', { name: mode }).click();
      await page.mouse.move(0, 0);
      await audit(page);
    });
  }

  test('dark mode chart with overlays and a boundary notice', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/#v=1&d=2024-02-20&t=08%3A55&tz=Asia%2FShanghai&g=m&y=2034');
    await audit(page);
  });

  test('unknown birth time', async ({ page }) => {
    await page.goto('/#v=1&d=2024-02-20&tz=Asia%2FShanghai&g=f&h=5');
    await audit(page);
  });

  test('glossary pop-up open', async ({ page }) => {
    await page.goto(LINK);
    await page.locator('[data-star="ziwei"]').click();
    await expect(page.getByRole('tooltip')).toBeVisible();
    await audit(page);
  });

  test('phone layout', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${LINK}&y=2034`);
    await audit(page);
  });
});
