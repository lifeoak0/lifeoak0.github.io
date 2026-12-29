import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const origin = process.env.TEST_URL || "http://127.0.0.1:4173";
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
const errors = [];
try {
  const page = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 900 },
  });
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const get = (s) => page.locator(s);
  const click = async (s) => get(s).first().click();
  const check = async (label) => {
    const result = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      badImages: Array.from(document.images)
        .filter((i) => i.complete && !i.naturalWidth)
        .map((i) => i.src),
      noName: [...document.querySelectorAll("button,a")].filter(
        (x) => !x.getAttribute("aria-label") && !x.textContent.trim(),
      ).length,
    }));
    assert.deepEqual(
      result,
      { overflow: 0, badImages: [], noName: 0 },
      label + " " + JSON.stringify(result),
    );
  };
  const shot = async (name) => {
    if (process.env.CAPTURES)
      await page.screenshot({
        path: process.env.CAPTURES + "/" + name + ".png",
      });
  };
  const links = new Set();
  for (const path of [
    "/",
    ...Array.from(
      fs
        .readFileSync("dist/sitemap.xml", "utf8")
        .matchAll(/<loc>(.*?)<\/loc>/g),
      (m) => new URL(m[1]).pathname,
    ),
  ]) {
    const response = await page.goto(origin + path);
    assert.equal(response.status(), 200);
    await page.waitForTimeout(130);
    assert.ok(await get("h1").count());
    assert.ok(
      await get("style[data-site-css]").count(),
      "Inline CSS missing at " + path,
    );
    assert.equal(
      await get("body").evaluate((el) => getComputedStyle(el).margin),
      "0px",
      path,
    );
    await check(path);
    const info = await page.evaluate(() =>
      [...document.querySelectorAll("a,link[rel=icon]")].map((n) => n.href),
    );
    for (const href of info) if (href.startsWith(origin)) links.add(href);
    for (const width of [375, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: width < 500 ? 812 : 900 });
      await check(path + width);
    }
  }
  for (const link of links) {
    const r = await page.request.get(link);
    assert.equal(r.status(), 200, link);
    const hash = new URL(link).hash.slice(1);
    if (hash) assert.ok((await r.text()).includes('id="' + hash + '"'), link);
  }
  console.log("Verified links", links.size);
  await page.goto(origin + "/zh/");
  await get("canvas[aria-label]").waitFor();
  await page.waitForTimeout(400);
  await shot("home");
  if (process.env.SHARE_PREVIEW) {
    await page.setViewportSize({ width: 1200, height: 630 });
    const style = await page.addStyleTag({
      content: `
        nav,.tools,.actions,.heroBase,.surface figcaption,#home:before { display:none!important }
        #home { min-height:calc(630px - var(--header)); padding:0 }
        .surface { width:81%; right:-5% }
        .intro { margin-top:-5% }
        .role { font-size:17px }
        .wrap.navbar { margin:0 30px }
      `,
    });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);
    await page.screenshot({ path: process.env.SHARE_PREVIEW });
    await style.evaluate((el) => el.remove());
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  await click(".language");
  await page.waitForURL("**/en/");
  await page.waitForTimeout(300);
  await page.goto(origin + "/");
  await page.waitForURL("**/en/");
  await click(".picker button");
  await click(".options button:nth-child(2)");
  await page.reload();
  await page.waitForTimeout(400);
  assert.equal(await get("html").getAttribute("data-theme"), "dark");
  await shot("dark");
  await click(".picker button");
  await click(".options button:nth-child(3)");
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.waitForFunction(
    () => document.documentElement.dataset.theme === "light",
  );
  await click(".picker button");
  await click(".options button:nth-child(1)");
  await click(".language");
  await page.waitForURL("**/zh/");
  await page.waitForTimeout(300);
  await click(".surface button");
  await click(".surface button");
  await get("canvas").press("ArrowUp");
  await click(".surface button:last-child");
  for (const lang of ["zh", "en"]) {
    await page.goto(origin + "/" + lang + "/");
    await page.waitForTimeout(250);
    await page.setViewportSize({ width: 1440, height: 900 });
    const down = page.waitForEvent("download");
    await click(".intro a[download]");
    assert.ok(
      (await down).suggestedFilename().endsWith(lang.toUpperCase() + ".pdf"),
    );
    const preview = await get("#about .inline").getAttribute("href");
    assert.ok(preview.endsWith(lang.toUpperCase() + ".pdf"));
    const response = await page.request.get(origin + preview);
    assert.ok((await response.body()).toString("ascii", 0, 4) === "%PDF");
    await click(".scroll");
    assert.equal(new URL(page.url()).hash, "#about");
    const copy = JSON.parse(fs.readFileSync("locales/" + lang + ".json", "utf8"));
    assert.equal(await get("#about .careerPaths").innerText(), copy.career);
    await shot("about-" + lang);
    await click("nav a[href='#experience']");
    await click("details summary");
    assert.ok(await get("details[open]").count());
    const education = get("#experience .split").first();
    assert.equal(await education.locator("details li").count(), 6);
    assert.doesNotMatch(
      await education.innerText(),
      /个人工程项目|Individual Engineering Project/,
    );
    assert.equal(await education.locator("a").count(), 0);
    const result = get("#experience .workResult");
    assert.match(await result.innerText(), /现场验收|acceptance tests/);
    assert.ok(
      await get('#experience a[href$="/projects/library/"]').isVisible(),
    );
    await result.scrollIntoViewIfNeeded();
    await shot("experience-" + lang);
    if (process.env.CAPTURES) {
      await page.setViewportSize({ width: 390, height: 844 });
      for (const selector of [".careerHeading", ".workResult"]) {
        await get(selector).evaluate((el) =>
          el.scrollIntoView({ block: "center" }),
        );
        await shot("mobile-" + lang + selector);
      }
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await click(".intro .primary");
    for (const [idx, n] of [10, 3, 7, 2, 7, 0].entries()) {
      await get(".filters button").nth(idx).click();
      assert.equal(await get(".project").count(), n);
    }
    await click(".filters button");
    await shot("projects" + lang);
    await click(".pager button:last-child");
    await page.waitForFunction(
      () => document.querySelector(".gallery").scrollLeft > 100,
    );
    await click(".pager button:first-child");
    await page.waitForFunction(
      () => document.querySelector(".gallery").scrollLeft === 0,
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await get(".pager").getByText("1 / 10").waitFor();
    await click(".pager button:last-child");
    await get(".pager").getByText("2 / 10").waitFor();
    await get(".filters button").nth(1).click();
    await get(".pager").getByText("1 / 3").waitFor();
    await click(".filters button");
    await page.setViewportSize({ width: 1440, height: 900 });
    await click(".project .inline");
    await page.waitForURL("**/projects/bess/");
    const thesisTitle = await get("h1").textContent();
    assert.match(await get(".detail").innerText(), /NESO/);
    assert.match(
      await get(".diagramNote").innerText(),
      /教学模型|teaching model/,
    );
    await click(".thesisLink");
    await page.waitForURL("**/research/frequency-control/");
    assert.deepEqual(await get(".services strong").allTextContents(), [
      "EFR",
      "DC",
      "DM",
      "DR",
    ]);
    assert.equal(
      await get('.detail a[href^="https://www.neso.energy/"]').count(),
      3,
    );
    await click(".thesisLink");
    await page.waitForURL("**/projects/bess/");
    assert.equal(await get("h1").textContent(), thesisTitle);
    await click(".language");
    await page.waitForURL(
      "**/" + (lang === "zh" ? "en" : "zh") + "/projects/bess/",
    );
    await page.goto(origin + "/" + lang + "/");
    await page.setViewportSize({ width: 375, height: 812 });
    await click(".menu");
    await click("nav a[href='#research']");
    assert.equal(await get("nav").isVisible(), false);
    await click("#lab button");
    await get(".plot").first().waitFor();
    await check(lang + " lab");
    await click(".controls .textButton");
    assert.equal(await get(".legend span").count(), 2);
    const nadir = await get(".readouts strong").last().textContent();
    await click("input[type=checkbox]");
    assert.notEqual(await get(".readouts strong").last().textContent(), nadir);
    for (const range of await get("input[type=range]").all())
      await range.press("ArrowRight");
    await click(".controls .actions button");
    await page.waitForTimeout(500);
    await click(".controls .actions button");
    const snap = await get(".legend").textContent();
    await page.waitForTimeout(200);
    assert.equal(await get(".legend").textContent(), snap);
    await click(".controls .actions button");
    await click(".controls .actions button:last-child");
    assert.equal(await get(".readouts strong").last().textContent(), nadir);
    await click(".controls .textButton");
    await click(".controls .textButton");
    for (const width of [375, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      await check(lang + " lab " + width);
      if (width === 1440 || width === 375) {
        await get(".labPanel").evaluate((el) => el.scrollIntoView());
        await shot("lab" + lang + width);
      }
    }
    for (const btn of await get(".skill button").all()) {
      await btn.click();
      assert.ok(await get(".related a").count());
      await btn.click();
    }
    await click("nav a[href='#contact']");
    const contactPhone = JSON.parse(
      fs.readFileSync("content/profile.json", "utf8"),
    ).phone;
    const phoneLink = get("#contact a[href^='tel:']");
    if (contactPhone) {
      assert.equal(
        await phoneLink.getAttribute("href"),
        "tel:" + contactPhone.replace(/\s/g, ""),
      );
    } else {
      assert.equal(await phoneLink.count(), 0);
    }
    assert.ok(
      (await get("#contact a[href^='mailto:']").getAttribute("href")).includes(
        "@",
      ),
    );
    assert.ok(await get(".publication .doi").count());
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"], { origin });
    for (const item of await get("#contact .contactLine").all()) {
      await item.locator("button").click();
      assert.equal(
        await page.evaluate(() => navigator.clipboard.readText()),
        (await item.locator("a").textContent()).replace(/\s/g, ""),
      );
    }
    await click(".publication button");
    assert.ok(
      (await page.evaluate(() => navigator.clipboard.readText())).includes(
        "10.1088/1742-6596/2608/1/012052",
      ),
    );
    await click("footer a");
    await page.waitForFunction(() => scrollY === 0);
    console.log("Interactions passed", lang);
  }
  assert.deepEqual(errors, []);
  console.log("Passed");
} finally {
  console.log(errors);
  await browser.close();
}
