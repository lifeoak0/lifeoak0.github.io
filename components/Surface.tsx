import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Copy } from "../lib/content";

import { createRenderer, nextFrameAt, type Renderer } from "../lib/pointCloud";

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
    offsetX: 0,
    offsetY: 0,
  });
  const [software, setSoftware] = useState(false);
  const running = useRef(!paused);
  const redraw = useRef(() => {});
  useEffect(() => {
    running.current = !paused;
    if (!paused) redraw.current();
  }, [paused]);
  useEffect(() => {
    const el = canvas.current!;
    const r = state.current;
    const compact = matchMedia("(max-width:760px)");
    let renderer: Renderer | undefined;
    let frame: number | null = null;
    let visible = false,
      dirty = true;
    let last = 0,
      due = 0;
    function schedule() {
      if (
        visible &&
        !document.hidden &&
        frame === null &&
        (dirty || running.current)
      )
        frame = requestAnimationFrame(loop);
    }
    function loop(now: number) {
      frame = null;
      if (!visible || document.hidden || !renderer) return;
      if (!running.current && !dirty) {
        last = due = 0;
        return;
      }
      const next = nextFrameAt(now, dirty ? now : due);
      if (next !== null) {
        if (running.current) {
          const dt = last ? Math.min(50, Math.max(0, now - last)) : 0;
          const follow = 1 - Math.exp(-dt / 440);
          r.time += dt * 0.00067;
          r.offsetX += (r.dx - r.offsetX) * follow;
          r.offsetY += (r.dy - r.offsetY) * follow;
          last = now;
          due = next;
        } else {
          last = due = 0;
        }
        renderer.draw(r.time, r.yaw + r.offsetX, r.pitch + r.offsetY);
        dirty = false;
      }
      schedule();
    }
    function resetClock() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      last = due = 0;
      schedule();
    }
    function fallback() {
      setSoftware(true);
    }
    function setup() {
      renderer?.dispose();
      renderer = undefined;
      try {
        renderer = createRenderer(el, software, compact.matches);
      } catch (error) {
        // A canvas that has acquired WebGL cannot be reused for Canvas 2D.
        if (software) throw error;
        fallback();
        return;
      }
      dirty = true;
      resetClock();
    }
    redraw.current = () => {
      dirty = true;
      schedule();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      resetClock();
    });
    el.addEventListener("webglcontextlost", fallback);
    compact.addEventListener("change", setup);
    document.addEventListener("visibilitychange", resetClock);
    observer.observe(el);
    setup();
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      observer.disconnect();
      el.removeEventListener("webglcontextlost", fallback);
      compact.removeEventListener("change", setup);
      document.removeEventListener("visibilitychange", resetClock);
      renderer?.dispose();
    };
  }, [software]);
  function move(x: number, y: number) {
    const r = state.current;
    r.yaw += x;
    r.pitch = Math.min(0.69, Math.max(-0.69, r.pitch + y));
    if (!running.current) redraw.current();
  }
  return (
    <figure className="surface">
      <canvas
        key={software ? "cpu" : "gpu"}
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
              offsetX: 0,
              offsetY: 0,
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
