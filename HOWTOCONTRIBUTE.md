# How to contribute

This guide explains how to work on AREA. Each part of the project has its own
section; the server and mobile sections are added by their owners.

## Common rules

- Work on a branch named after its issue, for example
  `77-web-foundations-design-tokens-themes-i18n-routing-api-client`.
- Open the pull request towards `dev`. Only `dev` can be merged into `main`.
- Write commit messages as `type: Sentence starting with a verb in -ing`, for
  example `feat: Adding the run history with filters`. Types: `feat`, `fix`,
  `docs`, `refactor`, `test`, `chore`. No issue number in the message.
- Never commit a secret (`.env.local`, tokens, keys).

## Web client

The web client lives in `web/` (React 19, TypeScript, Vite). Its README,
[`web/README.md`](web/README.md), describes the scripts, the configuration and
the Docker image.

### Set up

Requirements: Node.js 22 and npm.

```sh
cd web
npm ci
cp .env.example .env.local   # set VITE_ENABLE_MOCKS=true to work without a server
npm run dev                  # http://localhost:5173
```

With `VITE_ENABLE_MOCKS=true`, MSW simulates the API (`src/mocks/`). Sign in
with `deniz.test@epitech.eu` / `motdepasse2026`, or create an account on
`/register`: in mock mode it can sign in right away.

### Before opening a pull request

Run, from `web/`:

```sh
npm run lint          # oxlint (with jsx-a11y) and Stylelint
npm run format:check  # Prettier
npm test              # Vitest, Testing Library, axe-core
npm run build         # type check, then production build
```

The `Web` workflow (`.github/workflows/web.yml`) runs the same checks, then
`npm audit --audit-level=high`, then builds the Docker image tagged with the
commit and checks that it serves the site. A failing step blocks the pull
request.

### Where things go

| Need | Place |
|------|-------|
| A new screen | `src/pages/` for the route, `src/features/<domain>/components/` for its content |
| A call to the server | `src/features/<domain>/api.ts`, which uses `src/api/client.ts`; components never call `fetch` |
| A simulated answer | `src/mocks/handlers.ts`, following `web/API_CONTRACT.md` |
| A reusable control | `src/components/ui/<Name>/` with its `.module.css` and its test |
| A text | `src/i18n/locales/fr.json` and `en.json`, same key in both (a test checks it) |
| A colour, size or duration | `src/styles/tokens.css` only (Stylelint rejects them elsewhere) |

A route the server does not offer yet is added to `web/API_CONTRACT.md` with
the mention "proposed by the frontend", never presented as available.

### Rules the review checks

- **Accessibility (WCAG 2.2 AA):** every field has a label, errors are linked
  to their field, every action works with the keyboard, no information is
  carried by colour alone. Each new screen gets an `axe-core` test
  (`expectNoAxeViolations` in `src/testing/axe.ts`).
- **Two languages:** no text written in the code. In French, a non-breaking
  space goes before `? ! : ;`.
- **Security:** every `VITE_*` variable ends up in the delivered JavaScript, so
  never put a secret there. No raw HTML (`innerHTML`,
  `dangerouslySetInnerHTML`): the Content-Security-Policy requires Trusted
  Types. A URL received from the server goes through `safeUrl`.
- **Tests:** a new path is covered on success and on failure. Journey tests,
  which render the whole application, are in `src/journeys/`.
- **No comments** in the web code, except directives read by tools
  (`/// <reference>`, `oxlint-disable`).
- **No em dash** (the long dash) anywhere in the project.

### Adding a screenshot

The screenshots used in the READMEs are in `web/docs/screenshots/`. Take them
from the dev server with simulated data, at 1440 x 900 for desktop or
390 x 844 for mobile, with animations reduced.
