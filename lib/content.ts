import zh from "../locales/zh.json";
import en from "../locales/en.json";
import profile from "../content/profile.json";
export const dictionaries = { zh, en };
export type Copy = typeof zh;
export type Lang = keyof typeof dictionaries;
export type Project = Copy["projects"][number];
export type Post = {
  slug: string;
  lang: Lang;
  title: string;
  date: string;
  category: number;
  tags: string[];
  minutes: number;
  html: string;
  toc: { id: string; label: string }[];
  summary: string;
};
type Publication = {
  title: string;
  authors: string;
  journal: string;
  year: string;
  project?: string;
  index?: string;
  doi?: string;
  pdf?: string;
  github?: string;
  bibtex?: string;
};
type Resource = { zh: string; en: string; url: string };
export const config: Omit<
  typeof profile,
  "publications" | "resources" | "skillLinks"
> & {
  publications: Publication[];
  resources: Resource[][];
  skillLinks: Record<string, string[]>;
} = {
  ...profile,
  url: process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || profile.url,
};
export const socials = [
  ["GitHub", config.github],
  ["LinkedIn", config.linkedin],
  ["Google Scholar", config.scholar],
].filter((s) => s[1]);
export const pathFor = (lang: Lang, section: string, id: string) =>
  "/" + lang + "/" + section + "/" + id + "/";
