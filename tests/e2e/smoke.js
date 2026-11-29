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
  // Protect catalog order and every generated event/area URL during extraction.
  await page.goto(base + '/wca');
  const eventLinks = await page.locator('.browse-list a').evaluateAll(links =>
    links.map(link => ({ path: link.getAttribute('href'), name: link.textContent })),
  );
  assert.deepEqual(eventLinks.map(link => link.path), [
    '/wca/222', '/wca/333', '/wca/444', '/wca/555', '/wca/666', '/wca/777',
    '/wca/333oh', '/wca/333fm', '/wca/333bf', '/wca/444bf', '/wca/555bf',
    '/wca/333mbf', '/wca/minx', '/wca/pyram', '/wca/skewb', '/wca/sq1', '/wca/clock',
  ]);
  for (const event of eventLinks) {
    await page.goto(base + event.path);
    await page.getByRole('heading', { name: event.name, exact: true }).waitFor();
    const areaLinks = await page.locator('.browse-list a').evaluateAll(links =>
      links.map(link => ({ path: link.getAttribute('href'), name: link.textContent })),
    );
    assert.ok(areaLinks.length > 0, `${event.name} should have areas`);
    for (const area of areaLinks) {
      await page.goto(base + area.path);
      await page.getByRole('heading', { name: area.name, exact: true }).waitFor();
      await page.getByText('No validated algorithms available.', { exact: true }).waitFor();
      const breadcrumbs = page.getByRole('navigation', { name: 'Breadcrumb', exact: true });
      assert.equal(await breadcrumbs.locator('[aria-current="page"]').textContent(), area.name);
      await breadcrumbs.getByRole('link', { name: event.name, exact: true }).click();
      await page.getByRole('heading', { name: event.name, exact: true }).waitFor();
    }
  }
  await page.goto(base + '/non-wca');
  await page.getByRole('heading', { name: 'Non-WCA', exact: true }).waitFor();
  await page.getByText('No puzzles available.', { exact: true }).waitFor();
  for (const path of ['/wca/unknown', '/wca/333/unknown', '/wca/unknown/pll']) {
    await page.goto(base + path);
    await page.getByRole('heading', { name: 'Page not found', exact: true }).waitFor();
    assert.equal(await page.locator('.browse-list a').count(), 0);
  }
  await page.goto(base);
  await page.keyboard.press('Tab');
  assert.equal(await page.locator(':focus').textContent(), 'Skip to content');
  assert.ok(await page.locator(':focus').evaluate(element => element.getBoundingClientRect().top >= 0));
  assert.equal(await page.locator(':focus').evaluate(element => getComputedStyle(element).outlineStyle), 'solid');
  await page.keyboard.press('Enter');
  await page.waitForURL(base + '/#main');
  assert.equal(await page.locator('#main').count(), 1);
  await page.goto(base + '/auth');
  await page.getByRole('heading', { name: 'Page not found' }).waitFor();
  assert.deepEqual(errors, []);
  assert.equal(await page.title(), 'Cubing Library | Speedcubing Algorithms');
  console.log('Public catalog smoke passed: all events and areas, breadcrumbs, invalid routes, keyboard access, mobile layout, and site title.');
} finally { await browser.close(); }
