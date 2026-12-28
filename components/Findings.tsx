import results from "../content/lab-results.json";
import type { Copy, Project } from "../lib/content";
import { SquatChart } from "./Covers";

const { boost, stock } = results;

export function Highlights({ project }: { project: Project }) {
  if (!("highlights" in project) || !project.highlights?.length) return null;
  return (
    <dl className="highlights">
      {project.highlights.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function BoostResults({ t }: { t: Copy }) {
  const l = t.boostChart;
  const x = (watts: number) => 54 + ((watts - 0.75) / 1.65) * 545;
  const y = (percent: number) => 20 + (80 - percent) * 13;
  const series = ["stage", "load"] as const;
  return (
    <figure className="measurement">
      <figcaption>{l.title}</figcaption>
      <div className="series">
        {series.map((key) => (
          <span key={key} className={key}>
            {l[key]}
          </span>
        ))}
      </div>
      <svg aria-hidden="true" viewBox="0 0 640 270">
        {[65, 70, 75, 80].map((p) => (
          <g key={p}>
            <path stroke="var(--line)" d={"M54 " + y(p) + "H600"} />
            <text textAnchor="end" x="46" y={y(p) + 5}>
              {p}%
            </text>
          </g>
        ))}
        {series.map((key) => (
          <g key={key} className={key}>
            <polyline
              stroke="currentColor"
              strokeWidth="2.8"
              strokeDasharray={key === "stage" ? undefined : "7 4"}
              fill="none"
              points={boost.map((d) => x(d.input) + "," + y(d[key])).join(" ")}
            />
            {boost.map((d) => (
              <circle
                key={d.input}
                cx={x(d.input)}
                cy={y(d[key])}
                r="4.3"
                fill="currentColor"
              />
            ))}
          </g>
        ))}
        {[0.75, 1.1, 1.5, 1.9, 2.2, 2.4].map((w) => (
          <text key={w} x={x(w)} textAnchor="middle" y="240">
            {w}
          </text>
        ))}
        <text x="320" textAnchor="middle" y="266">
          {l.input} (W)
        </text>
      </svg>
      <small>{l.note}</small>
      <details>
        <summary>{l.table}</summary>
        <table>
          <thead>
            <tr>
              <th>{l.input}</th>
              <th>{l.stage}</th>
              <th>{l.load}</th>
            </tr>
          </thead>
          <tbody>
            {boost.map((d) => (
              <tr key={d.input}>
                <td>{d.input.toFixed(2)} W</td>
                <td>{d.stage.toFixed(1)}%</td>
                <td>{d.load.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

function StockResults({ t }: { t: Copy }) {
  const l = t.stockChart;
  return (
    <figure className="measurement">
      <figcaption>{l.title}</figcaption>
      <table>
        <thead>
          <tr>
            <th>{l.reduction}</th>
            <th>{l.mass}</th>
            <th>{l.savings}</th>
          </tr>
        </thead>
        <tbody>
          {stock.map((d) => (
            <tr key={d.rate}>
              <td>{d.rate}%</td>
              <td>{d.mass} kg</td>
              <td>£{d.gbp}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <small>{l.note}</small>
    </figure>
  );
}
export function Findings({ id, t }: { id: string; t: Copy }) {
  if (id === "bradley-iii") return <SquatChart t={t} />;
  if (id === "converters") return <BoostResults t={t} />;
  if (id === "stocksense") return <StockResults t={t} />;
  return null;
}
