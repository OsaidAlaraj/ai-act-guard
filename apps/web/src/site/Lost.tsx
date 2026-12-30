import { Dial } from "../brightline/ring";

/** The ring with the error's code in its middle, the same on both error pages. */
export const Code = ({ n }: { n: number }) => (
  <Dial className="lost-code" marks={"d".repeat(47)}>
    <b>{n}</b>
    <span>Error</span>
  </Dial>
);
