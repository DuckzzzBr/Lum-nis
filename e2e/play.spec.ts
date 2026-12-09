import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

interface LevelFile {
  id: string;
  name: string;
  grid: string[];
  solution: [number, number, string][];
}
const dataDir = new URL('../src/data/', import.meta.url);
const campaign = (JSON.parse(readFileSync(new URL('campaign.json', dataDir), 'utf8')) as { levels: string[] })
  .levels;
const level = (i: number) =>
  JSON.parse(readFileSync(new URL(`levels/${campaign[i]}.json`, dataDir), 'utf8')) as LevelFile;

const pieceKey = (ch: string) => (ch === '/' || ch === 'x' ? 'm' : ch === 'q' || ch === 'z' ? 's' : ch);

/** Play a level's known solution through the real UI (tray + board taps). */
async function playSolution(page: Page, lv: LevelFile) {
  const board = page.locator('#c');
  const box = (await board.boundingBox())!;
  const tap = (x: number, y: number) =>
    board.click({ position: { x: ((x + 0.5) * box.width) / 10, y: ((y + 0.5) * box.height) / 7 } });
  const grid = lv.grid.map((r) => r.split(''));
  for (const [x, y, ch] of lv.solution) {
    const cur = grid[y]![x]!;
    if (cur === ch) continue;
    if (cur === '.') {
      const key = pieceKey(ch);
      const sel = page.locator('.tool.sel');
      const selected = (await sel.count()) ? await sel.getAttribute('data-k') : null;
      if (selected !== key) await page.locator(`.tool[data-k="${key}"]`).click();
      await tap(x, y);
      if (ch === 'x' || ch === 'z') await tap(x, y);
    } else await tap(x, y);
    grid[y]![x] = ch;
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('menu → map → level 1 → victory → back on the map with level 2 unlocked', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await expect(page.getByRole('img', { name: 'Lumínis' })).toBeVisible();
  await page.getByRole('button', { name: 'Jogar' }).click();
  await expect(page.locator('#map')).toBeVisible();
  await expect(page.locator('#mapChip')).toHaveText('0 / 30');
  await expect(page.locator('#mcName')).toHaveText(level(0).name);

  await page.locator('#mcGo').click();
  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#lvlname')).toHaveText(level(0).name);

  await playSolution(page, level(0));
  await expect(page.locator('#msg')).toContainText('Fase completa! ★★★');

  await expect(page.locator('#map')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#mapChip')).toHaveText('1 / 30');
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('luminis-save') ?? '{}'));
  expect(save.progress.unlocked).toBe(1);
  expect(save.progress.done[0]).toBe(true);
  expect(errors).toEqual([]);
});

test('every level is completed by its known solution in the real UI', async ({ page }) => {
  test.slow();
  await page.evaluate(() =>
    localStorage.setItem(
      'luminis-save',
      JSON.stringify({ version: 1, progress: { unlocked: 29, done: [], cur: 0 } }),
    ),
  );
  await page.reload();
  await page.getByRole('button', { name: 'Jogar' }).click();
  await page.locator('#mcGo').click();
  for (let i = 0; i < campaign.length; i++) {
    const lv = level(i);
    await expect(page.locator('#lvlname')).toHaveText(lv.name);
    await playSolution(page, lv);
    await expect(page.locator('#msg'), lv.id).toContainText('completa');
    if (i < campaign.length - 1) await page.locator('#next').click();
  }
});

test('falls back to the 2D map when WebGL is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...rest: unknown[]
    ) {
      if (type === 'webgl' || type === 'experimental-webgl' || type === 'webgl2') return null;
      return (orig as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof orig;
  });
  await page.reload();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.getByRole('button', { name: 'Jogar' }).click();
  await expect(page.locator('#mcName')).toHaveText(level(0).name);
  await page.locator('#mcGo').click();
  await expect(page.locator('#game')).toBeVisible();
  expect(errors).toEqual([]);
});

test('settings persist across reloads', async ({ page }) => {
  await page.getByRole('button', { name: 'Configurações' }).first().click();
  await page.locator('label#row-cb').click();
  await page.getByRole('button', { name: 'Fechar' }).click();
  await page.reload();
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('luminis-save') ?? '{}'));
  expect(save.settings.cb).toBe(true);
});

test('undo, redo, hint and stars', async ({ page }) => {
  await page.getByRole('button', { name: 'Jogar' }).click();
  await page.locator('#mcGo').click();
  const lv = level(0);
  await expect(page.locator('#undo')).toBeDisabled();

  // A placement off the solution (level 1 is won by its single piece), undone with the
  // button and redone with the keyboard.
  const board = page.locator('#c');
  const box = (await board.boundingBox())!;
  const ch = lv.solution[0]![2];
  const [x, y] = [0, 0];
  expect(lv.grid[y]![x]).toBe('.');
  await page.locator(`.tool[data-k="${pieceKey(ch)}"]`).click();
  const tapFirst = () =>
    board.click({ position: { x: ((x + 0.5) * box.width) / 10, y: ((y + 0.5) * box.height) / 7 } });
  const before = await page.locator('#mv').textContent();
  await tapFirst();
  await expect(page.locator('#mv')).not.toHaveText(before!);
  await page.locator('#undo').click();
  await expect(page.locator('#mv')).toHaveText(before!);
  await page.keyboard.press('Control+y');
  await expect(page.locator('#mv')).toContainText('Ações 1');
  await page.keyboard.press('Control+z');

  // Hint: text first, then the board highlight.
  await page.locator('#hint').click();
  await expect(page.locator('#hintText')).toBeVisible();
  await expect(page.locator('#hintText')).toContainText('Dica');
  await page.locator('#hint').click();
  await expect(page.locator('#hintText')).toContainText('casa destacada');

  // Solving after the solution hint caps the result at two stars.
  await playSolution(page, lv);
  await expect(page.locator('#msg')).toContainText('★★☆');
  await expect(page.locator('#map')).toBeVisible({ timeout: 5000 });
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('luminis-save') ?? '{}'));
  expect(save.progress.stars[0]).toBe(2);
});
test('works offline after the first visit (PWA)', async ({ page, context }) => {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // now controlled by the service worker
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Jogar' })).toBeVisible();
  await page.getByRole('button', { name: 'Jogar' }).click();
  await page.locator('#mcGo').click();
  await expect(page.locator('#lvlname')).toHaveText(level(0).name);
  await context.setOffline(false);
});

test('the board can be played with the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: 'Jogar' }).click();
  await page.locator('#mcGo').click();
  const lv = level(0);
  await page.locator('#c').focus();
  const cur = { x: 0, y: 0 };
  const grid = lv.grid.map((r) => r.split(''));
  for (const [x, y, ch] of lv.solution) {
    if (grid[y]![x] === ch) continue;
    // Level 1 only has mirrors: key 1 selects the first tray slot (pressing it again would deselect).
    if (grid[y]![x] === '.' && !(await page.locator('.tool.sel').count())) await page.keyboard.press('1');
    await page.locator('#c').focus();
    for (; cur.x < x; cur.x++) await page.keyboard.press('ArrowRight');
    for (; cur.x > x; cur.x--) await page.keyboard.press('ArrowLeft');
    for (; cur.y < y; cur.y++) await page.keyboard.press('ArrowDown');
    for (; cur.y > y; cur.y--) await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    if (grid[y]![x] === '.' && (ch === 'x' || ch === 'z')) await page.keyboard.press('Enter');
    grid[y]![x] = ch;
  }
  await expect(page.locator('#msg')).toContainText('Fase completa');
  await expect(page.locator('#c')).toHaveAttribute('aria-label', /Coluna \d+, linha \d+/);
});

test.describe('in English', () => {
  test.use({ locale: 'en-US' });
  test('follows the browser language and can be switched in the settings', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
    await page.getByRole('button', { name: 'Play' }).click();
    await expect(page.locator('#mcName')).toHaveText('First Mirror');
    await page.locator('#mcGo').click();
    await expect(page.locator('#lvlnum')).toHaveText('Level 1 of 30');
    await expect(page.locator('#mv')).toContainText('Moves 0');
    await page.locator('#gear').click();
    await page.locator('#s-lang').selectOption('pt-BR');
    await expect(page.getByRole('button', { name: 'Jogar' })).toBeVisible();
  });
});

test('finishing the last level shows the ending screen with credits', async ({ page }) => {
  await page.evaluate(() =>
    localStorage.setItem(
      'luminis-save',
      JSON.stringify({ version: 1, progress: { unlocked: 29, done: [], cur: 29, stars: Array(29).fill(3) } }),
    ),
  );
  await page.reload();
  await page.getByRole('button', { name: 'Jogar' }).click();
  await page.locator('#mcGo').click();
  await playSolution(page, level(29));
  await expect(page.locator('#ending')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#endStars')).toContainText('90 de 90');
  await expect(page.locator('#ending')).toContainText('Cinzel');
  await page.getByRole('button', { name: 'Voltar ao mapa' }).click();
  await expect(page.locator('#map')).toBeVisible();
});
