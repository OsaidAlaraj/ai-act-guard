/** Types for the parts of React Bits' Grainient (Grainient.jsx) that Glow sets. */
export interface GrainientProps {
  colors?: string[];
  angle?: number;
  bands?: number;
  flow?: number;
  silk?: number;
  grainAmount?: number;
  grainAnimated?: boolean;
  speed?: number;
  interactive?: boolean;
  clickSwirl?: boolean;
  intro?: boolean;
  dpr?: number;
}

/** The look agreed with the owner, and the cost of it: only a live glow keeps drawing. */
export function grainSettings(live: boolean): GrainientProps & { dpr: number } {
  return {
    colors: ["#0c0c0f", "#3f3f46", "#a1a1aa"],
    angle: 40,
    flow: 0.8,
    silk: 1,
    grainAmount: 0.08,
    bands: 2,
    // Above one, a high-density screen quadruples the pixels for a soft picture.
    dpr: 1,
    speed: live ? 1 : 0,
    grainAnimated: live,
    interactive: live,
    clickSwirl: live,
    intro: live,
  };
}
