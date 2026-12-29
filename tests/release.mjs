import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";

const origin = process.env.TEST_URL || "http://127.0.0.1:4173";
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
try {
  for (const archive of [null, ...process.argv.slice(2)]) {
    const page = await browser.newPage({
      reducedMotion: "reduce",
      viewport: { width: 1440, height: 900 },
    });
    const failures = [];
    page.on("pageerror", (e) => failures.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) failures.push(r.url());
    });
    if (archive) {
      // Only the document is stale. Request every asset from the new deployment.
      const body = execFileSync("tar", ["-xOf", archive, "./zh/index.html"]);
      await page.route(origin + "/zh/", (route) =>
        route.fulfill({ contentType: "text/html; charset=utf-8", body }),
      );
    } else {
      await page.route("**/*.css*", (route) => route.abort());
    }
    await page.goto(origin + "/zh/#about");
    const about = page.locator("#about");
    const columns = () =>
      about.evaluate(
        (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
      );
    assert.equal(await columns(), 2, "Missing desktop styles");
    if (!archive) {
      assert.ok(await page.locator("style[data-site-css]").count());
      assert.equal(await page.locator(".careerPaths dt").count(), 2);
    }
    await page.locator(".picker button").click();
    await page.locator(".options button").nth(1).click();
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await columns(), 1, "Missing mobile styles");
    await page.locator(".menu").click();
    assert.ok(await page.locator("nav").isVisible());
    assert.deepEqual(failures, []);
    console.log(
      "Verified styles and interaction:",
      archive || "no external CSS",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
