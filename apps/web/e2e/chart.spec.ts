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

test.describe('time overlays', () => {
  // Tall enough that the whole chart panel fits without scrolling under the sticky header.
  test.use({ viewport: { width: 1360, height: 1300 } });

  test.beforeEach(async ({ page }) => {
    // A fixed clock, so "This year" and its marker do not drift as real time passes.
    await page.clock.setFixedTime(new Date('2034-07-01T12:00:00Z'));
    await page.goto('/');
    await page.getByRole('button', { name: 'Try an example' }).click();
    await page.getByRole('button', { name: 'This year' }).click();
    await page.mouse.move(0, 0);
    await expect(page.getByTestId('chart-grid')).toHaveAttribute('data-overlay', 'on');
  });

  test('2034 overlay looks right', async ({ page }) => {
    await expect(page.locator('.chart-panel')).toHaveScreenshot('overlay-2034-en.png');
  });

  test('2034 overlay looks right in Chinese', async ({ page }) => {
    await page.getByRole('radio', { name: '中文' }).click();
    await page.mouse.move(0, 0);
    await expect(page.locator('.chart-panel')).toHaveScreenshot('overlay-2034-zh.png');
  });

  test('star names and badges never break across lines', async ({ page }) => {
    // Narrower than usual, so cells are tight (wider system fonts do the same).
    await page.setViewportSize({ width: 1000, height: 1300 });
    const broken = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.star-name, .badge, .role-tag')]
        .filter((el) => {
          const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || el.offsetHeight;
          return el.getBoundingClientRect().height > lineHeight * 1.5;
        })
        .map((el) => el.textContent),
    );
    expect(broken).toEqual([]);
  });

  test('star tap areas never overlap, so each keeps 24px to itself', async ({ page }) => {
    for (const width of [1300, 1000]) {
      await page.setViewportSize({ width, height: 1300 });
      const overlaps = await page.evaluate(() => {
        const rects = [...document.querySelectorAll<HTMLElement>('.star-button')].map((el) => ({
          name: el.textContent?.trim(),
          r: el.getBoundingClientRect(),
        }));
        const out: string[] = [];
        rects.forEach((a, i) =>
          rects.slice(i + 1).forEach((b) => {
            const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
            const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
            if (x > 0.5 && y > 0.5) out.push(`${a.name} / ${b.name}: ${y.toFixed(1)}px`);
          }),
        );
        return out;
      });
      expect(overlaps, `at ${width}px`).toEqual([]);
    }
  });

  test('a star’s brightness stays on its name’s line when there is room', async ({ page }) => {
    const split = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.star-button')]
        .filter((b) => {
          const name = b.querySelector('.star-name');
          const extra = b.querySelector('.star-brightness, .layer-mark ~ .star-name');
          if (!name || !extra || name === extra) return false;
          // Same line: the smaller label starts above the bottom of the name.
          return extra.getBoundingClientRect().top >= name.getBoundingClientRect().bottom - 1;
        })
        .map((b) => b.textContent),
    );
    expect(split).toEqual([]);
  });

  test('arrow keys scrub through the years', async ({ page }) => {
    const years = page.getByRole('radiogroup', { name: 'Year' });
    await years.getByRole('radio', { name: '2036, age 13' }).click();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(years.getByRole('radio', { name: '2038, age 15' })).toBeFocused();
    await expect(years.getByRole('radio', { name: '2038, age 15' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    // 2038 is 戊午: the annual Life palace moves to 午.
    await expect(page.locator('.palace[data-annual-life]')).toHaveAttribute('data-branch', '6');
  });
});
