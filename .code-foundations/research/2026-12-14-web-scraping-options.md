# Open-source options for reading a company's product page

**Date:** 2026-12-14 · **Feeds:** Stage A Phase 2 (website intake) · **Status:** recommendation, nothing
added to the project yet.

## The job

One public page (perhaps a few from the same site) typed in by a stranger, turned into plain text
for the model. Not crawling. The address is untrusted, so is the page (`.claude/rules/untrusted-input.md`).

## Recommendation

| Need | Pick | Licence, version |
| --- | --- | --- |
| Fetch | Node `http`/`https` | built in |
| Block private addresses | `request-filtering-agent` | MIT, 3.3.1 |
| Parse HTML | `linkedom` | ISC, 0.18.15 |
| Main text | `@mozilla/readability` | Apache-2.0, 0.6.0 |

Ours to write on top: http(s) only, a size limit, a time limit, a redirect limit with the guard
applied to every hop, `robots.txt` (`robots-parser`, MIT, 3.1.2), and a plain "we could not read
this page, describe the tool instead" path.

## Considered and left out

| Option | Licence, version | Why not now |
| --- | --- | --- |
| `defuddle` | MIT, 0.19.13 | Good Readability alternative; not compared on real pages |
| `cheerio` | MIT, 1.2.0 | Parser only; no main-text extraction |
| `jsdom` | MIT, 31.3.0 | Heavier than linkedom for reading text |
| `crawlee` | Apache-2.0, 4.0.0 | A crawling framework; we read one page |
| Firecrawl | AGPL-3.0 core, MIT SDKs | AGPL needs a legal check before shipping it in a product; separate service to run |
| `ssrf-req-filter` | MIT, 1.1.1 | Last registry change 2024 |
| Playwright rendering | Apache-2.0 | Needed only for JavaScript-only pages; runs the site's code on our server. Defer |

## Driven, not read

Probes run in a scratch folder with the pinned versions above.

`request-filtering-agent` with `http.get`: reached `https://example.com/` (200, the positive
control). Refused: `127.0.0.1`, `localhost`, `127.0.0.1.nip.io`, `2130706433`, `0x7f.1`, `[::1]`,
`[::ffff:127.0.0.1]`, `169.254.169.254`, `10.0.0.1`, `192.168.1.1`, `0.0.0.0`, `100.64.0.1`.

It plugs into Node's `http.Agent`, **not** into `fetch`. Using `fetch` would silently skip the
guard.

Readability + linkedom on invented HTML: navigation, footer and HTML comments dropped; text hidden
by `hidden`, `aria-hidden`, inline `display:none` or `visibility:hidden` dropped; **text hidden by a
CSS class or white colour is kept**.

## What that means for the design

Extraction is not a defence against prompt injection. Page text goes into the model's `prompt` as
delimited data, the reply must match a JSON Schema, and the model only proposes facts that the
person confirms on screen before the engine uses them.

## Not verified

No DNS-rebinding test (an address that changes between check and connect), no redirect probe
(`http.get` does not follow redirects, so ours must), no security-advisory search for these exact
versions, no comparison on real product pages.
