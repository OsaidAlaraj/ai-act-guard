"use client";
// The background of the dark panels: moving black and orange silk (see blades.ts). Until it can draw, the style sheet shows still folds in the same colors.
import { useEffect, useRef } from "react";

/** The moving picture is only for computers that draw it on a graphics chip; without one it would slow the whole page, so there it is drawn once. */
let fast: boolean | undefined;
const canMove = () =>
  (fast ??= (() => {
    const gl = document
      .createElement("canvas")
      .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    const info = gl.getExtension("WEBGL_debug_renderer_info"),
      chip = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return !/swiftshader|llvmpipe|software|basic render/i.test(chip);
  })());
/** Where the text and the ring are, in at most six boxes: the light fades behind them, so everything can be read. */
function quiet(box: HTMLElement): number[][] {
  const o = box.getBoundingClientRect(),
    all: number[][] = [],
    words = document.createRange(); // a heading's box is as wide as its column, its words are not
  const panel = box.closest(".glow")?.parentElement;
  if (!panel) return [];
  for (const el of panel.querySelectorAll(
    box.closest(".check-glow")
      ? ".cbar > a, .cbar > p, .cbar > div"
      : "h1, h2, h3, p, li, dt, dd, a, button, label, small, .ring, .logo-big, .wordmark",
  )) {
    words.selectNodeContents(el);
    const r = (el.matches("h1, h2, h3, p, li, dt, dd") ? words : el).getBoundingClientRect();
    if (r.width > 4 && r.bottom > o.top && r.top < o.bottom)
      all.push([r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]);
  }
  const join = (a: number[], b: number[]) => [
      Math.min(a[0]!, b[0]!),
      Math.min(a[1]!, b[1]!),
      Math.max(a[2]!, b[2]!),
      Math.max(a[3]!, b[3]!),
    ],
    size = (a: number[]) => (a[2]! - a[0]!) * (a[3]! - a[1]!);
  // Join the two boxes that waste the least space, until no more than six are left.
  for (;;) {
    let best = Infinity,
      at = [0, 0];
    for (let i = 0; i < all.length; i++)
      for (let k = i + 1; k < all.length; k++) {
        const extra = size(join(all[i]!, all[k]!)) - size(all[i]!) - size(all[k]!);
        if (extra < best) {
          best = extra;
          at = [i, k];
        }
      }
    if (all.length < 2 || (all.length <= 6 && best > 0)) break;
    const [b] = all.splice(at[1]!, 1),
      [a] = all.splice(at[0]!, 1);
    all.push(join(a!, b!));
  }
  return all.map(([l, t, r, b]) => [l!, t!, r! - l!, b! - t!]);
}
export function Glow({
  className: c = "",
  intro,
  edge,
}: {
  className?: string;
  intro?: boolean;
  /** Only its edges and the header show, so the blades hang from the top. */ edge?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined,
      gone = false;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || !canMove();
    const load = () =>
      void import("./blades").then((m) => {
        if (!gone && canvas.current) {
          stop = m.blades(canvas.current, () => ({
            calm: () => (box.current ? quiet(box.current) : []),
            rise: !!intro,
            still,
            hang: edge,
            ready: () => box.current?.setAttribute("data-on", ""),
          }));
        }
      });
    if (intro) {
      load();
      return () => {
        gone = true;
        stop?.();
      };
    } // the hero goes first
    // The others start about a screen before they are reached, so they already move when seen and the first load stays light.
    const near = new IntersectionObserver(
      (seen) => {
        if (!seen.some((e) => e.isIntersecting)) return;
        near.disconnect();
        load();
      },
      { rootMargin: "900px 0px" },
    );
    near.observe(box.current!);
    return () => {
      gone = true;
      near.disconnect();
      stop?.();
    };
  }, []);
  return (
    <div ref={box} className={`glow ${c}`} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
