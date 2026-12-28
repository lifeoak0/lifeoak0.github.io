import { Pause, Play, RotateCcw, Activity } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Copy } from "../lib/content";
export default function Surface({ t }: { t: Copy }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const rotation = useRef({
    angle: 0,
    tilt: 0,
    drag: false,
    x: 0,
    y: 0,
    time: 0,
  });
  const [paused, setPaused] = useState(false);
  const redraw = useRef(() => {});
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext("2d")!;
    const r = rotation.current;
    const low = innerWidth < 760 || navigator.hardwareConcurrency <= 4;
    let frame = 0,
      last = 0,
      visible = false;
    const draw = () => {
      const dark = document.documentElement.dataset.theme === "dark";
      const color = dark ? "96,165,250" : "37,99,235";
      const ink = dark ? "164,177,197" : "102,119,145";
      const blue = (a: number) => "rgba(" + color + "," + a + ")";
      const gray = (a: number) => "rgba(" + ink + "," + a + ")";
      const scale = (Math.min(2, devicePixelRatio || 1) * el.clientWidth) / 640;
      if (!scale) return;
      if (el.width !== Math.round(640 * scale)) {
        el.width = Math.round(640 * scale);
        el.height = Math.round(510 * scale);
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, 640, 510);
      const angle = 0.56 + r.angle,
        tilt = 0.44 + r.tilt,
        c = Math.cos(angle),
        s = Math.sin(angle),
        time = r.time;
      type Point = [number, number];
      function project(x: number, y: number, z: number): Point {
        return [
          320 + 215 * (c * x - s * y),
          252 + 215 * tilt * (s * x + c * y) - z * 143,
        ];
      }
      function height(x: number, y: number) {
        const wave = 0.095 * Math.sin(time);
        return (
          1.22 *
            Math.exp(-((x - 0.26 + wave) ** 2 * 4 + (y + 0.41) ** 2 * 3.8)) +
          0.88 * Math.exp(-((x + 0.53) ** 2 * 5 + (y - 0.31 - wave) ** 2 * 5)) -
          0.64 * Math.exp(-((x - 0.28) ** 2 * 4.8 + (y - 0.48) ** 2 * 5)) -
          0.3 * Math.exp(-((x + 0.74) ** 2 * 4 + (y + 0.56) ** 2 * 6)) +
          0.14 * Math.sin(4 * x + 3 * y + time) -
          0.04
        );
      }
      function path(points: Point[], stroke: string, w: number, fill?: string) {
        ctx.beginPath();
        points.forEach(([x, y], i) =>
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y),
        );
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.lineWidth = w;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
      function dot([x, y]: Point, r: number, a = 1) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 7);
        ctx.fillStyle = blue(a);
        ctx.fill();
      }
      function label(p: Point, txt: string) {
        ctx.font = "italic 17px Georgia";
        ctx.fillStyle = gray(0.96);
        ctx.fillText(txt, p[0] + 6, p[1] - 6);
      }
      const axis = -0.75;
      for (let k = -10; k <= 10; k++) {
        const i = k / 10;
        path([project(i, -1, axis), project(i, 1, axis)], gray(0.2), 0.58);
        path([project(-1, i, axis), project(1, i, axis)], gray(0.2), 0.58);
      }
      ctx.setLineDash([4, 5]);
      const origin = project(-1, 1, axis);
      for (const [x, y, z, name] of [
        [1.21, 1, axis, "x"],
        [-1, -1.19, axis, "y"],
        [-1, 1, 1.28, "z"],
      ] as const) {
        const end = project(x, y, z);
        path([origin, end], gray(0.75), 1);
        label(end, name);
      }
      ctx.setLineDash([]);
      const N = low ? 54 : 84;
      const row = (j: number) =>
        Array.from({ length: N + 1 }, (_, i) => {
          const x = (i * 2) / N - 1,
            y = (j * 2) / N - 1;
          return project(x, y, height(x, y));
        });
      let prev = row(0);
      for (let j = 1; j <= N; j++) {
        const line = row(j);
        path(
          [...prev, ...line.slice().reverse(), prev[0]],
          blue(0.16),
          0.5,
          dark ? "rgba(12,21,38,.74)" : "rgba(240,246,255,.74)",
        );
        path(line, blue(0.74), 0.88);
        ctx.beginPath();
        for (let i = 0; i <= N; i++) {
          ctx.moveTo(...prev[i]);
          ctx.lineTo(...line[i]);
        }
        ctx.lineWidth = 0.74;
        ctx.strokeStyle = blue(0.63);
        ctx.stroke();
        prev = line;
      }
      for (const [x, y] of [
        [0.26 - 0.095 * Math.sin(time), -0.41],
        [-0.53, 0.31 + 0.095 * Math.sin(time)],
        [0.68, 0.52],
      ]) {
        const p = project(x, y, height(x, y));
        ctx.setLineDash([3, 5]);
        path([p, project(x, y, axis)], blue(0.6), 0.9);
        ctx.setLineDash([]);
        dot(p, 11, 0.14);
        dot(p, 4.4);
        dot(project(x, y, axis), 2.5, 0.75);
      }
    };
    redraw.current = draw;
    const animate = (ms: number) => {
      if (!visible || paused) return;
      if (ms - last >= (low ? 65 : 40)) {
        r.time += Math.min(80, ms - last) * 0.00043;
        last = ms;
        draw();
      }
      frame = requestAnimationFrame(animate);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible) animate(performance.now());
    });
    io.observe(el);
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    const mo = new MutationObserver(draw);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    draw();
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
    };
  }, [paused]);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);
  function rotate(dx: number, dy: number) {
    const r = rotation.current;
    r.angle = Math.max(-0.41, Math.min(0.64, r.angle + dx));
    r.tilt = Math.max(-0.2, Math.min(0.04, r.tilt + dy));
    redraw.current();
  }
  return (
    <figure className="surface">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label={t.surface}
        title={t.surface}
        role="img"
        onPointerDown={(e) => {
          Object.assign(rotation.current, {
            drag: true,
            x: e.clientX,
            y: e.clientY,
          });
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const r = rotation.current;
          if (r.drag) {
            rotate((e.clientX - r.x) / 260, (e.clientY - r.y) / 550);
            r.x = e.clientX;
            r.y = e.clientY;
          }
        }}
        onLostPointerCapture={() => (rotation.current.drag = false)}
        onKeyDown={(e) => {
          if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            rotate(
              e.key === "ArrowLeft" ? -0.09 : e.key === "ArrowRight" ? 0.09 : 0,
              e.key === "ArrowUp" ? -0.04 : e.key === "ArrowDown" ? 0.04 : 0,
            );
          }
        }}
      />
      <figcaption>
        <span>
          <Activity size={17} /> z = f(x, y, t)
        </span>
        <div>
          <button
            className="icon"
            aria-label={paused ? t.play : t.pause}
            title={paused ? t.play : t.pause}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          <button
            className="icon"
            title={t.reset}
            aria-label={t.reset}
            onClick={() => {
              Object.assign(rotation.current, { angle: 0, tilt: 0, time: 0 });
              redraw.current();
            }}
          >
            <RotateCcw />
          </button>
        </div>
      </figcaption>
    </figure>
  );
}
