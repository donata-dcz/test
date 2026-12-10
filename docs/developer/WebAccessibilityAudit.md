# Web client accessibility audit

- **Date:** 2026-12-09
- **Target:** WCAG 2.2 level AA (the criteria the French RGAA is built on)
- **Scope:** the web client in `web/`, on simulated data (MSW), because the
  server API does not exist yet
- **Author:** web team (Deniz)

This report says what was checked, how, what was found and fixed, and what is
left. Every automatic result can be reproduced with the commands in
[How to reproduce](#how-to-reproduce).

## Screens

| Screen | Route |
|--------|-------|
| Sign-in, sign-up, forgot and new password, email check | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` |
| My workflows | `/workflows` |
| Workflow builder (new and edit) | `/workflows/new`, `/workflows/:id/edit` |
| Services and OAuth2 callback | `/services`, `/oauth/:service/callback` |
| Run history and run detail | `/history`, `/history/:id` |
| Settings | `/settings` |
| Not found, session expired, legal pages | any unknown route, `/session-expired`, `/legal/:document` |

Each screen was checked in the light and dark themes, at 1440 x 900, and at
320 px wide for reflow.

## Method and tools

| Check | Tool | Where |
|-------|------|-------|
| Automatic rules on every component and screen | `axe-core` 4.14 in Vitest (jsdom), 29 assertions in 25 test files | `npm test` |
| Automatic rules in a real browser, including contrast | `axe-core` 4.14 injected in Chrome, tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice` | 10 routes x 2 themes |
| Lint of the JSX | `oxlint` with the `jsx-a11y` plugin | `npm run lint`, in CI |
| Lighthouse accessibility category | Lighthouse 13.5 | production build on `/login`, dev server on `/workflows` |
| Reflow (1.4.10) | horizontal overflow measured at 320 px | 9 routes |
| Target size (2.5.8) | controls smaller than 24 x 24 px listed at 320 px | 9 routes |
| Visible focus (2.4.7) | every focusable element focused after a keyboard Tab, outline measured | 5 routes, 95 elements |
| Keyboard journeys | Testing Library `userEvent` (sign-up, sign-in, lockout, sign-out, builder, services) | `src/journeys/` |
| Reduced motion (2.3.3) | `prefers-reduced-motion: reduce` emulated | all screens |

What the tools cannot judge (wording of labels, reading order with a screen
reader, meaning of error messages) was reviewed by reading the screens and
the code, not with an assistive technology. See [What is left](#what-is-left).

## Results

| Check | Result |
|-------|--------|
| `axe-core` in Vitest | 0 violation on the 25 files (contrast excluded, jsdom cannot compute it) |
| `axe-core` in Chrome, 20 runs | 0 violation after the 2.5.3 fixes below (first run: `label-content-name-mismatch` on 2 controls) |
| `axe-core` contrast in Chrome | 0 failure; on 3 screens (`/workflows`, `/history`, builder) axe marks some text over a tinted row as "to review", see below |
| `oxlint` with `jsx-a11y` | 0 error, 0 warning |
| Lighthouse accessibility | 100 on `/login` (production build) and on `/workflows` |
| Reflow at 320 px | no horizontal scroll on any route |
| Target size | only inline text links are under 24 px high (allowed by 2.5.8); every button and field is at least 24 x 24 px |
| Visible focus | every focusable element shows the 2 px focus outline |
| Skip link | "Aller au contenu" is the first stop on every page and targets `#contenu` |
| Reduced motion | animations and transitions drop to 1 ms |
| Page titles and language | each route sets a unique title ("Mes workflows, AREA"); `lang` follows the chosen language |

## Measures in place

| Need | Criterion | How it is met |
|------|-----------|---------------|
| Required fields | 3.3.2 | Asterisk on each required label, with the legend "Les champs marqués d'un astérisque (*) sont obligatoires." |
| Errors tied to their field | 3.3.1 | Each error sets `aria-invalid`, is linked with `aria-describedby` and is announced in a polite live region |
| Password rules not given by colour alone | 1.4.1 | Each rule says "respecté" or "non respecté" in text, next to its icon |
| Rate limiting understandable | 3.3.1 | The 429 message gives the seconds left (`Retry-After`) and counts down |
| Status not given by colour alone | 1.4.1 | Every status badge has a word ("Réussi", "Échec", "Ignoré") as well as a coloured dot |
| Focus in dialogs and menus | 2.4.3 | Dialogs use the native `<dialog>` (`showModal`); the account menu and the row menus close on Escape and give focus back to their button |
| Unsaved builder work | 3.3.4 | A dialog asks before leaving the builder with unsaved changes |

Problems found and fixed:

- **Label in name (2.5.3, level A), found by this audit.** The account button showed "DT" but was named "Compte de deniz.test"; it is now named "DT, compte de deniz.test". The builder step cards were named "Modifier l'étape Nouvel email reçu" while showing more text; their name is now their visible text, preceded by a visually hidden "Modifier l'étape" (and followed by "contient des erreurs" when invalid). A second `axe-core` run in Chrome found no violation.
- During development: the data register link
was too small to tap (enlarged to a 44 px target, 2.5.8), and leaving the
builder through the navigation bar lost the work without warning (the dialog
above, 3.3.4).

## What is left

| Item | Criterion | Status |
|------|-----------|--------|
| Contrast of the text axe could not compute (tinted failed row, hovered row, step cards) | 1.4.3 | To check with a contrast picker |
| No test with a screen reader (NVDA, VoiceOver) | 1.3.1, 4.1.2, 4.1.3 | To do before the final delivery |
| Text spacing (1.4.12) and 200 % text-only zoom (1.4.4) | 1.4.4, 1.4.12 | Not measured |
| Windows high contrast (forced colours) | 1.4.11 | Not checked |
| The builder needs a screen at least 1024 px wide; below that, workflows are read-only | 1.4.10 | Accepted: the content stays readable and the page says why editing is not offered |
| Real API: server error messages and OAuth pages of the providers | 3.3.1 | To check again once the server exists; the provider pages are outside this project |

## How to reproduce

From `web/`:

```sh
npm ci
npm run lint
npm test
```

In a browser, with the dev server and simulated data
(`VITE_ENABLE_MOCKS=true npm run dev`), sign in with
`deniz.test@epitech.eu` / `motdepasse2026`, then run this in the console on
any page:

```js
const src = await (await fetch('/node_modules/axe-core/axe.min.js')).text()
;(0, eval)(src)
const result = await axe.run(document, {
  runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
})
console.table(result.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })))
```

Lighthouse is run on the production build served with compression (see
`web/README.md`, Docker section), because the dev server is not minified and
gives misleading performance figures.
