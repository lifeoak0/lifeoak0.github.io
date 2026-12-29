import fs from "node:fs";
import path from "node:path";

// Pages can serve a cached HTML document after its hashed stylesheet has
// expired. Ship each static page with the exact CSS it was built against.
const root = path.resolve("dist");
const styles = new Map();
const pages = fs
  .readdirSync(root, { recursive: true })
  .filter((name) => name.endsWith(".html"));
for (const page of pages) {
  const filename = path.join(root, page);
  let count = 0;
  const html = fs
    .readFileSync(filename, "utf8")
    .replace(/<link\b[^>]*>/gi, (tag) => {
      const href = /\bhref="(\/_next\/static\/css\/[\w.-]+\.css)"/.exec(
        tag,
      )?.[1];
      if (!href) return tag;
      if (tag.includes('rel="preload"')) return "";
      if (!tag.includes('rel="stylesheet"')) return tag;
      if (!styles.has(href)) {
        const css = fs.readFileSync(path.join(root, href), "utf8");
        // Only root-relative URLs and data URLs resolve identically in a
        // stylesheet and in a nested HTML page.
        if (
          !css ||
          /<\/style/i.test(css) ||
          /url\((?!["']?(?:\/|data:))/.test(css)
        )
          throw Error("Cannot safely inline " + href);
        styles.set(href, css);
      }
      count++;
      return '<style data-site-css="">' + styles.get(href) + "</style>";
    });
  if (!count || /<link\b[^>]+\/_next\/static\/css\//.test(html))
    throw Error("Missing inline styles in " + page);
  fs.writeFileSync(filename, html);
}
console.log("Embedded production styles in", pages.length, "HTML files");
