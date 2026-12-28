import { useState, useEffect, useMemo } from "react";
import { Play, Pause, RotateCcw, ChartSpline } from "lucide-react";
import {
  simulate,
  defaults,
  dt,
  type Settings,
  type Series,
} from "../lib/model";
import type { Copy } from "../lib/content";
const controls = [
  ["H", 1, 10, 0.5, "s"],
  ["load", -160, 160, 5, "MW"],
  ["power", 0, 150, 5, "MW"],
  ["capacity", 0.1, 10, 0.1, "MWh"],
  ["soc", 0, 100, 1, "%"],
  ["gain", 0, 500, 5, "MW/Hz"],
] as const;
const units = ["Hz", "MW", "%", "Hz/s", "Hz"];
function Plot({
  data,
  saved,
  i,
  end,
  title,
}: {
  data: Series;
  saved?: Series;
  i: number;
  end: number;
  title: string;
}) {
  const { a, b, dec } = useMemo(() => {
    const values = [...data, ...(saved || [])].map(
      (sample) => sample.values[i],
    );
    const max = Math.max(...values),
      min = Math.min(...values),
      pad = Math.max((max - min) * 0.1, 0.002);
    return {
      a: min - pad,
      b: max + pad,
      dec: max - min < 0.1 ? 3 : max - min < 2 ? 2 : 1,
    };
  }, [data, saved, i]);
  const y = (v: number) => 102 - ((v - a) / (b - a)) * 84;
  function line(rows: Series, idx: number) {
    let d = "";
    for (let k = 0; k <= idx; k += 5)
      d +=
        (k ? "L" : "M") +
        (60 + (480 * k) / 3000).toFixed(1) +
        " " +
        y(rows[k].values[i]).toFixed(2);
    return d;
  }
  return (
    <svg
      className="plot"
      viewBox="-18 0 578 132"
      role="img"
      aria-label={title + " (" + units[i] + ")"}
    >
      {[a, (a + b) / 2, b].map((v) => (
        <g key={v}>
          <path d={"M60 " + y(v) + "H540"} stroke="var(--line)" />
          <text x="54" y={y(v) + 4} textAnchor="end">
            {v.toFixed(dec)}
          </text>
        </g>
      ))}
      {[0, 5, 10, 15, 20, 25, 30].map((x) => (
        <text key={x} x={60 + x * 16} y={125} textAnchor="middle">
          {x}
          {x === 30 ? "s" : ""}
        </text>
      ))}
      <path d="M92 16v86" stroke="var(--muted)" strokeDasharray="2 4" />
      {saved && (
        <path
          d={line(saved, 3000)}
          stroke="var(--muted)"
          strokeDasharray="5 4"
          strokeWidth="2"
          fill="none"
        />
      )}
      <path
        d={line(data, end)}
        stroke="var(--blue)"
        strokeWidth="2.4"
        fill="none"
      />
      <circle
        cx={60 + (480 * end) / 3000}
        cy={y(data[end].values[i])}
        r="3.4"
        fill="var(--blue)"
      />
    </svg>
  );
}
export default function Lab({ t }: { t: Copy }) {
  const l = t.lab;
  const [params, set] = useState(defaults),
    [saved, save] = useState<Settings>(),
    [end, seek] = useState(3000),
    [running, run] = useState(false);
  const rows = useMemo(() => simulate(params), [params]),
    other = useMemo(() => (saved ? simulate(saved) : undefined), [saved]);
  useEffect(() => {
    if (!running) return;
    const start = performance.now() - end * dt * 1000;
    const timer = setInterval(() => {
      const n = Math.min(3000, Math.floor((performance.now() - start) / 10));
      seek(n);
      if (n === 3000) run(false);
    }, 50);
    return () => clearInterval(timer);
  }, [running]);
  function change(p: Settings) {
    set(p);
    if (!running) seek(3000);
  }
  const description = (p: Settings) =>
    [
      "BESS " + (p.on ? "ON" : "OFF"),
      ...controls.map(([key, , , , unit]) => p[key] + " " + unit),
    ].join(" · ");
  return (
    <div className="labPanel">
      <div className="controls">
        <label className="toggle">
          <b>{l.enabled}</b>
          <input
            type="checkbox"
            checked={params.on}
            onChange={(e) => change({ ...params, on: e.target.checked })}
          />
        </label>
        {controls.map(([key, min, max, step, unit], idx) => (
          <label key={key}>
            {l.labels[idx]}
            <output>
              {params[key]} {unit}
            </output>
            <input
              aria-label={l.labels[idx]}
              type="range"
              style={
                {
                  "--value": ((params[key] - min) * 100) / (max - min) + "%",
                } as React.CSSProperties
              }
              {...{ min, max, step }}
              value={params[key]}
              onChange={(e) => change({ ...params, [key]: +e.target.value })}
            />
          </label>
        ))}
        <div className="actions">
          <button
            className="btn primary"
            onClick={() => {
              if (end === 3000) seek(0);
              run(!running);
            }}
          >
            {running ? <Pause /> : <Play />}
            {running ? t.pause : end === 3000 || end === 0 ? l.start : l.resume}
          </button>
          <button
            className="btn"
            onClick={() => {
              run(false);
              set(defaults);
              save(undefined);
              seek(3000);
            }}
          >
            <RotateCcw />
            {t.reset}
          </button>
        </div>
        <button
          className="textButton"
          onClick={() => save(saved ? undefined : params)}
        >
          <ChartSpline size={18} />
          {saved ? l.clear : l.compare}
        </button>
      </div>
      <div className="graphs">
        <div className="readouts">
          {l.metrics.map((m, i) => (
            <div key={m}>
              <small>{m}</small>
              <strong>
                {rows[end].values[i].toFixed(i === 1 || i === 2 ? 2 : 3)}
              </strong>
              <small>{units[i]}</small>
            </div>
          ))}
        </div>
        <div className="legend">
          <span>
            {l.now} · {(end * dt).toFixed(2)} s
          </span>
          {saved && (
            <span>
              {l.saved} · {description(saved)}
            </span>
          )}
        </div>
        {l.metrics.slice(0, 3).map((m, i) => (
          <div key={m}>
            <b>
              {m} / {units[i]}
            </b>
            <Plot data={rows} saved={other} end={end} i={i} title={m} />
          </div>
        ))}
      </div>
      <details>
        <summary>{l.model}</summary>
        <p>{l.explain}</p>
        <pre>
          2H · 1000 / 50 · dΔf/dt = G + P − L − 20Δf{"\n"}4 · dG/dt = −300Δf − G
          {"\n"}P = clip(−K · Δf, Pmin, Pmax){"\n"}dE/dt = −P / 3600
        </pre>
        <p>{l.limits}</p>
      </details>
    </div>
  );
}
