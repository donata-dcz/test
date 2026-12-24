# ADR 0001: Web client stack

- **Status:** accepted
- **Date:** 2026-12-04
- **Scope:** web client (`web/`)

## Context

The web client manages accounts and service subscriptions, and hosts the
workflow builder, which exists only on the web. Business rules stay on the
server: the client only presents data and sends requests.

The client must:

- build its forms from the server's discovery endpoint, not from a hard-coded
  catalogue;
- meet WCAG 2.2 AA and work in French and English;
- consume an OpenAPI contract written in parallel with the server;
- ship as a static build served by nginx in a Docker Compose container.

## Options

| Option | For | Against |
|--------|-----|---------|
| React + TypeScript + Vite | Component model suited to dynamic forms; team experience; static output | Accessibility and i18n come from libraries, not from the framework |
| Vue 3 + TypeScript + Vite | Similar component model; about half the bundle size of React | Little team experience |
| Angular | Forms, routing and accessibility tooling (CDK) built in | Highest setup cost; runtime language switch needs a third-party library |

Full-stack frameworks (Next.js, Nuxt) were excluded: one codebase would blur
the client/server boundary.

The three options were prototyped with the same one-screen proof of concept
(`poc/web/`). The scored comparison is in
[Web technical choices](../project/technical-choices/Web.md).

## Decision

Use **React 19, TypeScript and Vite**, with:

- `react-router` (data router, needed to block navigation away from an unsaved
  workflow);
- `react-i18next` for French and English;
- CSS Modules with design tokens, no CSS framework;
- Vitest, Testing Library and `axe-core` for tests;
- MSW for simulated data in development and tests only.

## Consequences

- Accessibility is the developer's responsibility: every screen is tested with
  `axe-core` and the lint runs `jsx-a11y`.
- All network calls go through one client (`web/src/api/client.ts`); components
  never call `fetch`.
- The translation files are tied to `react-i18next`. Changing framework later
  means rewriting them.
- Every `VITE_*` variable ends up in the delivered JavaScript, so no secret is
  ever configured that way.
- The decision is revisited if a blocking limitation appears in the builder.
