# T-061: grey grain background

**Type:** Component · **Phase:** design · **Depends on:** — · **ADR:** none

| Started    | Completed |
| ---------- | --------- |
| 2026-12-26 |           |

## Goal

Replace the warm CSS glows on the front page and the check screens with one dark grey grain
background the owner chose (React Bits "Grainient"), without costing speed where it appears on
many screens.

## Acceptance criteria

- **C1** — The front page glow keeps drawing · oracle: `e2e/glow.spec.ts` "the front page glow moves"
- **C2** — The check screen glow draws once and stops, also while the pointer moves · oracle:
  `e2e/glow.spec.ts` "the check screen glow stops drawing"
- **C3** — A still glow asks for nothing that animates, and draws at one device pixel per CSS pixel ·
  oracle: `components/glow/settings.test.ts`
- **C4** — White text is at least 4.5:1 over every colour of the background · oracle:
  `components/glow/settings.test.ts`, and `e2e/glow.spec.ts` "the whole front page heading is white"
- **C5** — The window over it is opaque white, with its text pairs checked · oracle:
  `components/keel/tokens.test.ts`

## Research

React Bits Grainient, https://reactbits.dev/backgrounds/grainient. Licence MIT + Commons Clause
(`components/glow/LICENSE-react-bits.md`): may be used in the product; the component itself may not
be sold or redistributed.

## Technical Plan

- `components/glow/`: the component, its settings and a wrapper that loads it in its own chunk and
  mounts the canvas only near the screen. novel — driven via `e2e/glow.spec.ts`.
- `app/keel.css`, `site/home.css`: warm glows removed; dark only where a `.glow` is drawn, so the
  expert console and sign-in keep dark text on white. novel — driven via screenshots of `/`,
  `/check`, `/expert/sign-in`, `/keel` at 1280 and 390 wide.

## Blast radius

- **UX:** front page hero, every `/check` screen; the expert console and sign-in lose the warm glow
  and are plain white. The background is `aria-hidden`, hidden in print, and has a CSS fallback
  where WebGL2 is missing.

## Verification (specify-first)

`pnpm verify`, `pnpm exec playwright test`.

## Evidence

```
$ pnpm exec playwright test e2e/glow.spec.ts   (before the heading fix)
    Expected: "rgb(255, 255, 255)"
    Received: "rgb(184, 72, 31)"
  1 failed, 2 passed
$ pnpm exec playwright test e2e/glow.spec.ts   (after)
  3 passed
```

## Decisions

A canvas component over a video: it follows the pointer, which a video cannot.
