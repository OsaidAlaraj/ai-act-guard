// One way in for the app: Neon when a URL is given, the folder on this machine otherwise.
import { openLocalDb } from "./local";
import { openRemoteDb } from "./remote";

export interface DatabaseSettings {
  readonly url?: string | undefined;
  readonly folder?: string | undefined;
}

/** Which database the settings point to; a blank URL counts as none. */
export const databaseKind = ({ url }: DatabaseSettings): "neon" | "local" =>
  url?.trim() ? "neon" : "local";

export function openDb(settings: DatabaseSettings) {
  return databaseKind(settings) === "neon"
    ? openRemoteDb(settings.url!.trim())
    : openLocalDb(settings.folder);
}
