import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:5173';
  await page.goto(base);
  await page.getByRole('heading', { name: 'Cubing Library', exact: true }).waitFor();
  assert.equal(await page.getByRole('link', { name: 'Sign in', exact: true }).count(), 0);
  assert.equal(await page.getByRole('link', { name: 'Submit an algorithm', exact: true }).count(), 0);
  await page.getByRole('link', { name: 'Browse algorithms' }).click();
  await page.getByRole('link', { name: 'WCA', exact: true }).click();
  await page.getByRole('heading', { name: 'EVENTS', exact: true }).waitFor();
  assert.equal(await page.locator('.browse-list a').count(), 17);
  await page.getByRole('link', { name: '3x3', exact: true }).click();
  await page.getByRole('link', { name: 'PLL', exact: true }).click();
  await page.getByRole('heading', { name: 'PLL', exact: true }).waitFor();
  await page.getByText('No validated algorithms available.', { exact: true }).waitFor();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  }
  await page.goto(base + '/auth');
  await page.getByRole('heading', { name: 'Page not found' }).waitFor();
  assert.deepEqual(errors, []);
  console.log('Public catalog smoke passed: navigation, no auth actions, no fixtures, mobile layout.');
} finally { await browser.close(); }
