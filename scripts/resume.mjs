import { chromium } from "playwright-core";
import fs from "node:fs";
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const cfg = read("content/profile.json");
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
try {
  const page = await browser.newPage();
  const escape = (x) =>
    String(x)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  for (const lang of ["zh", "en"]) {
    const t = read("locales/" + lang + ".json");
    const fmt = (tag, s) => "<" + tag + ">" + escape(s) + "</" + tag + ">";
    const h = (s) => fmt("h2", s),
      p = (s) => fmt("p", s),
      b = (s) => fmt("b", s);
    const row = (name, meta) =>
      "<div>" + b(name) + fmt("small", meta) + "</div>";
    const body = [
      "<header>" +
        fmt("h1", t.name) +
        fmt("span", lang === "zh" ? read("locales/en.json").name : "") +
        "</header>",
      row(t.role, t.place),
      p(
        [cfg.email, cfg.phone, cfg.github, cfg.linkedin, cfg.scholar]
          .filter(Boolean)
          .join(" · "),
      ),
      p(t.bio),
      h(t.titles.education),
      ...t.edu.map(
        (e) => row(e.name, e.date) + p([e.degree, e.state].join("  /  ")),
      ),
      h(t.titles.experience),
      ...t.work.map(
        (w) =>
          row(w.name + " · " + w.position + " / " + w.type, w.date) +
          "<ul>" +
          w.tasks.map((s) => fmt("li", s)).join("") +
          "</ul>",
      ),
      h(t.titles.projects),
      ...t.projects
        .filter((x) => !cfg.publications.some((pub) => pub.project === x.id))
        .map(
          (x, i) =>
            (i === 3
              ? "<div class='break'>" +
                b(t.name) +
                "<small>" +
                escape(t.titles.projects) +
                " · 02</small></div>"
              : "") +
            row(x.title, x.date || x.status || x.kind) +
            p(x.summary),
        ),
      ...(cfg.publications.length
        ? [
            h(t.pub),
            ...cfg.publications.map(
              (x) =>
                row(x.title, x.year) +
                p(
                  [x.authors, x.journal, x.index, t.pubType]
                    .filter(Boolean)
                    .join(" · "),
                ) +
                (x.doi
                  ? "<a href='https://doi.org/" +
                    escape(x.doi) +
                    "'>DOI " +
                    escape(x.doi) +
                    "</a>"
                  : ""),
            ),
          ]
        : []),
      h(t.titles.skills),
      ...t.skills.map(
        ([label, ...list]) =>
          "<section>" + b(label) + fmt("span", list.join(" · ")) + "</section>",
      ),
    ].join("");
    await page.setContent(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${escape(t.name)}</title><style>
@page{size:A4;margin:14mm 0} .break{break-before:page;border-bottom:2px solid #151515;padding-bottom:8px;margin-top:0;font-size:15pt}a{color:#1e55b6;text-decoration:none}*{box-sizing:border-box}body{font-family:Arial,"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif;margin:0;padding:0 16mm;width:210mm;color:#181b21;font-size:10.5pt;line-height:1.52}header{display:flex;align-items:baseline;gap:16px;border-bottom:2px solid #171717;padding-bottom:10px}header span{font-size:17pt;color:#475569}h1{margin:0;font-size:26pt;letter-spacing:-1px}h2{font-size:12pt;color:#1e55b6;margin:18px 0 7px;border-bottom:1px solid #ccd3df;padding-bottom:4px}div{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-top:14px;font-size:11pt}small{white-space:nowrap;color:#414856;font-size:9pt}p,ul{margin:3px 0;color:#343b46}ul{padding-left:18px}li{margin-bottom:2px}section{display:grid;grid-template-columns:155px 1fr;margin-top:5px}section span{color:#343b46}p:empty{display:none}</style><body>${body}</body></html>`);
    fs.mkdirSync("public/resume", { recursive: true });
    await page.pdf({
      path: "public/resume/Liu-Yongcheng-" + lang.toUpperCase() + ".pdf",
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
    });
  }
} finally {
  await browser.close();
}
