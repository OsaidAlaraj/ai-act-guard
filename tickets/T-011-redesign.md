# T-011 · Redesign the customer screens (Bug + Component)

The owner tried the polished build on 2026-12-15 and rejected it. Each line is an acceptance criterion.

## Broken behaviour

- [ ] C1 Going back never empties a form or loses an answer; the browser's Back button too.
- [ ] C2 Changing one answer asks only the follow-ups it creates, then returns to the answers.
- [ ] C3 A page that cannot be read says why, clearly, and offers a file or description instead.
      (Found: `controlmysocial.com` forbids all bots in `robots.txt`; we keep respecting it.)

## Questions

- [ ] C4 Plain English, with a short explanation a newcomer can learn from.
- [ ] C5 Unrelated-feeling banned-use questions are one "does it do any of these?" screen.
- [ ] C6 No either-or question answered with yes or no.

## Screens

- [ ] C7 Home: plain, one screen with no scroll, its own identity, no example cards.
- [ ] C8 File or description: an animated popup with drag and drop.
- [ ] C9 Errors match the design.
- [ ] C10 Question card: one solid size on every window, no stacked-card animation.
- [ ] C11 Progress can be felt; no machine-looking pill bar with small caps.
- [ ] C12 Answers so far: a side panel, not a dropdown.
- [ ] C13 Answer check and result use tabs, not one long list.
- [ ] C14 Result: no wheel, room to breathe, a radar chart (not a star), short to-do list first.

## Limits

Counts in the chart are counts of rules, never a compliance score. Question rewording is legal
content: `legal-claims-reviewer` reads it before merge.
