import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(process.env.TEST_BASE_URL || 'http://127.0.0.1:5173');
  await page.getByRole('heading', { name: 'PLL algorithms.' }).waitFor();
  assert.equal(await page.locator('.case-card').count(), 21);
  await page.getByRole('searchbox').fill('T-perm');
  assert.equal(await page.locator('.case-card').count(), 1);
  await page.locator('.case-card').click();
  await page.locator('twisty-player').waitFor();
  // Allow lazy WebGL modules to initialize before checking runtime errors.
  await page.waitForFunction(() => {
    const player = document.querySelector('twisty-player');
    const findCanvas = (root) => {
      if (!root) return false;
      if (root.querySelector('canvas')) return true;
      return [...root.querySelectorAll('*')].some((el) => el.shadow && findCanvas(el.shadow));
    };
    return player?.shadow && findCanvas(player.shadow);
  });
  await page.getByRole('button', { name: 'Copy sequence' }).waitFor();
  await page.getByRole('link', { name: 'Submit an algorithm', exact: true }).click();
  const notation = page.getByLabel('Algorithm', { exact: true });
  await notation.fill("R U R' U' R' F R2 U' R' U' R U R' F'");
  await page.getByRole('button', { name: 'Check algorithm', exact: true }).click();
  await page.getByText('Solves the canonical case', { exact: false }).waitFor();
  await notation.fill("R U R' U'");
  await page.getByRole('button', { name: 'Check algorithm', exact: true }).click();
  await page.getByText('Does not solve the canonical case', { exact: false }).waitFor();
  await page.reload();
  assert.equal(await notation.inputValue(), "R U R' U'");
  await page.getByRole('link', { name: 'Library', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Published only' }).check();
  await page.getByText('No cases match.', { exact: false }).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('checkbox', { name: 'Published only' }).uncheck();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
  await page.screenshot({ path: 'tests/e2e/mobile.png', fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: 'tests/e2e/desktop.png', fullPage: true });
  assert.deepEqual(errors, []);
  console.log('Browser smoke passed: catalog, filtering, 3D initialization, correct/wrong validation, draft persistence, mobile layout; no uncaught runtime errors.');
} finally { await browser.close(); }
