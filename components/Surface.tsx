import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Copy } from "../lib/content";

// Sample a moving, twisted ribbon. Scatter stays fixed in material coordinates
// so individual grains travel with the ribbon rather than flickering each frame.
function field(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const compact = matchMedia("(max-width:760px)").matches;
  const low = compact || navigator.hardwareConcurrency <= 4;
  const width = compact ? 710 : low ? 960 : 1360;
  const height = Math.round(width * 0.74);
  const scale = width / 1000;
  canvas.width = width;
  canvas.height = height;
  const count = low ? 640 : 1220,
    samples = low ? 65 : 114;
  const pixels = ctx.createImageData(width, height);
  const data = pixels.data;
  const scatter = new Float32Array(count * samples * 3);
  let seed = 4289;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const tau = Math.PI * 2;
  const { cos, sin } = Math;
  for (let j = 0; j < scatter.length; j += 3) {
    const radius = Math.sqrt(-2 * Math.log(1 - random()));
    const a = random() * tau;
    scatter[j] = radius * cos(a);
    scatter[j + 1] = radius * sin(a);
    scatter[j + 2] = random() - 0.5;
  }
  function paint(time: number, yaw: number, pitch: number) {
    data.fill(0);
    const turn = yaw + 0.17 * sin(time * 0.54);
    const c = cos(turn),
      s = sin(turn);
    const tilt = pitch + 0.14 * sin(time * 0.64 + 0.2);
    const ct = cos(tilt),
      st = sin(tilt);
    let j = 0,
      markerX = 0,
      markerY = 0;
    for (let k = 0; k < count; k++) {
      const u = (tau * k) / count;
      const a = u + time * 0.21;
      const phase = 2 * a - time * 0.7;
      const r = 1 + 0.095 * sin(3 * a + 0.35 * time) + 0.05 * cos(phase);
      const x = 327 * cos(a) * r + 38 * sin(2 * a + time * 0.42);
      const y =
        -198 * sin(a) * r -
        53 * sin(2 * a + 0.48 * cos(time)) +
        32 * cos(3 * a + time * 0.47);
      const z = 175 * sin(2 * a + 0.86 + time * 0.37);
      const rx = x * c + z * s,
        ry = y * ct + (z * c - x * s) * st;
      const px = scale * (500 + rx),
        py = scale * (375 + ry);
      // Project the changing cross-section into the plane of the canvas.
      const twist = 2 * a + 0.55 + time * 0.38;
      const spread = 12 + 72 * (0.5 + 0.5 * cos(twist)) ** 1.3;
      const across = spread * cos(a - 0.32) * scale,
        down = -spread * sin(a - 0.32) * scale;
      const haze = (7 + 25 * (1 + sin(3 * a + time * 0.63))) * scale;
      const depth = cos(a + time * 0.69);
      const strength = (low ? 155 : 150) * (0.86 + 0.3 * depth);
      const verticalHaze = haze * (0.54 + 0.42 * sin(phase));
      if (k === 0) {
        markerX = px;
        markerY = py;
      }
      for (let m = 0; m < samples; m++) {
        const g = scatter[j++],
          h = scatter[j++],
          q = scatter[j++];
        const edge = 0.85 + 0.5 * q;
        const bx = px + g * across * edge + h * haze * 0.78 + q * 4;
        const by = py + g * down * edge + h * verticalHaze + q * 3;
        if (bx < 1 || bx >= width - 1 || by < 1 || by >= height - 1) continue;
        const ix = bx | 0,
          iy = by | 0;
        const dx = bx - ix,
          dy = by - iy;
        const v = strength * (0.94 + 0.6 * q);
        const i = (ix + iy * width) * 4 + 3;
        data[i] += v * (1 - dx) * (1 - dy);
        data[i + 4] += v * dx * (1 - dy);
        data[i + width * 4] += v * (1 - dx) * dy;
        data[i + width * 4 + 4] += v * dx * dy;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    ctx.fillStyle = "#080808";
    ctx.fillRect(
      markerX - 4 * scale,
      markerY - 4 * scale,
      8 * scale,
      8 * scale,
    );
  }
  return { paint, delay: low ? 60 : 36 };
}

type Props = { t: Copy; paused: boolean; toggle: () => void };
export default function Surface({ t, paused, toggle }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    yaw: 0,
    pitch: 0,
    time: 0,
    x: 0,
    y: 0,
    drag: false,
    dx: 0,
    dy: 0,
  });
  const redraw = useRef(() => {});
  useEffect(() => {
    const el = canvas.current!;
    const { paint, delay } = field(el);
    const r = state.current;
    let frame = 0,
      last = 0,
      visible = false,
      dx = 0,
      dy = 0;
    const draw = () => paint(r.time, r.yaw + dx, r.pitch + dy);
    redraw.current = draw;
    const loop = (now: number) => {
      if (!visible || paused || document.hidden) return;
      if (now - last >= delay) {
        r.time += Math.min(80, now - last) * 0.00067;
        dx += 0.09 * (r.dx - dx);
        dy += 0.09 * (r.dy - dy);
        last = now;
        draw();
      }
      frame = requestAnimationFrame(loop);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      loop(performance.now());
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    draw();
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [paused]);
  function move(x: number, y: number) {
    const r = state.current;
    r.yaw += x;
    r.pitch = Math.min(0.69, Math.max(-0.69, r.pitch + y));
    redraw.current();
  }
  return (
    <figure className="surface">
      <canvas
        ref={canvas}
        role="img"
        aria-label={t.surface}
        title={t.surface}
        tabIndex={0}
        onPointerDown={(e) => {
          Object.assign(state.current, {
            drag: true,
            x: e.clientX,
            y: e.clientY,
          });
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const r = state.current;
          if (r.drag) {
            move((e.clientX - r.x) / 250, (e.clientY - r.y) / 330);
            r.x = e.clientX;
            r.y = e.clientY;
          } else if (!paused && e.pointerType === "mouse") {
            const box = e.currentTarget.getBoundingClientRect();
            r.dx = ((e.clientX - box.left) / box.width - 0.5) * 0.53;
            r.dy = ((e.clientY - box.top) / box.height - 0.5) * 0.54;
          }
        }}
        onPointerLeave={() => {
          state.current.dx = 0;
          state.current.dy = 0;
        }}
        onLostPointerCapture={() => {
          state.current.drag = false;
        }}
        onKeyDown={(e) => {
          if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            move(
              e.key === "ArrowLeft" ? -0.1 : e.key === "ArrowRight" ? 0.1 : 0,
              e.key === "ArrowUp" ? -0.07 : e.key === "ArrowDown" ? 0.07 : 0,
            );
          }
        }}
      />
      <figcaption>
        <button
          className="icon"
          aria-label={paused ? t.play : t.pause}
          title={paused ? t.play : t.pause}
          onClick={toggle}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <button
          className="icon"
          title={t.reset}
          aria-label={t.reset}
          onClick={() => {
            Object.assign(state.current, {
              yaw: 0,
              pitch: 0,
              dx: 0,
              dy: 0,
              time: 0,
            });
            redraw.current();
          }}
        >
          <RotateCcw />
        </button>
      </figcaption>
    </figure>
  );
}
