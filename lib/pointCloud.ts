const frameInterval = 1000 / 120;

// Retain fractional time across refreshes. Restarting the clock on each
// frame would halve the rate on slightly early 120 Hz ticks. After a stall
// discard the backlog instead of trying to render missed frames.
export function nextFrameAt(now: number, due: number) {
  if (now + 0.5 < due) return null;
  return (now - due >= frameInterval ? now : due) + frameInterval;
}

// The projection is shared by WebGL and Canvas 2D. Two RGBA texels describe
// each cross-section: centre, two displacement vectors, and opacity.
type Ribbon = {
  rows: Float32Array;
  grains: Float32Array;
  samples: number;
  count: number;
  scale: number;
};
export type Renderer = {
  draw: (time: number, yaw: number, pitch: number) => void;
  dispose: () => void;
};

function createRibbon(count: number, samples: number, scale: number): Ribbon {
  const grains = new Float32Array(count * samples * 3);
  let seed = 4289;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  // Keep the scatter fixed in material coordinates as the ribbon turns.
  for (let j = 0; j < grains.length; j += 3) {
    const radius = Math.sqrt(-2 * Math.log(1 - random()));
    const a = random() * Math.PI * 2;
    const q = random() - 0.5;
    grains[j] = radius * Math.cos(a) * (0.85 + 0.5 * q);
    grains[j + 1] = radius * Math.sin(a);
    grains[j + 2] = q;
  }
  return { rows: new Float32Array(count * 8), grains, samples, count, scale };
}

function project(
  { rows, count, scale }: Ribbon,
  time: number,
  yaw: number,
  pitch: number,
) {
  const { sin, cos } = Math;
  const turn = yaw + 0.17 * sin(time * 0.54),
    c = cos(turn),
    s = sin(turn);
  const tilt = pitch + 0.14 * sin(time * 0.64 + 0.2),
    ct = cos(tilt),
    st = sin(tilt);
  const yPhase = 0.48 * cos(time);
  for (let k = 0; k < count; k++) {
    const a = (2 * Math.PI * k) / count + time * 0.21;
    const phase = 2 * a - time * 0.7;
    const r = 1 + 0.095 * sin(3 * a + 0.35 * time) + 0.05 * cos(phase);
    const x = 327 * cos(a) * r + 38 * sin(2 * a + time * 0.42);
    const y =
      -198 * sin(a) * r -
      53 * sin(2 * a + yPhase) +
      32 * cos(3 * a + time * 0.47);
    const z = 175 * sin(2 * a + 0.86 + time * 0.37);
    const twist = 2 * a + 0.55 + time * 0.38;
    const spread = scale * (12 + 72 * (0.5 + 0.5 * cos(twist)) ** 1.3);
    const haze = scale * (7 + 25 * (1 + sin(3 * a + time * 0.63)));
    const i = 8 * k;
    rows[i] = scale * (500 + x * c + z * s);
    rows[i + 1] = scale * (375 + y * ct + (z * c - x * s) * st);
    rows[i + 2] = spread * cos(a - 0.32);
    rows[i + 3] = -spread * sin(a - 0.32);
    rows[i + 4] = haze * 0.78;
    rows[i + 5] = haze * (0.54 + 0.42 * sin(phase));
    rows[i + 6] =
      (count === 1220 ? 150 : 155) * (0.86 + 0.3 * cos(a + time * 0.69));
  }
}

// Upload the scatter only once. Per frame we send about 38 KiB of strip
// parameters rather than copying a 5.2 MiB bitmap from the main thread.
function accelerated(gl: WebGL2RenderingContext, field: Ribbon) {
  const { width, height } = gl.canvas;
  const { grains, rows, count, samples, scale } = field;
  const program = gl.createProgram();
  if (!program) throw Error("WebGL program unavailable");
  function attach(type: number, source: string) {
    const shader = gl.createShader(type);
    if (!shader) throw Error("WebGL shader unavailable");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(
    gl.VERTEX_SHADER,
    `#version 300 es
    layout(location = 0) in vec3 grain;
    uniform highp sampler2D sections;
    uniform vec2 size;
    out float alpha;
    void main() {
      int row = gl_VertexID / ${samples};
      vec4 a = texelFetch(sections, ivec2(0,row), 0);
      vec3 b = texelFetch(sections, ivec2(1,row), 0).xyz;
      vec2 pos = a.xy + grain.x*a.zw + grain.y*b.xy + grain.z*vec2(4.,3.);
      vec2 clip = (pos + 0.5) / size * 2. - 1.;
      gl_Position = vec4(clip.x, -clip.y, 0., 1.);
      gl_PointSize = 2.;
      alpha = b.z * (0.94 + 0.6*grain.z) / 255.;
    }`,
  );
  attach(
    gl.FRAGMENT_SHADER,
    `#version 300 es
    precision highp float;
    in float alpha;
    out vec4 ink;
    void main() {
      vec2 weight = 1. - abs(2. * gl_PointCoord - 1.);
      ink = vec4(0., 0., 0., alpha * weight.x * weight.y);
    }`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    throw Error("Point shader unavailable");
  }
  gl.useProgram(program);
  gl.uniform2f(gl.getUniformLocation(program, "size"), width, height);
  const buffer = gl.createBuffer(),
    texture = gl.createTexture();
  if (!buffer || !texture) throw Error("WebGL allocation failed");
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, grains, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 2, count);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  const side = Math.round(8 * scale);
  return {
    paint() {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        2,
        count,
        gl.RGBA,
        gl.FLOAT,
        rows,
      );
      gl.drawArrays(gl.POINTS, 0, count * samples);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(
        Math.round(rows[0] - side / 2),
        Math.round(height - rows[1] - side / 2),
        side,
        side,
      );
      gl.clearColor(0.03, 0.03, 0.03, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.SCISSOR_TEST);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    },
  };
}

function software(canvas: HTMLCanvasElement, field: Ribbon) {
  const ctx = canvas.getContext("2d")!;
  const { width, height } = canvas;
  const { grains, rows, count, samples, scale } = field;
  const pixels = ctx.createImageData(width, height);
  const data = pixels.data;
  ctx.fillStyle = "#080808";
  return {
    paint() {
      data.fill(0);
      let j = 0;
      for (let k = 0; k < count; k++) {
        const n = k * 8;
        const px = rows[n],
          py = rows[n + 1],
          across = rows[n + 2],
          down = rows[n + 3],
          haze = rows[n + 4],
          verticalHaze = rows[n + 5],
          strength = rows[n + 6];
        for (let m = 0; m < samples; m++) {
          const g = grains[j++],
            h = grains[j++],
            q = grains[j++];
          const bx = px + g * across + h * haze + q * 4;
          const by = py + g * down + h * verticalHaze + q * 3;
          if (bx < 1 || bx >= width - 1 || by < 1 || by >= height - 1) continue;
          const ix = bx | 0,
            iy = by | 0,
            dx = bx - ix,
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
      ctx.fillRect(
        rows[0] - 4 * scale,
        rows[1] - 4 * scale,
        8 * scale,
        8 * scale,
      );
    },
    dispose() {},
  };
}
export function createRenderer(
  canvas: HTMLCanvasElement,
  forceSoftware: boolean,
  compact: boolean,
): Renderer {
  const gl = forceSoftware
    ? null
    : canvas.getContext("webgl2", {
        antialias: false,
        depth: false,
        stencil: false,
        failIfMajorPerformanceCaveat: true,
        powerPreference: "low-power",
      });
  const low = compact || navigator.hardwareConcurrency <= 4 || !gl;
  canvas.width = compact ? 710 : low ? 960 : 1360;
  canvas.height = Math.round(canvas.width * 0.74);
  const field = createRibbon(
    low ? 640 : 1220,
    low ? 65 : 114,
    canvas.width / 1000,
  );
  if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
  const renderer = gl ? accelerated(gl, field) : software(canvas, field);
  return {
    draw(time, yaw, pitch) {
      project(field, time, yaw, pitch);
      renderer.paint();
    },
    dispose: renderer.dispose,
  };
}
