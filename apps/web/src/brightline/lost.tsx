// The ring with the error's code in its middle, the same on every error page.
import { Dial } from "./ring";

export const Code = ({ n }: { n: number }) => (
  <Dial className="lost-code" marks={"d".repeat(47)}>
    <b>{n}</b>
    <span>Error</span>
  </Dial>
);
