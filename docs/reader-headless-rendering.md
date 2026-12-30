# Reading pages that need a browser: design note (not built)

**Problem.** `fetchPage` reads the HTML a server sends. A page built in the visitor's browser
(single-page apps) comes back nearly empty, and the reader says "too little text"
(`too-little-text` in `apps/web/src/server/read-page.ts`). In the benchmark set,
`hubspot-login-wall` ends this way by design (`smarteye-thin-page` is thin but still readable).

**Measured on 2026-12-18** (`fetchPage` over the 23 public pages of
`apps/web/src/server/read-validation.json`, command: the offline measurement described in
`tickets/T-043-hardening.md`): 22 pages gave enough text; 1 gave none (the login wall, which a
browser would not fix either). So in this set, rendering would have changed **0 of 23** results. The
set is small and chosen from well-known sites, so it says little about the long tail.

**What it would take.** A headless browser (Playwright/Chromium) in a separate worker.

| Aspect         | Cost or risk                                                                                                                                                                                                                                                                                                           |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Infrastructure | Chromium needs about 300 MB of memory per page and a container with the browser installed; it does not fit a serverless function. A separate service is needed.                                                                                                                                                        |
| Security       | Running a page's scripts is code execution on untrusted input. Needs a locked-down sandbox with no network except the public internet, a block on private and link-local addresses on **every** request the page makes (not just the first), and hard time and size limits. The current SSRF guard covers one request. |
| Rules          | `robots.txt` and the "no personal data" rule apply to every sub-request; a browser makes dozens.                                                                                                                                                                                                                       |
| Cost           | Seconds per page instead of milliseconds; at the free tier of any host this competes with the model calls for the time budget (`EXTRA_PAGES_MS`).                                                                                                                                                                      |
| Reliability    | Bot walls treat headless browsers worse than plain fetches; more `refused` results are likely.                                                                                                                                                                                                                         |

**Recommendation.** Do not build it now. First count, on real use, how often the reader says
`too-little-text` for a page the person could read (the ticket's reader logs only the reason). If that
passes about 1 in 10 readings, build it as a separate service behind the existing fetch port, with the
per-request address check, and re-run the benchmark. Until then, the message already tells the
person to describe the tool in their own words.
