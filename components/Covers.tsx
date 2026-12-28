import type { Project, Copy } from "../lib/content";
export function Cover({
  p,
  t,
  curves,
}: {
  p: Project;
  t: Copy;
  curves: string[];
}) {
  if (p.cover)
    return (
      <img
        loading="lazy"
        className={"cover " + p.id}
        src={p.cover}
        alt={p.title}
      />
    );
  return (
    <div className={"cover " + p.id}>
      <svg viewBox="0 0 640 356" role="img" aria-label={p.title}>
        {p.id === "bess" ? (
          <>
            {Array.from({ length: 23 }, (_, i) => (
              <path
                key={i}
                d={"M" + i * 30 + " 0v356 M0 " + i * 30 + "h640"}
                stroke="#2152b4"
                opacity=".09"
              />
            ))}
            {curves.map((d, i) => (
              <g key={i} transform={"translate(54 " + (44 + i * 94) + ")"}>
                <text fontSize="15" fill="#2554af">
                  {["Δf / Hz", "P / MW", "SOC / %"][i]}
                </text>
                <path d="M0 68H535" stroke="#afc8f7" />
                <path
                  className="trace"
                  d={d}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="2.6"
                />
              </g>
            ))}
            <text x="584" textAnchor="end" y="332" fill="#34588c" fontSize="15">
              {t.lab.figure}
            </text>
          </>
        ) : p.id === "library" ? (
          <>
            <g
              transform="translate(68 60) skewY(-6)"
              stroke="#bbcde4"
              fill="none"
            >
              {[0, 1, 2].map((j) => (
                <g key={j} transform={"translate(0 " + j * 91 + ")"}>
                  {Array.from({ length: 27 }, (_, i) => {
                    const h = 42 + (((i + 3 * j) * 13) % 33);
                    return (
                      <g
                        key={i}
                        transform={"translate(" + 19 * i + " " + (84 - h) + ")"}
                      >
                        <rect
                          width="16"
                          height={h}
                          rx="1"
                          fill={i >= 10 && i <= 14 ? "#2563eb" : "#25374b"}
                        />
                        <path d={"M3 8h10M3 13h10M4 " + (h - 8) + "h8"} />
                      </g>
                    );
                  })}
                  <path d="M-8 85H520" />
                </g>
              ))}
            </g>
            <path d="M304 0V356" stroke="#609bff" strokeWidth="3" />
            <path
              d="M238 104h-19v138h19m134 0h19V104h-19"
              stroke="#fff"
              strokeWidth="3"
              fill="none"
            />
          </>
        ) : p.id === "stocksense" ? (
          <g
            transform="translate(310 75)"
            stroke="#36645c"
            strokeWidth="1.7"
            fill="#e5f1e8"
            strokeLinejoin="round"
          >
            {[-156, 0, 156].map((x, i) => (
              <g
                transform={"translate(" + x + " " + [33, -19, 54][i] + ")"}
                key={x}
              >
                <path d="M-74 37v122L0 196l74-37V37" />
                <path fill="#c4dfd1" d="M0 74v122l74-37V37Z" />
                <path d="M-74 37 0 0l74 37L0 74Z" />
                {Array.from({ length: 5 }, (_, j) => (
                  <path key={j} d={"M12 " + (110 + j * 7) + "l47 -23"} />
                ))}
                <circle cx="-35" cy="117" r="13" fill="#488773" />
                <path d="M-74 57 0 94l74-37" fill="none" />
              </g>
            ))}
          </g>
        ) : (
          <text
            x="320"
            y="180"
            fill="currentColor"
            textAnchor="middle"
            fontSize="24"
          >
            {p.title}
          </text>
        )}
      </svg>
    </div>
  );
}

import heights from "../content/bradley-height-mm.json";
export function SquatChart({ t }: { t: Copy }) {
  const x = (time: number) => 58 + time * 21;
  const y = (height: number) => 32 + (540 - height) * 0.79;
  const points = heights
    .map(
      (height, i) =>
        x((i * 25 + 1) * 0.008).toFixed(2) + "," + y(height).toFixed(2),
    )
    .join(" ");
  return (
    <figure className="squatChart">
      <figcaption>
        {t.height} <span>{t.simCaption}</span>
      </figcaption>
      <svg
        role="img"
        aria-label={t.height + " · " + t.simCaption}
        viewBox="0 0 640 220"
      >
        {[530, 450, 360].map((h) => (
          <g key={h}>
            <text x="7" y={y(h) + 5}>
              {h}
            </text>
            <path d={"M58 " + y(h) + "H610"} stroke="var(--line)" />
          </g>
        ))}
        <rect
          x={x(13)}
          y="24"
          width={42}
          height="166"
          fill="var(--blue)"
          opacity=".09"
        />
        <polyline
          points={points}
          fill="none"
          stroke="var(--blue)"
          strokeWidth="3"
        />
        {[2, 14, 26].map((n) => (
          <g key={n}>
            <circle cx={x(n)} cy={y(heights[n * 5])} r="5" fill="var(--blue)" />
            <text x={x(n)} y="210" textAnchor="middle">
              {n} s
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
