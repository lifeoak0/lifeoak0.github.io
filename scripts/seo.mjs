import fs from "node:fs";
import path from "node:path";
const profile = JSON.parse(fs.readFileSync("content/profile.json", "utf8"));
const url = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || profile.url;
if (!/^https?:\/\/[^/]+$/.test(url))
  throw Error(
    "Use a root URL such as https://YOUR_USERNAME.github.io (GitHub Pages requires a user site repository named YOUR_USERNAME.github.io).",
  );
const pages = fs
  .readdirSync("dist", { recursive: true })
  .map((f) => f.split(path.sep).join("/"))
  .filter((f) => /^(zh|en)\/(.*\/)?index\.html$/.test(f));
if (!pages.length) throw Error("No pages exported");
fs.writeFileSync(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    pages
      .map((p) => "<url><loc>" + url + "/" + p.slice(0, -10) + "</loc></url>")
      .join("\n") +
    "</urlset>",
);
fs.writeFileSync(
  "dist/robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + url + "/sitemap.xml\n",
);
