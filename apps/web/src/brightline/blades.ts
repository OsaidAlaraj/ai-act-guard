// The background of the dark panels: black silk that moves slowly, with one orange fold on the right and a fainter one on the left. Drawn on a canvas by the graphics chip.
export interface Look {
  /** Boxes behind which the cloth stays dark, so words can be read. */ calm: () => number[][];
  /** The cloth fades in once at the start. */ rise: boolean;
  /** One picture, no movement. */ still: boolean;
  /** Not used by the silk; kept so callers need no change. */ hang?: boolean | undefined;
  /** Called after the first picture. */ ready: () => void;
}

const VERTEX = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size; uniform float ratio, time, start; uniform vec2 pointer; uniform float near; uniform vec4 calm[6]; uniform float hang;
out vec4 color;
const vec3 NIGHT = vec3(0.0392);
float noise(vec2 q) { vec3 r = fract(vec3(q.xyx) * 0.1031); r += dot(r, r.yzx + 33.33); return fract((r.x + r.y) * r.z); }
// How far along the folds this point is: long folds that lean, bend each other and never repeat visibly.
float along(vec2 q, float t) {
  q.x += 0.46 * sin(q.y * 1.05 + t * 0.21) + 0.15 * sin(q.y * 2.2 - t * 0.16 + q.x * 1.1);
  q.x += 0.16 * sin(q.x * 2.1 + q.y * 0.8 + t * 0.17);
  return q.x * 1.55 + q.y * 0.38 + 0.30 * sin(q.x * 1.3 - q.y * 0.7 - t * 0.11);
}
// One fold: light grows slowly over its back and falls off quickly at the crease.
float fold(float f, float soft) { f = fract(f); return pow(smoothstep(0.0, 1.0 - soft, f), 1.7) * (1.0 - smoothstep(1.0 - soft, 1.0, f)); }
void main() {
  vec2 at = gl_FragCoord.xy / size, q = (gl_FragCoord.xy - 0.5 * size) / (max(620.0, min(size.y / ratio, 900.0)) * ratio) * 2.0;
  q.x += near * 0.10 * (pointer.x - 0.5) * exp(-pow((at.x - pointer.x) * 2.5, 2.0));
  float t = time * 0.9, f = along(q, t), soft = 0.13 + 0.06 * sin(q.y * 1.4 + t * 0.12);
  // Wide folds with finer ones lying on them.
  float wide = fold(f, soft), fine = fold(f * 2.0 + 0.35 + 0.12 * sin(q.y * 1.7 + t * 0.14), 0.3), silk = wide * (0.72 + 0.28 * fine) + 0.10 * fine;
  float quiet = 1.0;
  for (int k = 0; k < 6; k++) { if (calm[k].z <= 0.0) continue; quiet *= smoothstep(-0.1, 1.0, length(max(abs(gl_FragCoord.xy - calm[k].xy) - calm[k].zw, 0.0)) / (min(300.0, size.x / ratio * 0.22) * ratio)); }
  float come = smoothstep(0.0, 2.4, start - at.x * 0.7);
  // Two slow places where the cloth is orange; everywhere else it is black silk.
  vec2 m = vec2(q.x / (size.x / size.y), q.y);
  float one = exp(-pow((m.x - 0.74 - 0.16 * sin(time * 0.11) + 0.22 * m.y) * 3.1, 2.0)), two = exp(-pow((m.x + 0.80 - 0.14 * sin(time * 0.09 + 2.0) + 0.18 * m.y) * 2.9, 2.0));
  float on = min(one + 0.42 * two, 1.0) * mix(0.16, 1.0, quiet) * come;
  float warm = clamp(silk * smoothstep(0.0, 1.0, on), 0.0, 1.0);
  vec3 orange = mix(vec3(0.0), vec3(0.62, 0.165, 0.0), smoothstep(0.03, 0.45, warm)); orange = mix(orange, vec3(0.98, 0.42, 0.08), smoothstep(0.40, 1.0, warm));
  vec3 silver = vec3(0.93, 0.935, 0.95) * silk * 0.115 * mix(0.35, 1.0, quiet) * (1.0 - smoothstep(0.05, 0.6, on)) * come;
  color = vec4(NIGHT + silver + orange * 0.70 + (noise(gl_FragCoord.xy) + noise(gl_FragCoord.yx + 9.0) - 1.0) / 255.0, 1.0);
}`;

/** Draws on the canvas until the returned function is called. Returns nothing when this browser cannot draw it. */
export function blades(canvas: HTMLCanvasElement, look: () => Look): (() => void) | undefined {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return;
  const program = gl.createProgram()!;
  for (const [type, text] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, text);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(program, n),
    at = {
      size: u("size"),
      ratio: u("ratio"),
      time: u("time"),
      count: u("count"),
      start: u("start"),
      pointer: u("pointer"),
      near: u("near"),
      calm: u("calm"),
      roof: u("roof"),
      hang: u("hang"),
    };
  let wide = 0,
    high = 0,
    ratio = 1,
    seen = false,
    frame = 0,
    last = 0,
    clock = 0,
    next = 0,
    x = 0.5,
    goal = 0.5,
    near = 0,
    inside = false,
    shown = false;
  const calm = new Float32Array(24),
    roof = new Float32Array(64);
  const draw = () => {
    const o = look(),
      w = Math.max(1, Math.round(wide * ratio)),
      h = Math.max(1, Math.round(high * ratio));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    // Narrow panels hold fewer, equally fine blades.
    const count = Math.min(47, Math.max(11, Math.round(wide / (wide > 900 ? 18 : 17))));
    if (clock >= next || o.still) {
      next = clock + 2;
      calm.fill(0);
      const boxes = o.calm();
      roof.forEach((_, i) => {
        const a = (i / count) * wide - 16,
          z = ((i + 1) / count) * wide + 16;
        roof[i] = o.hang
          ? 9
          : Math.min(
              9,
              ...boxes
                .filter(([l, , cw]) => l! < z && l! + cw! > a)
                .map(([, t, , ch]) => (high - t! - ch! - 10) / high),
            );
      });
      boxes.forEach(([l, t, cw, ch], i) =>
        calm.set(
          [
            (l! + cw! / 2) * ratio,
            h - (t! + ch! / 2) * ratio,
            (cw! / 2) * ratio,
            (ch! / 2) * ratio,
          ],
          i * 4,
        ),
      );
    }
    gl.viewport(0, 0, w, h);
    gl.uniform1f(at.hang, o.hang ? 1 : 0);
    gl.uniform2f(at.size, w, h);
    gl.uniform1f(at.ratio, ratio);
    gl.uniform1f(at.time, clock + 4);
    gl.uniform1f(at.count, count);
    gl.uniform1f(at.start, o.rise && !o.still ? clock : 99);
    gl.uniform2f(at.pointer, x, 0);
    gl.uniform1f(at.near, near);
    gl.uniform4fv(at.calm, calm);
    gl.uniform1fv(at.roof, roof);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tick = (now: number) => {
    frame = 0;
    if (!seen || document.hidden) return;
    if (last && now - last < 15.5) {
      frame = requestAnimationFrame(tick);
      return;
    }
    const d = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    clock += d;
    const soft = 1 - Math.exp(-d / 0.35);
    x += (goal - x) * soft;
    near += ((inside ? 1 : 0) - near) * soft;
    draw();
    if (!shown) {
      shown = true;
      look().ready();
    }
    if (!look().still) frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (!frame && seen && !document.hidden) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  };
  const move = (e: PointerEvent) => {
    if (!seen) return;
    const r = canvas.getBoundingClientRect();
    inside =
      e.pointerType === "mouse" &&
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom;
    if (inside) goal = (e.clientX - r.left) / r.width;
  };
  const sizes = new ResizeObserver(() => {
    wide = canvas.clientWidth;
    high = canvas.clientHeight;
    ratio = Math.min(devicePixelRatio || 1, 2);
    next = 0;
    wake();
  });
  sizes.observe(canvas);
  const views = new IntersectionObserver((e) => {
    seen = e.at(-1)!.isIntersecting;
    wake();
  });
  views.observe(canvas);
  addEventListener("pointermove", move, { passive: true });
  document.addEventListener("visibilitychange", wake);
  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    views.disconnect();
    removeEventListener("pointermove", move);
    document.removeEventListener("visibilitychange", wake);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
