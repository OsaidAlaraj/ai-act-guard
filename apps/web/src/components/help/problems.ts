import { HELP_COPY } from "../../lib/help";

/** What the customer is told about a refused file, by the reason the server gave. */
export function fileProblem(reason: string | undefined): string {
  switch (reason) {
    case "too-large":
      return HELP_COPY.fileTooLarge;
    case "active-content":
      return HELP_COPY.fileActive;
    case "unreadable":
      return HELP_COPY.fileUnreadable;
    case "full":
    case "site-full":
    case "closed":
      return HELP_COPY.fileFull;
    default:
      return HELP_COPY.fileRefused;
  }
}
