// The background of the dark panels: 47 upright blades, as many as there are rules. Dim silver light rolls slowly across them, and three orange lights wander from blade to blade. Drawn on a canvas by the graphics chip.
export interface Look {
  /** Boxes behind which the blades stay dark, so words can be read. */ calm: () => number[][];
  /** The blades rise once at the start. */ rise: boolean;
  /** One picture, no movement. */ still: boolean;
  /** The blades hang from the top, and the orange sinks away behind words instead of ending below them. */ hang?:
    boolean | undefined;
  /** Called after the first picture. */ ready: () => void;
}

const VERTEX = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size; uniform float ratio, time, count, start; uniform vec2 pointer; uniform float near; uniform vec4 calm[6]; uniform float roof[64], hang;
out vec4 color;
const vec3 NIGHT = vec3(0.0392);
float noise(vec2 q) { vec3 r = fract(vec3(q.xyx) * 0.1031); r += dot(r, r.yzx + 33.33); return fract((r.x + r.y) * r.z); }
// How far a blade is turned: three slow swells of different length, so the light never repeats visibly.
float turn(float i) { return 0.62 * sin(i * 0.17 - time * 0.33) + 0.36 * sin(i * 0.071 + time * 0.21) + 0.2 * sin(i * 0.39 - time * 0.47); }
// How near blade i is to a wandering orange light: one keeps to the left, one to the right, one crosses the middle.
float lamp(float i, float place) { float d = (i + 0.5 - place * count) / 0.85; return exp(-d * d); }
void main() {
  vec2 at = gl_FragCoord.xy / size;
  if (hang > 0.5) at.y = 1.0 - at.y;
  float x = at.x * count, i = min(floor(x), count - 1.0), u = x - i, px = count / size.x, n = (i + 0.5) / count;
  float side = abs(n - 0.5) * 2.0, reach = near * exp(-pow((n - pointer.x) * 9.0, 2.0));
  // The light stands higher at the sides than in the middle, so the blades frame the words.
  float up = 0.3 + 0.36 * smoothstep(0.1, 1.0, side) + 0.09 * turn(i + 3.0) + 0.12 * reach;
  float grown = mix(0.4, 1.0, smoothstep(0.0, 1.0, clamp((start - n * 0.8) / 1.2, 0.0, 1.0)));
  up *= grown;
  float body = pow(clamp(1.0 - at.y / max(up, 0.001), 0.0, 1.0), 1.35);
  // Each blade is slightly rounded: the light falls on one side of it and slides over as it turns.
  float a = (u - 0.5) * 1.7 + turn(i) * 1.15 + reach * (pointer.x - n) * 6.0;
  float satin = pow(max(cos(a), 0.0), 2.2), shine = pow(max(cos(a - 0.25), 0.0), 26.0);
  float edge = smoothstep(0.0, max(0.05, px * 1.2), u) * smoothstep(0.0, max(0.05, px * 1.2), 1.0 - u);
  float quiet = 1.0;
  for (int k = 0; k < 6; k++) { if (calm[k].z <= 0.0) continue; quiet *= smoothstep(-0.1, 1.0, length(max(abs(gl_FragCoord.xy - calm[k].xy) - calm[k].zw, 0.0)) / (120.0 * ratio)); }
  float light = (0.014 + 0.115 * satin + 0.035 * shine) * body * edge * mix(0.42, 1.0, quiet);
  vec3 silver = vec3(0.93, 0.935, 0.95) * light;
  // An orange blade carries its own light: deep at the top, bright at the foot. It never mixes with the silver, and it ends below the words above it.
  float on = lamp(i, 0.17 + 0.13 * sin(time * 0.13 + 0.4)) + lamp(i, 0.83 + 0.13 * sin(time * 0.11 + 5.6)) + 0.85 * lamp(i, 0.5 + 0.3 * sin(time * 0.083 + 3.9));
  on = min(on, 1.0) * mix(1.0, mix(0.12, 1.0, smoothstep(0.0, 0.6, quiet)), hang) * smoothstep(1.0, 2.6, start) * smoothstep(0.07, 0.14, roof[int(i)]);
  float tall = pow(clamp(1.0 - at.y / max(min(up * 1.35 + 0.06, roof[int(i)]), 0.001), 0.0, 1.0), 0.85), warm = clamp(tall * (0.44 + 0.24 * satin + 0.08 * shine) * on, 0.0, 0.58);
  vec3 orange = mix(vec3(0.0), vec3(0.62, 0.13, 0.0), smoothstep(0.0, 0.35, warm)); orange = mix(orange, vec3(0.96, 0.38, 0.05), smoothstep(0.25, 0.75, warm)); orange = mix(orange, vec3(1.0, 0.62, 0.3), smoothstep(0.75, 1.15, warm));
  vec3 c = NIGHT + silver * (1.0 - smoothstep(0.0, 0.3, on)) + orange * 0.76 * edge;
  color = vec4(c + (noise(gl_FragCoord.xy) + noise(gl_FragCoord.yx + 9.0) - 1.0) / 255.0, 1.0);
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
