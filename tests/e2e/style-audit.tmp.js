import { chromium } from "playwright-core";
import { readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const baselineFile = join(tmpdir(), "cubing-library-style-baseline.json");
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage();
  const base = "http://127.0.0.1:5173";
  await page.goto(base + "/wca");
  const eventPaths = await page.locator(".browse-list a").evaluateAll(links => links.map(link => link.getAttribute("href")));
  const paths = ["/", "/puzzle-types", "/non-wca", "/wca", "/missing", "/wca/missing", "/wca/333/missing"];
  for (const path of eventPaths) {
    await page.goto(base + path);
    paths.push(path, ...await page.locator(".browse-list a").evaluateAll(links => links.map(link => link.getAttribute("href"))));
  }
  const snapshots = {};
  const matched = new Set();
  const unmatched = new Set();
  for (const width of [390, 600, 800, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of paths) {
      await page.goto(base + path);
      await page.locator("h1").waitFor();
      snapshots[`${width}:${path}`] = await page.locator("body, body *:not(script)").evaluateAll(elements => elements.map(element => {
        const style = getComputedStyle(element);
        return { tag: element.tagName, text: element.textContent, styles: Object.fromEntries([...style].filter(property => !property.startsWith("--")).map(property => [property, style.getPropertyValue(property)])) };
      }));
      const usage = await page.evaluate(() => {
        const result = [];
        function walk(rules) {
          for (const rule of rules) {
            if (rule.selectorText) {
              for (const selector of rule.selectorText.split(",")) {
                try { result.push([selector.trim(), !!document.querySelector(selector)]); } catch {}
              }
            }
            if (rule.cssRules) walk(rule.cssRules);
          }
        }
        for (const sheet of document.styleSheets) walk(sheet.cssRules);
        return result;
      });
      for (const [selector, used] of usage) (used ? matched : unmatched).add(selector);
    }
  }
  if (process.argv.includes("--compare")) {
    assert.deepEqual(snapshots, JSON.parse(await readFile(baselineFile, "utf8")));
    console.log(`Computed styles unchanged across ${Object.keys(snapshots).length} route/viewport combinations.`);
  } else {
    await writeFile(baselineFile, JSON.stringify(snapshots));
    console.log(`Captured ${Object.keys(snapshots).length} route/viewport combinations.`);
    console.log("Unmatched selectors:", [...unmatched].filter(selector => !matched.has(selector)).join(", "));
  }
} finally {
  await browser.close();
}
