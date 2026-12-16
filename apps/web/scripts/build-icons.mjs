/**
 * Renders the app icons (the 紫微 seal) to PNG with Playwright's Chromium.
 * Run with: node scripts/build-icons.mjs. The PNGs are committed, so this only
 * needs to run when the design changes.
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const out = join(import.meta.dirname, '..', 'public', 'icons');
mkdirSync(out, { recursive: true });

/** padding: share of the size kept clear (maskable icons need a 10% safe zone). */
const seal = (size, { padding, radius }) => `<!doctype html><html><body style="margin:0">
<div style="width:${size}px;height:${size}px;background:${radius === 0 ? '#a8352a' : 'transparent'};display:grid;place-items:center">
  <div style="width:${size * (1 - 2 * padding)}px;height:${size * (1 - 2 * padding)}px;border-radius:${radius * size}px;
    background:#a8352a;display:grid;place-items:center;
    box-shadow:inset 0 0 0 ${size * 0.045}px #a8352a, inset 0 0 0 ${size * 0.058}px rgb(255 248 238 / 0.8)">
    <div lang="zh-Hant" style="font-family:'Songti TC','Songti SC','Noto Serif CJK TC',serif;font-weight:700;color:#fff8ee;
      font-size:${size * (1 - 2 * padding) * 0.36}px;line-height:1.02;writing-mode:vertical-rl;letter-spacing:0">紫微</div>
  </div>
</div></body></html>`;

const icons = [
  // Rounded, transparent corners: browsers and desktop installs.
  { file: 'icon-192.png', size: 192, padding: 0.04, radius: 0.2 },
  { file: 'icon-512.png', size: 512, padding: 0.04, radius: 0.2 },
  // Full-bleed with the seal inside the 80% safe zone: Android shapes it itself.
  { file: 'icon-maskable-512.png', size: 512, padding: 0.12, radius: 0 },
  // iOS adds its own rounded corners and does not allow transparency.
  { file: 'apple-touch-icon.png', size: 180, padding: 0, radius: 0 },
  { file: 'favicon-32.png', size: 32, padding: 0, radius: 0.18 },
];

const browser = await chromium.launch();
for (const icon of icons) {
  const page = await browser.newPage({ viewport: { width: icon.size, height: icon.size } });
  await page.setContent(seal(icon.size, icon));
  await page.screenshot({ path: join(out, icon.file), omitBackground: icon.radius !== 0 });
  await page.close();
  console.log(icon.file);
}
await browser.close();
