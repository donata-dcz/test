# Web client: React, TypeScript, and Vite

## Decision

Use **React with TypeScript and Vite** for the browser client. Serve its
production build as static files. Keep business rules on the application
server; the web client owns account and service screens and the workflow
builder.

This choice is based on the team's React experience, the fit of a component
model for a form-heavy builder, and the small React prototype. The margin over
Vue and Angular is narrow; it is not evidence that React is universally better.

## Requirements

The web client must:

- manage accounts and connected-service subscriptions;
- build a workflow from a trigger, ordered REActions, and at most one condition
  with two non-merging branches;
- generate service choices and configuration forms from server discovery data,
  not a second hard-coded catalogue;
- provide English and French interfaces and target WCAG AA;
- consume the API contract shared with the server, described with OpenAPI;
- produce a static build that can be served in the project's container setup.

The web client creates and edits workflows. Listing, enabling, disabling, and
monitoring workflows are also available on mobile.

## Why React, TypeScript and Vite

| What AREA needs | How the choice answers it | Basis |
|---|---|---|
| A form-heavy builder: trigger, ordered reactions, one condition | Components and controlled forms map directly onto steps and branches | Prototype: dynamic forms scored 3 |
| Choices generated from server discovery, no second catalogue | The prototype generated the Action and REAction choices from one shared catalogue | Prototype |
| English and French | `react-i18next` switches language at runtime in the prototype | Prototype |
| WCAG AA | Labelled, keyboard-operable controls; `axe-core` passes on the prototype screen | Prototype, partial (see warning below) |
| Reliable tests | Vitest and Testing Library; three scenarios written for the prototype | Prototype |
| A static build for the container stack | Vite produces static assets served by the project's container setup | Tool capability |
| Client and server stay separate | A single-page client that talks to the API only | Subject |
| Delivery speed | The team already knows React | Team experience (declared) |

## Why not the others

| Option | What it offers | Why we did not choose it for AREA | What would make us reconsider |
|---|---|---|---|
| Vue 3 + TypeScript + Vite | Comparable component model, lighter conventions, smaller bundle | Vue ties React on every criterion except two: React leads by 4 points on team onboarding and trails by 1 on build size (net +3 for React). Vue is a legitimate alternative; we picked React because the team already works in it | A builder prototype or an onboarding exercise showing that Vue is faster for the team |
| Angular | Integrated forms, routing and internationalisation; a team interface experiment already existed | In the prototype it scored lower on schema-driven forms (2 against 3) and on unit/component testing (2 against 3), and joint lowest on onboarding (with Vue). Its accessibility tooling (Angular CDK) looks stronger (3 against 2) but was not tested. Overall React leads Angular by 6 points | The accessibility audit shows that Angular CDK saves real work on the builder |
| Next.js or Nuxt | Full-stack frameworks | Excluded: the project keeps the browser client and the application server as separate responsibilities, and the subject discourages full-stack frameworks | The architecture changes to a single codebase, which we do not plan |

### How solid is this choice

React leads by 3 points over Vue and by 6 over Angular (50, 47, 44 out of 57).
Almost all of that lead comes from one criterion: team onboarding, which is
based on declared experience and not on a measured exercise. Without it, Vue
would lead by one point. The choice therefore rests mainly on team experience,
and secondarily on the prototype results for forms and tests. We accept that
knowingly: with technologies this close, working in a framework the team
already knows reduces delivery risk.

## Prototype evidence

Three one-screen prototypes were compared: `poc/web/poc_react/`,
`poc/web/poc_vue/`, and `poc/mobile/poc_angular/`. They use the same small
service catalogue and cover choosing an Action and a REAction, English/French,
labelled keyboard-operable controls, and an `axe-core` test. Each prototype
has three tests.

| Criterion | Weight | React | Vue 3 | Angular | Evidence and limits |
|---|:---:|:---:|:---:|:---:|---|
| Accessibility tooling and ecosystem | 3 | 2 | 2 | 3 | `axe-core` passes on all three screens. Angular CDK offers additional support, but was not tested. |
| Internationalisation | 3 | 2 | 2 | 2 | All switch English/French at runtime. React uses `react-i18next`, Vue uses `vue-i18n`, and Angular uses `ngx-translate`; Angular's built-in per-language build was not tried. |
| Dynamic, schema-driven forms | 3 | 3 | 3 | 2 | All generate choices from the same catalogue; no full workflow builder was prototyped. |
| Typed client from OpenAPI | 2 | 3 | 3 | 3 | Mature generators exist for each option; none was tried in the prototypes. |
| Unit/component testing | 2 | 3 | 3 | 2 | Vitest and Testing Library for React, Vitest and Vue Test Utils for Vue, and `ng test` with `TestBed` for Angular. Three comparable scenarios per prototype. |
| Security defaults and dependency surface | 3 | 3 | 3 | 3 | Frameworks escape rendered text by default; token handling and dependency review remain application responsibilities. |
| Team onboarding | 2 | 3 | 1 | 1 | Based on declared team experience, not a measured onboarding exercise. |
| Build footprint | 1 | 2 | 3 | 2 | Prototype JavaScript, including i18n: React about 282 kB (89 kB gzip), Vue about 130 kB (47 kB gzip), Angular about 224 kB (62 kB gzip). |
| **Weighted total (maximum 57)** | | **50** | **47** | **44** | |

!!! warning "Interpret prototype results narrowly"
    The prototypes measure a single screen, not a production builder. The
    builder-fit, OpenAPI, and team-onboarding scores remain estimates. The
    `axe-core` checks under jsdom do not measure real colour contrast or focus
    rendering. A browser accessibility audit is still required.

## Accepted trade-offs

| Cost we accept | How we handle it |
|---|---|
| React gives no built-in answer for forms, routing or i18n | Libraries are chosen explicitly and reviewed (`react-i18next` already tried) |
| The decision leans on team experience, not on a measured gap | Stated above; revisit if the builder prototype or the accessibility audit disagrees |
| The largest bundle of the three in the prototype | Low weight: the client is an internal-style application served as static files |
| React's escaping does not make the app secure | Security rules below |

## Workflow builder design

Use an **ordered step list**, not a free-form node canvas. A workflow is a
linear sequence with an optional condition that opens two branches and does
not merge. Native form controls and explicit move-up/move-down buttons are
easier to use with a keyboard and assistive technology than unrestricted
drag-and-drop.

A canvas could be reconsidered if the workflow model later supports general
graphs and the team can demonstrate an accessible interaction model. It is
not required for the current model.

## API and validation boundary

The client should discover available services, Actions, and REActions through
the server API. It can provide early form feedback, but the server remains the
authority for workflow structure, permissions, and execution validity.

The prototypes do not settle whether client types and validation should be
generated/shared from OpenAPI or whether the client should provide hints and
display server validation errors. The API contract and workflow model need to
be reviewed together before making that implementation decision.

## Security and operations

React's escaping does not make the application automatically secure. Avoid
unsafe HTML insertion, validate URLs and redirects, keep authorization on the
server, and do not treat client-side validation as an access-control boundary.
Review dependencies and ensure tokens are handled according to the agreed
authentication design.

Vite produces the static assets; the planned deployment serves those assets
from the project's container setup. The static client must not contain
credentials or environment-specific secrets.

## Status and open work

The React/Vite project and initial web foundations are present in `web/`.
The prototype comparison does not demonstrate a complete workflow builder,
real server integration, generated OpenAPI types, authentication, or the final
accessibility target. Those capabilities need their own implementation and
verification before the decision can be considered proven in production.
