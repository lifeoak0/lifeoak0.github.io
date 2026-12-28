import type { GetStaticPaths, GetStaticProps } from "next";
import { dictionaries, type Lang } from "../lib/content";
import { readPosts } from "../lib/posts";
import { simulate, defaults } from "../lib/model";
import { Layout } from "../components/Layout";
import { type PageData, Home, Detail } from "../components/Portfolio";
export const getStaticPaths: GetStaticPaths = () => {
  const paths = ["/"];
  for (const lang of ["zh", "en"] as const) {
    const t = dictionaries[lang];
    paths.push("/" + lang);
    for (const kind of ["projects", "research"] as const)
      for (const item of t[kind])
        paths.push("/" + lang + "/" + kind + "/" + item.id);
  }
  for (const p of readPosts()) paths.push("/" + p.lang + "/blog/" + p.slug);
  return { paths, fallback: false };
};
export const getStaticProps: GetStaticProps<PageData> = ({ params }) => {
  const [l = "zh", section = "", id = ""] = (params?.route || []) as string[],
    lang = l as Lang,
    other = lang === "zh" ? "en" : "zh";
  const all = readPosts();
  const post =
    section === "blog"
      ? all.find((p) => p.slug === id && p.lang === lang) || null
      : null;
  const posts = all
    .filter((p) => p.lang === lang)
    .map((p) => ({ ...p, html: "", toc: [] }));
  const alt =
    post && !all.some((p) => p.slug === id && p.lang === other)
      ? ""
      : "/" + other + "/" + (id ? section + "/" + id + "/" : "");
  const data = simulate(defaults).filter((_, i) => i % 25 === 0);
  const curves = [0, 1, 2].map((k) => {
    const v = data.map((r) => r.values[k]),
      min = Math.min(...v),
      range = Math.max(...v) - min;
    return v
      .map(
        (y, i) =>
          (i ? "L" : "M") +
          ((535 * i) / 120).toFixed(1) +
          " " +
          (65 - ((y - min) * 50) / range).toFixed(1),
      )
      .join("");
  });
  return { props: { lang, section, id, posts, post, curves, alt } };
};
export default function Page(props: PageData) {
  const { lang, section, id, post, alt } = props,
    t = dictionaries[lang],
    home = !id;
  const item =
    post ||
    (section === "projects" ? t.projects : t.research).find((p) => p.id === id);
  const title = item
    ? item.title + " · " + t.name
    : t.name +
      " · " +
      dictionaries[lang === "zh" ? "en" : "zh"].name +
      " | " +
      t.seo;
  const url = "/" + lang + "/" + (id ? section + "/" + id + "/" : "");
  return (
    <div id="top">
      <Layout
        {...{ lang, t, alt, url, title, home }}
        description={item?.summary || t.bio}
      >
        {home ? <Home {...props} t={t} /> : <Detail {...props} t={t} />}
      </Layout>
    </div>
  );
}
