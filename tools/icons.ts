/**
 * Renders public/icon.svg to the PNG sizes the manifest and iOS need.
 *   node tools/icons.ts
 * Uses Playwright with the local Edge (no browser download). Re-run after changing icon.svg.
 */
import { readFileSync, mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const svg = readFileSync('public/icon.svg', 'utf8');
mkdirSync('public/icons', { recursive: true });
const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'msedge' });
const page = await browser.newPage();
for (const [name, size, pad] of [
  ['icon-192', 192, 0],
  ['icon-512', 512, 0],
  // Maskable: keep the artwork inside the 80% safe zone.
  ['icon-maskable-512', 512, 0.1],
] as const) {
  await page.setViewportSize({ width: size, height: size });
  const inner = Math.round(size * (1 - 2 * pad));
  await page.setContent(
    `<body style="margin:0;background:#0b1026;display:grid;place-items:center;height:${size}px">` +
      `<div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body>`,
  );
  await page.screenshot({ path: `public/icons/${name}.png` });
  console.log(`public/icons/${name}.png`);
}
await browser.close();
