import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { nextFrameAt } from "../lib/pointCloud.ts";

// Quantised RAF timestamps at common display rates, independent of the test host.
for (const hz of [60, 90, 120, 144, 165, 240]) {
  let due = 0,
    frames = 0;
  for (let i = 0; i < hz * 10; i++) {
    const next = nextFrameAt(Math.round((i * 10000) / hz) / 10, due);
    if (next !== null) {
      due = next;
      frames++;
    }
  }
  assert.equal(frames, Math.min(hz, 120) * 10, hz + " Hz");
}
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" }),
  args: process.env.NO_WEBGL ? ["--disable-webgl"] : [],
});
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      reducedMotion: "no-preference",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.draws = [];
      for (const [proto, method] of [
        [CanvasRenderingContext2D.prototype, "putImageData"],
        [WebGL2RenderingContext.prototype, "drawArrays"],
      ]) {
        const original = proto[method];
        proto[method] = function (...args) {
          const start = performance.now();
          const result = original.apply(this, args);
          if (
            this.canvas.closest?.(".surface") &&
            (method === "putImageData" || args[2] > 100)
          )
            window.draws.push([start, method]);
          return result;
        };
      }
    });
    await page.goto((process.env.TEST_URL || "http://127.0.0.1:4173") + "/zh/");
    await page.waitForSelector(".surface canvas");
    await page.waitForTimeout(1000);
    // Measure real draw submissions, not just the browser's animation callbacks.
    const report = await page.evaluate(async () => {
      window.draws.length = 0;
      let ticks = 0,
        id;
      function count() {
        ticks++;
        id = requestAnimationFrame(count);
      }
      const start = performance.now();
      id = requestAnimationFrame(count);
      await new Promise((r) => setTimeout(r, 4000));
      cancelAnimationFrame(id);
      const d = window.draws;
      if (d.length < 2) throw Error("No animation");
      const times = d
        .slice(1)
        .map(([t], i) => t - d[i][0])
        .sort((a, b) => a - b);
      return {
        rafHz: Math.round((ticks * 1000) / (performance.now() - start)),
        renderer: d[0]?.[1],
        frames: d.length,
        fps: Math.round((10000 * times.length) / (d.at(-1)[0] - d[0][0])) / 10,
        median: times[Math.floor(times.length * 0.5)].toFixed(1),
        p95: times[Math.floor(times.length * 0.95)].toFixed(1),
      };
    });
    console.log(width, report);
    assert.ok(report.fps <= 122);
    if (process.env.NO_WEBGL) assert.equal(report.renderer, "putImageData");
    await page.locator(".surface button").first().click();
    await page.waitForTimeout(250);
    const n = await page.evaluate(() => window.draws.length);
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => window.draws.length), n);
    await page.locator(".surface canvas").press("ArrowRight");
    await page.waitForTimeout(150);
    assert.ok((await page.evaluate(() => window.draws.length)) > n);
    const canvas = page.locator(".surface canvas");
    const reset = page.locator(".surface button").last();
    await reset.click();
    const bounds = await canvas.boundingBox();
    // Exclude the controls and animated text that overlap the canvas edges.
    const snapshot = async () => {
      await page.waitForTimeout(180);
      return page.screenshot({
        clip: {
          x: bounds.x + bounds.width * 0.4,
          y: bounds.y + bounds.height * 0.15,
          width: bounds.width * 0.5,
          height: bounds.height * 0.65,
        },
      });
    };
    const initial = await snapshot();
    const x = bounds.x + bounds.width * 0.64,
      y = bounds.y + bounds.height * 0.45;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 45, y + 40, { steps: 6 });
    await page.mouse.up();
    assert.ok(
      !initial.equals(await snapshot()),
      "Drag should rotate paused cloud",
    );
    await reset.click();
    assert.ok(
      initial.equals(await snapshot()),
      "Reset should restore orientation",
    );
    await page.locator(".surface button").first().click();
    await page.evaluate(() =>
      window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
    );
    await page.waitForTimeout(350);
    const stopped = await page.evaluate(() => window.draws.length);
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => window.draws.length), stopped);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForFunction((n) => window.draws.length > n + 2, stopped);
    if (report.renderer === "drawArrays") {
      const lost = await canvas.evaluate((el) => {
        const ext = el.getContext("webgl2").getExtension("WEBGL_lose_context");
        ext?.loseContext();
        return !!ext;
      });
      if (lost)
        await page.waitForFunction(
          () => window.draws.at(-1)?.[1] === "putImageData",
        );
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
