import { useEffect, useState, useRef, type ReactNode } from "react";
import Head from "next/head";
import {
  Sun,
  Moon,
  Monitor,
  Download,
  Menu,
  X,
  ArrowUp,
  Copy as CopyIcon,
  Globe2,
  Mail,
  Phone,
  Check,
  Github,
  Linkedin,
  GraduationCap,
} from "lucide-react";
import {
  config,
  socials,
  type Copy,
  type Lang,
  dictionaries,
} from "../lib/content";

export function Mark() {
  return (
    <svg width="38" height="32" viewBox="4 8 39 32" aria-hidden="true">
      <path
        fill="currentColor"
        d="M5 10h8l5 9-4 7zm18 0h8L16 38H8zm11 0h8L30 31h12l-4 7H18z"
      />
    </svg>
  );
}
export function CopyButton({
  value,
  t,
  label,
}: {
  value: string;
  t: Copy;
  label?: string;
}) {
  const [msg, set] = useState("");
  return (
    <button
      className="textButton"
      aria-label={[t.copy, label].filter(Boolean).join(" ")}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          set(t.copied);
        } catch {
          set(t.failed);
          window.prompt(t.failed, value);
        }
        setTimeout(() => set(""), 2200);
      }}
    >
      {msg === t.copied ? <Check size={16} /> : <CopyIcon size={16} />}
      <span aria-live="polite">{msg}</span>
    </button>
  );
}
export function Social({ t, small = false }: { t: Copy; small?: boolean }) {
  if (!config.email && (small || !config.phone) && !socials.length) return null;
  return (
    <div className="social">
      {config.email && (
        <div className="contactLine">
          <a
            href={"mailto:" + config.email}
            aria-label={small ? t.mailLabel : undefined}
          >
            <Mail size={19} />
            {small ? t.mailLabel : config.email}
          </a>
          {!small && (
            <CopyButton t={t} value={config.email} label={t.mailLabel} />
          )}
        </div>
      )}
      {!small && config.phone && (
        <div className="contactLine">
          <a href={"tel:" + config.phone.replace(/\s/g, "")}>
            <Phone size={19} />
            {config.phone}
          </a>
          <CopyButton
            value={config.phone.replace(/\s/g, "")}
            label={t.phoneLabel}
            t={t}
          />
        </div>
      )}
      {socials.map(([name, url]) => (
        <a
          aria-label={name}
          key={name}
          href={url}
          target="_blank"
          rel="noreferrer"
        >
          {name === "GitHub" ? (
            <Github size={19} />
          ) : name === "LinkedIn" ? (
            <Linkedin size={19} />
          ) : (
            <GraduationCap size={19} />
          )}
          {!small && name}
        </a>
      ))}
    </div>
  );
}
export function CV({
  lang,
  t,
  short = false,
}: {
  lang: Lang;
  t: Copy;
  short?: boolean;
}) {
  const href = config.resume[lang];
  return href ? (
    <a
      className={"btn " + (short ? "primary concise" : "")}
      href={href}
      download
    >
      <Download />
      {short ? t.brief : t.cv}
    </a>
  ) : null;
}
export function Layout({
  children,
  lang,
  t,
  url,
  alt,
  title,
  description,
  home,
}: {
  children: ReactNode;
  lang: Lang;
  t: Copy;
  url: string;
  alt: string;
  title: string;
  description: string;
  home: boolean;
}) {
  const [active, select] = useState(""),
    [menu, open] = useState(false),
    [theme, choose] = useState(""),
    [themes, show] = useState(false),
    [scrolled, scroll] = useState(false);
  const bar = useRef<HTMLDivElement>(null),
    header = useRef<HTMLElement>(null);
  const other = lang === "zh" ? "en" : "zh";
  const root = "/" + lang + "/",
    base = home ? "" : root;
  useEffect(() => {
    try {
      choose(localStorage.getItem("theme") || "light");
      localStorage.setItem("lang", lang);
    } catch {}
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>("[data-nav]"),
    );
    function update() {
      const max = document.documentElement.scrollHeight - innerHeight;
      if (bar.current)
        bar.current.style.transform =
          "scaleX(" + (max > 0 ? scrollY / max : 0) + ")";
      scroll(scrollY > 24);
      let target =
        sections
          .filter((s) => s.getBoundingClientRect().top < innerHeight * 0.35)
          .at(-1)?.dataset.nav || "";
      if (max > 0 && scrollY >= max - 5 && home) target = "contact";
      select(target);
    }
    function outside(e: Event) {
      if (!header.current?.contains(e.target as Node)) {
        open(false);
        show(false);
      }
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        open(false);
        show(false);
      }
    }
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    const io = new IntersectionObserver((es) =>
      es.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("seen");
          io.unobserve(e.target);
        }
      }),
    );
    document.querySelectorAll(".reveal").forEach((e) => io.observe(e));
    return () => {
      io.disconnect();
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [lang, home]);
  useEffect(() => {
    if (!theme) return;
    const system = matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      document.documentElement.dataset.theme =
        theme === "system" ? (system.matches ? "dark" : "light") : theme;
    }
    sync();
    system.addEventListener("change", sync);
    return () => system.removeEventListener("change", sync);
  }, [theme]);
  const person = {
    "@type": "Person",
    name: t.name,
    alternateName: dictionaries[other].name,
    url: config.url + root,
    knowsAbout: t.interests,
    sameAs: socials.map((x) => x[1]),
    ...(config.portrait ? { image: config.url + config.portrait } : {}),
  };
  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="icon" href="/mark.svg" />
        <link rel="canonical" href={config.url + url} />
        <link
          rel="alternate"
          hrefLang={lang === "zh" ? "zh-CN" : "en"}
          href={config.url + url}
        />
        {alt && (
          <link
            rel="alternate"
            hrefLang={other === "zh" ? "zh-CN" : "en"}
            href={config.url + alt}
          />
        )}
        <meta property="og:type" content={home ? "profile" : "article"} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={config.url + url} />
        <meta property="og:image" content={config.url + "/share.png"} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={config.url + "/share.png"} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": home ? "ProfilePage" : "WebPage",
              url: config.url + url,
              name: title,
              ...(home ? { mainEntity: person } : { author: person }),
            }).replace(/</g, "\\u003c"),
          }}
        />
      </Head>
      <a href="#main" className="skip">
        {t.skip}
      </a>
      <header className={scrolled ? "sticky" : ""} ref={header}>
        <div className="wrap navbar">
          <a
            className="brand"
            href={home ? "#top" : root}
            onClick={() => open(false)}
          >
            <Mark /> {dictionaries.en.name}
          </a>
          <nav className={menu ? "expanded" : ""} aria-label={t.menu}>
            {Object.entries(t.nav).map(([id, label]) => (
              <a
                key={id}
                aria-current={active === id ? "location" : undefined}
                href={base + "#" + id}
                onClick={() => open(false)}
              >
                {label}
              </a>
            ))}
            <CV lang={lang} t={t} short />
          </nav>
          <div className="tools">
            <a
              className="language"
              lang={other}
              href={alt || "/" + other + "/"}
              onClick={(e) => {
                try {
                  localStorage.setItem("lang", other);
                } catch {}
                if (home) e.currentTarget.hash = location.hash;
              }}
            >
              <Globe2 size={17} />
              {other === "en" ? "EN" : "中文"}
            </a>
            <div className="picker">
              <button
                className="icon"
                aria-label={t.theme}
                aria-expanded={themes}
                onClick={() => {
                  show(!themes);
                  open(false);
                }}
              >
                {!theme || theme === "light" ? (
                  <Moon />
                ) : theme === "dark" ? (
                  <Sun />
                ) : (
                  <Monitor />
                )}
              </button>
              {themes && (
                <div className="options">
                  {(["light", "dark", "system"] as const).map((key, i) => {
                    const Icon = [Sun, Moon, Monitor][i];
                    return (
                      <button
                        key={key}
                        aria-pressed={theme === key}
                        onClick={() => {
                          choose(key);
                          show(false);
                          try {
                            localStorage.setItem("theme", key);
                          } catch {}
                        }}
                      >
                        <Icon size={16} />
                        {t[key]}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <CV lang={lang} t={t} short />
            <button
              className="icon menu"
              aria-label={t.menu}
              aria-expanded={menu}
              onClick={() => {
                open(!menu);
                show(false);
              }}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        <div className="progress" ref={bar} />
      </header>
      <main id="main" className="wrap">
        {children}
      </main>
      <footer className="wrap">
        <span>
          © {new Date().getFullYear()} {dictionaries.en.name}
        </span>
        <a href="#top">
          {t.back}
          <ArrowUp size={15} />
        </a>
      </footer>
    </>
  );
}
