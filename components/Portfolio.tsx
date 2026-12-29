import { useState, useEffect, useRef, lazy, Suspense } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  FileText,
  ChevronDown,
  Code2,
  Boxes,
  Cpu,
  ChartLine,
  Languages,
  Activity,
} from "lucide-react";
import {
  config,
  dictionaries,
  pathFor,
  type Copy,
  type Lang,
  type Post,
  type Project,
} from "../lib/content";
import { CV, Social, CopyButton } from "./Layout";
import Surface from "./Surface";
import { Cover } from "./Covers";
import { Highlights, Findings } from "./Findings";
const Lab = lazy(() => import("./Lab"));
export type PageData = {
  lang: Lang;
  section: string;
  id: string;
  posts: Post[];
  post: Post | null;
  curves: string[];
  alt: string;
};
type Props = PageData & { t: Copy };
function Title({ name, t }: { name: keyof Copy["titles"]; t: Copy }) {
  return (
    <div className="title reveal">
      <span className="eyebrow" aria-hidden="true">
        {dictionaries.en.titles[name]}
      </span>
      <h2>{t.titles[name]}</h2>
    </div>
  );
}
function Tags({ items }: { items: string[] }) {
  return items.length ? (
    <div className="tags">
      {items.map((x) => (
        <span key={x}>{x}</span>
      ))}
    </div>
  ) : null;
}
function Related({ ids, t, lang }: { ids: string[]; t: Copy; lang: Lang }) {
  return (
    <>
      {t.projects
        .filter((p) => ids.includes(p.id))
        .map((p) => (
          <a
            key={p.id}
            className="inline"
            href={pathFor(lang, "projects", p.id)}
          >
            {p.title}
          </a>
        ))}
    </>
  );
}
function Publication({
  t,
  project,
  lang,
}: {
  t: Copy;
  project?: string;
  lang: Lang;
}) {
  return (
    <>
      {config.publications
        .filter((x) => !project || x.project === project)
        .map((p) => (
          <article className="publication" key={p.title}>
            <div className="pubMeta">
              {p.year}{" "}
              {p.index && (
                <span>
                  {p.index} · {t.pubType}
                </span>
              )}
            </div>
            <h4>
              {p.doi ? (
                <a
                  href={"https://doi.org/" + p.doi}
                  target="_blank"
                  rel="noreferrer"
                >
                  {p.title}
                </a>
              ) : (
                p.title
              )}
            </h4>
            <p>
              {p.authors} · {p.journal}
            </p>
            {p.doi && (
              <a
                className="doi"
                href={"https://doi.org/" + p.doi}
                target="_blank"
                rel="noreferrer"
              >
                DOI {p.doi}
              </a>
            )}
            <div className="row">
              {!project && p.project && (
                <a
                  className="inline"
                  href={pathFor(lang, "projects", p.project)}
                >
                  {t.details}
                </a>
              )}
              {p.pdf && <a href={p.pdf}>PDF</a>}
              {p.github && <a href={p.github}>GitHub</a>}
              {p.bibtex && (
                <span className="row">
                  BibTeX <CopyButton value={p.bibtex} label="BibTeX" t={t} />
                </span>
              )}
            </div>
          </article>
        ))}
    </>
  );
}
function Links({ p, t }: { p: Project; t: Copy }) {
  return (
    <>
      {p.github && <a href={p.github}>GitHub</a>}
      {config.publications.find((x) => x.project === p.id && x.doi) && (
        <a
          className="inline"
          href={
            "https://doi.org/" +
            config.publications.find((x) => x.project === p.id)?.doi
          }
          target="_blank"
          rel="noreferrer"
        >
          {t.paperLink}
        </a>
      )}
      {p.demo && <a href={p.demo}>{t.demo}</a>}
    </>
  );
}
function Timeline({ t, lang }: Props) {
  return (
    <section id="experience" data-nav="experience">
      <div className="split">
        <Title name="education" t={t} />
        <div>
          {t.edu.map((e) => (
            <article className="timeline reveal" key={e.name}>
              {e.logo && (
                <img
                  loading="lazy"
                  className="logo"
                  src={e.logo}
                  alt={e.name}
                />
              )}
              <div className="meta">
                <time>{e.date}</time>
                <span>{e.state}</span>
              </div>
              <h3>{e.name}</h3>
              <div className="muted">
                {e.alias} · {e.city}
              </div>
              <p>
                {lang === "zh" && <>{e.subject} · </>}
                {e.degree}
              </p>
              {!!e.classes.length && (
                <details>
                  <summary>{t.course}</summary>
                  <ul>
                    {e.classes.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </details>
              )}
              <Related ids={e.related} {...{ lang, t }} />
            </article>
          ))}
        </div>
      </div>
      <div className="split">
        <Title name="experience" t={t} />
        <div>
          {t.work.map((w) => (
            <article className="timeline reveal" key={w.name}>
              {w.logo && (
                <img
                  className="logo"
                  loading="lazy"
                  src={w.logo}
                  alt={w.name}
                />
              )}
              <div className="meta">
                {w.date && <time>{w.date}</time>}
                {w.city}
                <span>{w.type}</span>
              </div>
              <h3>{w.position}</h3>
              <div className="employer">{w.name}</div>
              <Related ids={w.related} {...{ lang, t }} />
              {w.result && (
                <div className="workResult">
                  <h4>{t.resultLabel}</h4>
                  <p>{w.result}</p>
                </div>
              )}
              <ul>
                {w.tasks.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
              <Tags items={w.stack} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
function Filters({
  labels,
  current,
  set,
}: {
  labels: string[];
  current: number;
  set: (i: number) => void;
}) {
  return (
    <div className="filters">
      {labels.map((s, i) => (
        <button key={s} aria-pressed={i === current} onClick={() => set(i)}>
          {s}
        </button>
      ))}
    </div>
  );
}
function Projects({ lang, t, curves }: Props) {
  const [filter, set] = useState(0);
  const rail = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(1);
  useEffect(() => {
    const twoUp = matchMedia("(min-width:961px)");
    const sync = () => setVisible(twoUp.matches ? 2 : 1);
    sync();
    twoUp.addEventListener("change", sync);
    return () => twoUp.removeEventListener("change", sync);
  }, []);
  function step(dir: number) {
    const row = rail.current!;
    const target = row.children[index + dir] as HTMLElement | undefined;
    if (target)
      row.scrollTo({
        left: target.offsetLeft,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }
  const list = t.projects.filter(
    (p) => !filter || p.categories.includes(filter),
  );
  return (
    <section id="projects" data-nav="projects">
      <div className="galleryHead">
        <Title name="projects" t={t} />
        {list.length > visible && (
          <div className="pager">
            <button
              className="icon"
              aria-label={t.folio.prev}
              disabled={!index}
              onClick={() => step(-1)}
            >
              <ArrowLeft />
            </button>
            <span aria-live="polite">
              {index + 1}
              {visible === 2 && <>–{index + 2}</>} / {list.length}
            </span>
            <button
              className="icon"
              aria-label={t.folio.next}
              disabled={index >= list.length - visible}
              onClick={() => step(1)}
            >
              <ArrowRight />
            </button>
          </div>
        )}
      </div>
      <Filters
        current={filter}
        set={(i) => {
          set(i);
          setIndex(0);
        }}
        labels={t.filters}
      />
      {!list.length && <p role="status">{t.none}</p>}
      <div
        key={filter}
        className="gallery"
        ref={rail}
        aria-label={t.folio.gallery}
        role="region"
        onScroll={(e) => {
          const el = e.currentTarget;
          const next = el.children[1] as HTMLElement | undefined;
          if (next)
            setIndex(
              Math.max(
                0,
                Math.min(
                  list.length - visible,
                  Math.round(el.scrollLeft / next.offsetLeft),
                ),
              ),
            );
        }}
      >
        {list.map((p) => {
          const href = pathFor(lang, "projects", p.id);
          return (
            <article className="project" key={p.id}>
              <div className="art">
                <Cover {...{ p, t, curves }} />
                <a href={href} aria-label={p.title} className="coverLink" />
              </div>
              <div>
                <div className="meta">
                  {p.kind}
                  {p.date && <time>{p.date}</time>}
                  {p.status && <span>{p.status}</span>}
                </div>
                <h3>
                  <a href={href}>{p.title}</a>
                </h3>
                <p>{p.summary}</p>
                <Tags items={p.stack} />
                <div className="row">
                  <a className="inline" href={href}>
                    {t.details}
                  </a>
                  {p.id === "bess" && (
                    <a className="inline" href="#lab">
                      <Activity size={17} />
                      {t.titles.lab}
                    </a>
                  )}
                  <Links p={p} t={t} />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
function Research({ lang, t }: Props) {
  return (
    <section id="research" data-nav="research" className="split">
      <div>
        <Title t={t} name="research" />
        <h3 className="minor">{t.interestsLabel}</h3>
        <ul>
          {t.interests.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>
      <div>
        <span className="eyebrow">{t.current}</span>
        {t.research.map((r) => (
          <article key={r.id}>
            <h3>{r.title}</h3>
            <p>{r.summary}</p>
            <div className="row">
              <a className="inline" href={pathFor(lang, "research", r.id)}>
                {t.details}
              </a>
              <span className="muted">{r.status}</span>
            </div>
          </article>
        ))}
        {!!config.publications.length && <h3 id="publications">{t.pub}</h3>}
        <Publication t={t} lang={lang} />
        {config.resources.map((items, i) =>
          items.length ? (
            <div key={i}>
              <h3>{t.resources[i]}</h3>
              {items.map((x) => (
                <a className="inline" href={x.url} key={x.url}>
                  {x[lang]}
                </a>
              ))}
            </div>
          ) : null,
        )}
      </div>
    </section>
  );
}
function Skills({ lang, t }: Props) {
  const [selected, set] = useState("");
  return (
    <section id="skills" className="split">
      <Title t={t} name="skills" />
      <div>
        {t.skills.map(([label, ...skills], i) => {
          const Icon = [Code2, Boxes, Cpu, ChartLine, Languages][i] || Code2;
          return (
            <div className="skill" key={label}>
              <h3 className="minor">
                <Icon size={19} />
                {label}
              </h3>
              <div className="row">
                {skills.map((s, j) => {
                  const key = dictionaries.en.skills[i][j + 1],
                    ids = config.skillLinks[key] || [];
                  return ids.length ? (
                    <button
                      key={s}
                      aria-expanded={selected === key}
                      onClick={() => set(selected === key ? "" : key)}
                    >
                      {s}
                      <ChevronDown size={14} />
                    </button>
                  ) : (
                    <span key={s}>{s}</span>
                  );
                })}
              </div>
              {dictionaries.en.skills[i].includes(selected) && (
                <div className="related">
                  {t.related} ·{" "}
                  <Related
                    t={t}
                    lang={lang}
                    ids={config.skillLinks[selected]}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
function Blog({ t, posts }: Props) {
  const [q, search] = useState(""),
    [f, set] = useState(0);
  const list = posts.filter(
    (p) =>
      (!f || f === p.category) &&
      [p.title, p.summary, ...p.tags]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <section id="blog">
      <Title name="blog" t={t} />
      <input
        type="search"
        aria-label={t.search}
        placeholder={t.search}
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <Filters labels={t.categories} current={f} set={set} />
      {list.map((p) => (
        <article key={p.slug}>
          <div className="meta">
            {p.date} · {p.minutes} {t.minutes} · {t.categories[p.category]}
          </div>
          <h3>
            <a href={pathFor(p.lang, "blog", p.slug)}>{p.title}</a>
          </h3>
          <Tags items={p.tags} />
        </article>
      ))}
      {!list.length && <p>{t.none}</p>}
    </section>
  );
}
function Topic({ t, paused }: { t: Copy; paused: boolean }) {
  const [current, change] = useState(0);
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) change((i) => (i + 1) % t.folio.topics.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [paused, t.folio.topics.length]);
  return (
    <div className="topic" aria-label={t.folio.topics.join(", ")}>
      <span key={current} aria-hidden="true">
        {t.folio.topics[current]}
        <svg
          viewBox="0 0 34 34"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
        >
          {current === 0 ? (
            <>
              <circle cx="17" cy="17" r="13" strokeDasharray="1.5 2" />
              <circle cx="17" cy="17" r="3" fill="currentColor" />
            </>
          ) : current === 1 ? (
            <path d="M1 17 Q5 17 8 6 T15 17 T22 17 T29 17 H33" />
          ) : current === 2 ? (
            <>
              <path d="M4 29L12 10L25 19L30 5" />
              <circle cx="12" cy="10" r="3" />
              <circle cx="25" cy="19" r="3" />
            </>
          ) : (
            <>
              <ellipse
                cx="17"
                cy="17"
                rx="16"
                ry="7"
                transform="rotate(-40 17 17)"
              />
              <ellipse
                cx="17"
                cy="17"
                rx="16"
                ry="7"
                transform="rotate(40 17 17)"
              />
            </>
          )}
        </svg>
      </span>
    </div>
  );
}
export function Home(props: Props) {
  const { t, lang, posts } = props,
    [lab, open] = useState(false);
  const [paused, pause] = useState(true);
  const portrait = config.hero === "portrait" && config.portrait;
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => pause(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);
  return (
    <>
      <section id="home" data-label={t.folio.index}>
        <div className="hero">
          <div className="intro">
            <h1>{t.folio.signature}</h1>
            <Topic t={t} paused={paused || !!portrait} />
            <p className="role">
              {t.folio.school}
              <span> · </span>
              {t.role}
            </p>
            <div className="actions">
              <a className="btn primary" href="#projects">
                {t.folio.go}
                <ArrowUpRight />
              </a>
              <CV {...{ lang, t }} />
            </div>
          </div>
          {portrait ? (
            <img src={config.portrait} alt={t.name} className="portrait" />
          ) : (
            <Surface t={t} paused={paused} toggle={() => pause((v) => !v)} />
          )}
        </div>
        <div className="heroBase">
          <Social t={t} small />
          <a className="scroll" href="#about" aria-label={t.scroll}>
            <ArrowDown />
          </a>
          <span>{t.place}</span>
        </div>
      </section>
      <section id="about" data-nav="about" className="split">
        <div>
          <Title t={t} name="about" />
          {config.portrait ? (
            <img
              className="avatar"
              loading="lazy"
              alt={t.name}
              src={config.portrait}
            />
          ) : null}
          <h3>{t.name}</h3>
          <p>
            {t.role}
            <br />
            {t.place}
            <br />
            {t.languages} · {t.langs}
          </p>
          {config.resume[lang] && (
            <a
              className="inline"
              target="_blank"
              rel="noreferrer"
              href={config.resume[lang]}
            >
              <FileText size={17} />
              {t.preview}
            </a>
          )}
        </div>
        <div className="essay">
          {t.aboutText.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {!!t.career.length && (
            <>
              <div className="careerHeading">
                <h3>{t.careerLabel}</h3>
                {t.preferredLocations && <small>{t.preferredLocations}</small>}
              </div>
              <dl className="careerPaths">
                {t.career.map(({ title, description }) => (
                  <div key={title}>
                    <dt>{title}</dt>
                    <dd>{description}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </div>
      </section>
      <Timeline {...props} />
      <Projects {...props} />
      <Research {...props} />
      <section id="lab" data-nav="research">
        <div className="labTop">
          <div>
            <Title t={t} name="lab" />
            <p>{t.lab.info}</p>
          </div>
          {!lab && (
            <button className="btn primary" onClick={() => open(true)}>
              <Activity />
              {t.lab.open}
            </button>
          )}
        </div>
        {lab && (
          <Suspense fallback={<p>{t.lab.loading}</p>}>
            <Lab t={t} />
          </Suspense>
        )}
      </section>
      <Skills {...props} />
      {!!posts.length && <Blog {...props} />}
      <section id="contact" data-nav="contact">
        <Title t={t} name="contact" />
        <p>{t.connect}</p>
        <Social t={t} />
        <div className="actions">
          <CV {...{ lang, t }} />
          {config.resume[lang] && (
            <a
              className="inline"
              target="_blank"
              rel="noreferrer"
              href={config.resume[lang]}
            >
              {t.preview}
            </a>
          )}
        </div>
      </section>
    </>
  );
}
export function Detail({ lang, t, section, id, post, posts, curves }: Props) {
  const p = t.projects.find((p) => section === "projects" && p.id === id);
  const item = p || t.research.find((r) => r.id === id);
  const headings = p ? (p.sectionTitles ?? t.sections) : t.researchSections;
  const thesis = id === "bess" || id === "frequency-control";
  const related = posts.filter(
    (x) =>
      post &&
      x.slug !== post.slug &&
      (x.category === post.category ||
        x.tags.some((y) => post.tags.includes(y))),
  );
  return (
    <article className={thesis ? "detail thesis" : "detail"} data-nav={section}>
      <a className="inline" href={"/" + lang + "/#" + section}>
        {t.titles[section as keyof Copy["titles"]]}
      </a>
      {post ? (
        <>
          <h1>{post.title}</h1>
          <p>
            {post.date} · {post.minutes} {t.minutes}
          </p>
          <Tags items={post.tags} />
          {!!post.toc.length && (
            <aside>
              <h3>{t.toc}</h3>
              {post.toc.map((h) => (
                <a className="inline" key={h.id} href={"#" + h.id}>
                  {h.label}
                </a>
              ))}
            </aside>
          )}
          <div
            className="prose"
            dangerouslySetInnerHTML={{ __html: post.html }}
          />
          {!!related.length && <h3>{t.relatedPosts}</h3>}
          {related.map((x) => (
            <a
              className="inline"
              key={x.slug}
              href={pathFor(lang, "blog", x.slug)}
            >
              {x.title}
            </a>
          ))}
        </>
      ) : (
        item && (
          <>
            <h1>{item.title}</h1>
            <div className="meta">
              {p?.kind} {p?.date} {item.status && <span>{item.status}</span>}
            </div>
            <p className="lead">{item.summary}</p>
            {thesis && (
              <a
                className="inline thesisLink"
                href={
                  p
                    ? pathFor(lang, "research", "frequency-control")
                    : pathFor(lang, "projects", "bess")
                }
              >
                {p ? t.thesis.toResearch : t.thesis.toProject} →
              </a>
            )}
            {p && <Highlights project={p} />}
            {p && (
              <>
                <Tags items={p.stack} />
                <div className="row">
                  <Links {...{ p, t }} />
                </div>
                <Cover {...{ p, t, curves }} />
              </>
            )}
            {id === "bess" && (
              <small className="diagramNote">{t.thesis.caption}</small>
            )}
            {id === "band-pass-filter" && (
              <small className="diagramNote">{t.responseNote}</small>
            )}
            {item.sections.map((s, i) =>
              s ? (
                <div key={i}>
                  <h2>{headings[i]}</h2>
                  <p>{s}</p>
                  {id === "frequency-control" && i === 3 && (
                    <dl className="services">
                      {t.thesis.services.map(([code, name, description]) => (
                        <div key={code}>
                          <dt>
                            <strong>{code}</strong>
                            {name}
                          </dt>
                          <dd>{description}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {p && i === 6 && <Findings t={t} id={p.id} />}
                </div>
              ) : null,
            )}
            {p && <Publication lang={lang} t={t} project={id} />}
            {(id === "circuits" || id === "band-pass-filter") && (
              <aside>
                <h3>{t.related}</h3>
                <Related
                  ids={[id === "circuits" ? "band-pass-filter" : "circuits"]}
                  lang={lang}
                  t={t}
                />
              </aside>
            )}
            {id === "frequency-control" && (
              <div>
                <h2>{t.thesis.references}</h2>
                <div className="row">
                  {[
                    "https://www.neso.energy/data-portal/system-frequency-data",
                    "https://www.neso.energy/industry-information/balancing-services/frequency-response-services/dynamic-services-dcdmdr",
                    "https://www.neso.energy/document/266016/download#page=21",
                  ].map((href, i) => (
                    <a
                      key={href}
                      className="inline"
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t.thesis.sources[i]} ↗
                    </a>
                  ))}
                </div>
              </div>
            )}
            {thesis && (
              <aside>
                <div className="blocks">
                  {t.lab.grid} <span>→ Δf →</span> {t.lab.control}{" "}
                  <span>→</span> BESS <span>→</span> {t.lab.grid}
                </div>
                <p>{t.lab.info}</p>
                <a className="inline" href={"/" + lang + "/#lab"}>
                  {t.titles.lab}
                </a>
              </aside>
            )}
          </>
        )
      )}
      <a className="btn primary" href={"/" + lang + "/#" + section}>
        {t.home}
      </a>
    </article>
  );
}
