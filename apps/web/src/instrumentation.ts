// Runs once when the server starts.
import { warnIfSharedLimit } from "./server/limit";

export function register() {
  warnIfSharedLimit();
}
