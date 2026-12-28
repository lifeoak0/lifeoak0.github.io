import fs from "node:fs";
import matter from "gray-matter";
import MarkdownIt from "markdown-it";
import { katex } from "@mdit/plugin-katex";
import hljs from "highlight.js";
import type { Post, Lang } from "./content";
export function readPosts(): Post[] {
  return fs
    .readdirSync("content/blog")
    .flatMap((file) => {
      const parts = /^([a-z0-9-]+)\.(zh|en)\.md$/.exec(file);
      if (!parts) return [];
      const [, slug, locale] = parts,
        lang = locale as Lang;
      const { data, content } = matter(
        fs.readFileSync("content/blog/" + file, "utf8"),
      );
      if (data.draft || !data.title) return [];
      const toc: Post["toc"] = [];
      const md = new MarkdownIt({
        html: false,
        linkify: true,
        highlight: (s, l) =>
          l && hljs.getLanguage(l)
            ? hljs.highlight(s, { language: l }).value
            : "",
      }).use(katex, { trust: false, throwOnError: false });
      md.renderer.rules.heading_open = (tokens, i, options, env, self) => {
        const id = "part-" + toc.length;
        tokens[i].attrSet("id", id);
        toc.push({ id, label: tokens[i + 1].content });
        return self.renderToken(tokens, i, options);
      };
      const n = content.match(/[\u3400-\u9fff]|[a-z0-9]+/gi)?.length ?? 0;
      return [
        {
          slug,
          lang,
          title: String(data.title),
          summary: String(data.summary || data.title),
          category: Number(data.category || 1),
          tags: (data.tags || []).map(String),
          minutes: Math.max(1, Math.ceil(n / (lang === "zh" ? 350 : 220))),
          date: data.date ? new Date(data.date).toISOString().slice(0, 10) : "",
          html: md.render(content),
          toc,
        },
      ];
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}
