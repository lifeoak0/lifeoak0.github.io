import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const cfg = read("content/profile.json");
const escape = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const link = (url, text) =>
  '<a href="' + escape(url) + '">' + escape(text) + "</a>";
const font = (family, filename, style = "normal") => {
  const bytes = fs.readFileSync(
    "node_modules/@fontsource-variable/" +
      filename.split("-latin")[0] +
      "/files/" +
      filename +
      ".woff2",
  );
  return (
    "@font-face{font-family:" +
    family +
    ";font-weight:100 900;font-style:" +
    style +
    ";src:url(data:font/woff2;base64," +
    bytes.toString("base64") +
    ') format("woff2")}'
  );
};
const css = [
  font("Lora", "lora-latin-wght-normal"),
  font("Cormorant", "cormorant-garamond-latin-wght-italic", "italic"),
  font("Inter", "inter-latin-wght-normal"),
  fs.readFileSync("scripts/resume.css", "utf8"),
].join("\n");

// Fixed, print-resolution point cloud. No remote assets or screenshot of the homepage.
function ribbon() {
  const c = document.querySelector("canvas");
  const ctx = c.getContext("2d");
  let seed = 4289;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const { cos, sin, PI } = Math;
  for (let i = 0; i < 42000; i++) {
    const a = 2 * PI * random(),
      b = 2 * PI * random(),
      r = Math.sqrt(-2 * Math.log(1 - random()));
    const sx = r * cos(b),
      sy = r * sin(b);
    const x = 697 + 509 * cos(a) + 57 * sin(2 * a) + sx * (42 + 30 * sin(a));
    const y =
      337 -
      170 * sin(a) -
      79 * sin(2 * a) +
      39 * cos(3 * a) +
      sy * (36 + 29 * cos(2 * a + 0.7)) +
      sx * 30 * cos(a);
    ctx.fillStyle = "rgba(16,18,15," + (0.18 + 0.6 * random()) + ")";
    ctx.fillRect(x, y, 2.8, 2.8);
  }
  ctx.fillStyle = "#171814";
  ctx.fillRect(1196, 366, 20, 20);
}

function cv(lang, phone) {
  const zh = lang === "zh";
  const t = read("locales/" + lang + ".json"),
    text = read("locales/cv." + lang + ".json"),
    headings = read("locales/cv.en.json").headings;
  const home = cfg.url + "/" + lang + "/";
  const signature = t.folio.signature;
  const project = (id, title) => link(home + "projects/" + id + "/", title);
  const contact = [
    phone && link("tel:" + phone.replace(/\s/g, ""), phone),
    cfg.email && link("mailto:" + cfg.email, cfg.email),
    link(home, new URL(cfg.url).host + " ↗"),
    !phone &&
      cfg.github &&
      link(cfg.github, cfg.github.replace("https://", "") + " ↗"),
  ]
    .filter(Boolean)
    .join("<i></i>");
  const section = (num, body) =>
    "<section><aside><small>0" +
    num +
    "</small><h2>" +
    escape(text.headings[num - 1]) +
    "</h2>" +
    (zh ? "<em>" + headings[num - 1] + "</em>" : "") +
    "</aside><div>" +
    body +
    "</div></section>";
  const paragraphs = (items) =>
    items.map((v) => "<p>" + escape(v) + "</p>").join("");
  const row = (name, date = "", note = "", lines = []) =>
    '<article><div class="heading"><h3>' +
    name +
    "</h3><time>" +
    escape(date) +
    "</time></div>" +
    (note ? "<strong>" + escape(note) + "</strong>" : "") +
    paragraphs(lines) +
    "</article>";
  const entry = (id) => {
    const source = t.projects.find((p) => p.id === id);
    const [name, note, ...lines] = text[id];
    return row(
      project(id, name),
      source.date || note,
      source.date ? note : "",
      lines,
    );
  };
  const footer = (num) =>
    "<footer><span>" +
    link(home, signature) +
    "</span><span>" +
    link(home, new URL(cfg.url).host + " ↗") +
    "</span><span>0" +
    num +
    "　/　02</span></footer>";
  const hero =
    '<header><canvas width="1400" height="690"></canvas><h1>' +
    escape(signature) +
    (zh ? "<b>" + escape(t.name) + "</b>" : "") +
    "</h1><em>" +
    escape(text.subtitle) +
    "</em><address>" +
    contact +
    "</address></header>";
  const study = t.edu
    .map((e, i) =>
      row(
        escape(e.name) + (zh ? " <span>" + escape(e.alias) + "</span>" : ""),
        e.date,
        i === 0 ? text.degree : e.degree,
        [i === 0 ? text.courses : e.state],
      ),
    )
    .join("");
  const internship = t.work
    .map((w, i) =>
      row(
        i === 0
          ? project("library", zh ? w.name : "Beijing Shuwei")
          : escape(w.name),
        w.date,
        i === 0 ? text.position : w.position,
        i === 0 ? text.work : w.tasks,
      ),
    )
    .join("");
  const page1 =
    hero +
    "<main>" +
    section(1, study) +
    section(2, internship) +
    section(3, entry("bess")) +
    section(4, entry("bradley-iii")) +
    "</main>" +
    footer(1);
  const work = [
    "converters",
    "line-follower",
    "circuits",
    "band-pass-filter",
    "net-zero",
    "stocksense",
  ]
    .map(entry)
    .join("");
  const papers = cfg.publications
    .map(
      (p) =>
        row(link("https://doi.org/" + p.doi, p.title), p.year, "", [
          p.authors + " · " + p.journal + " · " + text.paper,
        ]) +
        '<div class="doi">' +
        link("https://doi.org/" + p.doi, "DOI " + p.doi + " ↗") +
        "</div>",
    )
    .join("");
  const skills = text.skills
    .map(
      ([k, v]) =>
        '<div class="skill"><b>' +
        escape(k) +
        "</b><span>" +
        escape(v) +
        "</span></div>",
    )
    .join("");
  const page2 =
    '<div class="running">' +
    link(home, signature) +
    "<em>curriculum vitae</em></div><main>" +
    section(5, work) +
    (papers ? section(6, papers) : "") +
    section(7, skills) +
    "</main>" +
    footer(2);
  return (
    '<!doctype html><html lang="' +
    (zh ? "zh-CN" : "en") +
    '"><meta charset="utf-8"><title>' +
    escape(zh ? t.name + " · Yongcheng Liu" : "Yongcheng Liu") +
    " | Curriculum Vitae</title><style>" +
    css +
    '</style><body><div class="sheet">' +
    page1 +
    '</div><div class="sheet second">' +
    page2 +
    "</div></body></html>"
  );
}
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
try {
  const page = await browser.newPage();
  await page.emulateMedia({ media: "print" });
  const local = process.env.CV_PERSONAL_PDF;
  if (local && path.resolve(local).startsWith(process.cwd()))
    throw Error("Keep the personal copy outside the repository");
  for (const lang of local ? ["zh"] : ["zh", "en"]) {
    const output =
      local || "public/resume/Liu-Yongcheng-" + lang.toUpperCase() + ".pdf";
    await page.setContent(cv(lang, local ? process.env.CV_CONTACT : cfg.phone));
    await page.evaluate(ribbon);
    await page.evaluate(() => document.fonts.ready);
    const clearance = await page.evaluate(() =>
      Array.from(document.querySelectorAll("main"), (el) =>
        Math.round(
          el.nextElementSibling.getBoundingClientRect().top -
            el.lastElementChild.getBoundingClientRect().bottom,
        ),
      ),
    );
    console.log(lang, "space above footers", clearance);
    if (clearance.some((n) => n < 9))
      throw Error(
        "CV content exceeds the printable page. Shorten the corresponding entry.",
      );
    fs.mkdirSync(path.dirname(output), { recursive: true });
    await page.pdf({
      path: output,
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
    });
  }
} finally {
  await browser.close();
}
