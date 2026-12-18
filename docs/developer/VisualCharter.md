# AREA visual charter (web and mobile)

This charter replaces the previous web charter (paper tones, ochre accent, serif
headings). The new direction is the **"Piste B · Style GitHub"** of the Figma file:
a neutral, dense, tool-like interface where icons carry most of the meaning and
text is short. Web and mobile follow the same tokens, icons and components; only
the layout changes.

> **To confirm against Figma.** The colours below follow the GitHub "Primer" palette
> that the style reproduces, and were checked for WCAG contrast. The exact values
> could not be read from a screenshot: compare each token with the Figma variables
> and change the table (one place) if a value differs.
>
> Structure, components and icons were compared with the Piste B screenshots
> (mobile and web, light and dark) on 2026-12-17 and match. Only the hex values
> remain to confirm.

## 1. Principles

| # | Principle | In practice |
|---|---|---|
| 1 | **Icons first, text second** | Navigation, actions and services are icons. Text is a short label, never a sentence. |
| 2 | **Every icon has a name** | Long press (mobile) or hover/focus (web) shows the name; screen readers read it. No icon-only control without a name. |
| 3 | **One obvious action per screen** | One blue primary button at most. Everything else is secondary or an icon button. |
| 4 | **State is visible at a glance** | Status = a distinct icon shape (check, cross, pause) plus colour, never colour alone. |
| 5 | **Dense but calm** | Neutral surfaces, thin borders, no shadows, no gradients, no decoration. Colour means something (state, action, focus). |
| 6 | **Light and dark are equal** | Both themes are designed, tested and shipped. Default follows the system. |

## 2. Colour

Use semantic tokens, never raw values. Both themes define the same names.

| Token | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#FFFFFF` | `#0D1117` | Page background |
| `surface` | `#F6F8FA` | `#161B22` | Sidebar, tab bar, table header, cards, inputs on canvas |
| `surface-hover` | `#EAEEF2` | `#21262D` | Hover and pressed state |
| `border` | `#D0D7DE` | `#30363D` | Frames, dividers, table lines |
| `border-control` | `#818B98` | `#6E7681` | Outline of inputs and of an "off" switch (needs 3:1) |
| `text` | `#1F2328` | `#E6EDF3` | Titles and body |
| `text-muted` | `#59636E` | `#8B949E` | Secondary text, column headers, times |
| `link` | `#0969DA` | `#4493F8` | Links, active tab label, active nav icon |
| `accent` | `#0969DA` | `#1F6FEB` | Switch "on", active underline, focus ring, selected bar |
| `accent-tint` | `#DDF4FF` | `#0D2240` | Selected nav item background |
| `success` / `success-tint` | `#1A7F37` / `#DAFBE1` | `#3FB950` / `#12261E` | Succeeded run, connected |
| `danger` / `danger-tint` | `#CF222E` / `#FFEBE9` | `#F85149` / `#2D1214` | Failed run, error, destructive action |
| `warning` / `warning-tint` | `#9A6700` / `#FFF8C5` | `#D29922` / `#272115` | Needs attention (expired access) |
| `button-primary` | `#0969DA` | `#1F6FEB` | The single main action (blue, same as `accent`) |
| `on-button-primary` | `#FFFFFF` | `#FFFFFF` | Label on the blue button |

Rules:

- Blue (`accent`) is the brand colour: main action, state and focus. The project palette is blue, white and black; red only for failure and destruction; amber only for "needs attention".
- No second accent, no brand colours for services: service icons are monochrome (`text-muted`, or `text` when active).
- Depth comes from borders, not shadows. Overlays use a 50 % `canvas`-inverse scrim.

### Contrast (WCAG 2.2 AA), computed from the tokens

| Pair | Required | Light | Dark |
|---|---|---|---|
| `text` on `canvas` | 4.5:1 | 15.80:1 | 16.02:1 |
| `text` on `surface` | 4.5:1 | 14.84:1 | 14.64:1 |
| `text-muted` on `canvas` | 4.5:1 | 6.11:1 | 6.15:1 |
| `text-muted` on `surface` | 4.5:1 | 5.74:1 | 5.62:1 |
| `link` on `canvas` | 4.5:1 | 5.19:1 | 6.11:1 |
| `link` on `surface` | 4.5:1 | 4.88:1 | 5.58:1 |
| `success` on `canvas` | 4.5:1 | 5.08:1 | 7.45:1 |
| `success` on `success-tint` | 4.5:1 | 4.56:1 | 6.25:1 |
| `danger` on `canvas` | 4.5:1 | 5.36:1 | 5.65:1 |
| `danger` on `danger-tint` | 4.5:1 | 4.67:1 | 5.18:1 |
| `warning` on `canvas` | 4.5:1 | 4.87:1 | 7.50:1 |
| `warning` on `warning-tint` | 4.5:1 | 4.52:1 | 6.33:1 |
| `on-button-primary` on `button-primary` | 4.5:1 | 4.52:1 | 4.63:1 |
| `border-control` on `canvas` | 3:1 | 3.45:1 | 4.12:1 |
| `border-control` on `surface` | 3:1 | 3.24:1 | 3.77:1 |
| `accent` on `canvas` | 3:1 | 5.19:1 | 4.08:1 |
| `accent` on `surface` | 3:1 | 4.88:1 | 3.73:1 |

All pairs pass. The margin is small on a few of them (success tint, warning tint,
green button in light theme): do not lighten these colours. On `accent-tint`,
use `text`, not `link`.

## 3. Typography

| Role | Font | Web | Mobile |
|---|---|---|---|
| Interface | **Inter** (bundled, not the system font, so web and Flutter match) | 14 / 20 | 15 / 22 |
| Page title | Inter semibold | 20 / 28 | 20 / 28 |
| Section title | Inter semibold | 16 / 24 | 16 / 24 |
| Small, column header | Inter medium, `text-muted` | 12 / 16 | 13 / 18 |
| Times, ids, addresses, counters | **IBM Plex Mono** regular | 12 / 16 | 12 / 16 |

- Sans-serif only. No serif, no italics, no letter-spaced capitals.
- Weights: 400 body, 500 labels, 600 titles. Nothing bolder.
- Times are always monospaced and relative ("il y a 2 h"); a failed run's time uses `danger`.
  A paused workflow shows the date it was paused ("depuis le 4 nov.").
- Sizes follow the system text size (mobile) and browser zoom (web). Layouts wrap; no fixed text heights.

## 4. Icons

One family everywhere: **Lucide** (outline, 1.5 to 2 px stroke, rounded). Packages
to check at install time: `lucide-react` (web) and a maintained Lucide package for
Flutter (for example `lucide_icons_flutter`). Do not mix with Material icons.

| Size | Use |
|---|---|
| 16 | Inline in a row, status, service chain |
| 20 | Navigation, icon buttons |
| 24 | Mobile bottom bar, empty states (32) |

**Meaning map** (one icon per concept, used consistently):

| Concept | Icon | | Concept | Icon |
|---|---|---|---|---|
| Workflows | `workflow` | | Succeeded | `circle-check` |
| Services | `layout-grid` | | Failed | `circle-x` |
| History | `history` | | Paused / inactive | `circle-pause` |
| Settings | `sliders-horizontal` | | Needs attention | `triangle-alert` |
| Search | `search` | | Refresh | `refresh-cw` |
| New / add | `plus` | | Delete | `trash-2` |
| Back | `arrow-left` | | Chain arrow | `arrow-right` (16, `text-muted`) |

**Services** (monochrome glyphs): GitHub `git-branch`, Discord `message-square`,
Gmail `mail`, Notion / Drive `file-text`, RSS `rss`, Calendar `calendar`,
Timer `timer`, HTTP call `globe`. A new service must get a glyph before it ships.

**Naming rule.** Every icon that stands alone (no visible text next to it) has:

- a short accessible name (screen reader),
- a tooltip: **long press** on mobile, hover and keyboard focus on web. The name is
  the same text everywhere ("Actualiser", "Rechercher", "Discord").

A long press must never trigger the action: it only shows the name. A normal tap
does the action.

## 5. Layout

Spacing scale (4 px grid): 4 · 8 · 12 · 16 · 24 · 32. Radius: 6 for controls, cards
and inputs; 12 for dialogs and bottom sheets; full for counters. Borders are 1 px.

| | Web | Mobile |
|---|---|---|
| Structure | Left sidebar 240 (56, icons only, under 1024) + content | Top bar + content + bottom bar |
| Page margin | 24 | 16 |
| Max content width | 1280 | full width, 480 max on large screens |
| Row height | 48 | 64 to 72 |
| Touch / pointer target | 32 min (36 default) | 48 min |
| Breakpoints | 600 · 1024 · 1440 | |

## 6. Components

### Navigation

- **Web sidebar:** logo "Area" on top, then four items (icon 20 + label 14): Workflows,
  Services, Historique, Réglages. The active item has `accent-tint` background, a 3 px
  `accent` bar on its left and `text` colour. Under 1024 the sidebar shrinks to icons
  with tooltips.
- **Mobile bottom bar:** four tabs, **icon 24 + a one-word label 12**. The active tab
  has `link` colour for icon and label and a 2 px `accent` line at the top edge of the
  bar. At least 56 high plus the safe area. Long press shows the full name. Labels are
  kept for the ambiguous icons (Services, Réglages); do not remove the icons to save space.

### Logo

A small node mark followed by the wordmark: an open circle (8, 1.5 stroke in `text`),
a 1.5 line, a filled `accent` circle (9), then "Area" in Inter semibold (20). It sits at
the top of the web sidebar and above the sign-in form; the mobile tabs do not repeat it.
The blue dot is the one decorative use of `accent`.

### Page header

Title (20 semibold) on the left. On the right, **icon buttons** (36 web, 40 visible with
a 48 hit area on mobile): search, refresh. On web, the single blue primary button
("+ Nouveau workflow") sits here. No subtitle, no paragraph under the title.

### Tabs with counters

"Tous 4 · Actifs 3 · En échec 1": text 14, the counter in a pill (mono 12, `surface`
background, `border`). Selected tab: `text` colour, 2 px `accent` underline.
The counter is part of the accessible name ("En échec, 1").

### Workflow list

- **Web table:** columns Workflow · Chaîne · État · Dernière exécution · Actif. Header row
  in `text-muted` 12 on `surface`; rows 48 high separated by `border`; hover `surface-hover`.
  État = icon 16 + word ("Échec"); Chaîne = service glyphs joined by arrows; time in mono.
- **Mobile row:** `[status icon 20] [title 15 semibold / chain glyphs + mono time] [switch]`.
  No description, no text status: the icon shape tells the state (check, cross, pause) and
  the row's accessible name includes the word ("Issues GitHub critiques, échec, il y a 2 h").
  A paused workflow is shown in `text-muted`.
- Tapping the row opens the detail; the switch is a separate target with its own name
  ("Activer <workflow>").
- **Mobile list container:** the tab strip and the rows form one bordered group
  (1 px `border`, 6 radius): the strip on `surface`, the rows on `canvas`, thin dividers,
  no gap between rows and no separate card per row.

### Status

| State | Icon | Colour | Word (web, detail) |
|---|---|---|---|
| Succeeded | `circle-check` | `success` | Réussi |
| Failed | `circle-x` | `danger` | Échec |
| Paused | `circle-pause` | `text-muted` | En pause |
| Needs attention | `triangle-alert` | `warning` | À reconnecter |

The shapes differ, so the state survives without colour (WCAG 1.4.1).

### Services list

One row per service, identical on web and mobile: monochrome glyph (20), name, state
(status icon + word) and one secondary button: "Connecter" when not linked, "Reconnecter"
when access expired (`triangle-alert`), "Déconnecter" when linked. A service that is not
connected must be connectable from the client the person is on: web and mobile show the
same states and offer the same actions.

### Switch

Track 40×24 on web, 52×32 on mobile. On: `accent` track, white thumb. Off: `surface`
track, 2 px `border-control` outline, `text-muted` thumb. Always has a name.

### Buttons and inputs

| Element | Style |
|---|---|
| Primary | `button-primary` fill, white label, 6 radius. One per screen, for the main creation or sign-in action. |
| Secondary | `surface` fill, 1 px `border-control`, `text` label. |
| Danger | Secondary with `danger` outline and label (sign out, delete). |
| Icon button | Square, `surface`, 1 px `border`, 20 icon. Tooltip required. |
| Link | `link` colour, underlined on hover and focus. |
| Input | `canvas` fill, 1 px `border-control`, 6 radius, 36 high (48 mobile). Label above (13 medium). Focus: 2 px `accent` border. Error: `danger` border, icon and one short sentence below. |
| Focus ring (all controls) | 2 px `accent`, 2 px offset. Never removed. |

Labels are verbs of one or two words: "Se connecter", "Créer", "Enregistrer".

### Flow builder (web only)

IFTTT-style: the workflow reads **Si → Alors** as a vertical chain.

- Each step is a card with a 48 service tile (monochrome glyph on `surface`) and a
  two-word label ("Nouvel email", "Envoyer un message").
- Steps are joined by a 2 px `border` line; an `accent` outlined `plus` button adds a step.
- The condition is a fork with two branches marked by `circle-check` (oui) and `circle-x` (non).
- **Timer step:** a number and a unit selector (minutes, hours, days). Minutes must be
  available; the timer is not limited to whole hours.
- Clicking a step opens a side panel with its few fields; the canvas itself has no
  explanatory text.
- The mobile app shows the same chain **read-only** (service tiles joined by arrows).

### States and feedback

| State | Treatment |
|---|---|
| Loading | Skeleton rows in `surface` (no spinner on lists); spinner inside a button while it works |
| Empty | Icon 32 `text-muted` + one line + one action |
| Error | `triangle-alert` icon + one short sentence + "Réessayer"; never raw server text |
| Toast | One line, bottom (mobile) or top right (web), 4 s, announced to screen readers |
| Dialog | 12 radius, title + one sentence + two buttons; danger action on the right |

## 7. Copy rules (less text)

- Screen titles: one to three words. No subtitle under a title.
- List rows carry no sentence: name, icons, time.
- A button is a verb of one or two words. Icon buttons have no visible text.
- Helper text only when an input would otherwise be misunderstood, in one short line.
- Prefer numbers and relative times ("il y a 2 h") to phrases.
- Error: what happened (short) + what to do ("Réessayer").
- French and English strings have the same length budget; check both fit.

## 8. Motion

120 ms for hover and press, 200 ms for panels and pages, ease-out. Motion only shows a
change of state. With "reduce motion" on, transitions are replaced by instant changes.

## 9. Accessibility

- Contrast: see section 2. A palette change must be re-checked; the unit test on the
  tokens (web and Flutter) fails below 4.5:1 for text and 3:1 for controls.
- Targets: 48 dp mobile, 32 px minimum web. Spacing around adjacent targets.
- Names: every icon-only control, every switch, every service glyph has an accessible name.
- Focus: visible ring everywhere; logical order; the sidebar and tabs are keyboard operable.
- Status: shape + colour + accessible word.
- Text: scales with the system setting; wraps; no clipped content at 200 %.
- Language: the app language is set on the document / locale so screen readers use the right voice.

## 10. Dark theme

- Both themes use the same token names; only values change (section 2).
- Default: follow the system; the user can force Clair, Sombre or Système in Réglages.
- No pure black and no pure white in dark; depth is borders, not shadows.
- Test every screen in both themes before merging (screenshots in the pull request).

## 11. Implementation

**Web** (`web/src/styles/tokens.css`): one file of CSS variables, light by default,
`@media (prefers-color-scheme: dark)` and `[data-theme="dark"]` overrides. Components use
`var(--canvas)`, `var(--text)`, etc.; no raw hex outside this file.

```css
:root {
  --canvas: #ffffff; --surface: #f6f8fa; --border: #d0d7de; --border-control: #818b98;
  --text: #1f2328; --text-muted: #59636e; --link: #0969da; --accent: #0969da;
  --success: #1a7f37; --danger: #cf222e; --warning: #9a6700; --button-primary: #0969da;
}
:root[data-theme="dark"] {
  --canvas: #0d1117; --surface: #161b22; --border: #30363d; --border-control: #6e7681;
  --text: #e6edf3; --text-muted: #8b949e; --link: #4493f8; --accent: #1f6feb;
  --success: #3fb950; --danger: #f85149; --warning: #d29922; --button-primary: #1f6feb;
}
```

**Flutter** (`lib/core/theme/tokens.dart`, `area_theme.dart`): the same names in the
`AreaTokens` theme extension, one `light` and one `dark` constant, two `ThemeData` built
from them (`ThemeMode.system` by default). Screens read `context.tokens`; no `Color(0x…)`
outside the tokens file. The text theme switches to Inter / IBM Plex Mono (drop Newsreader).

**Flutter components.** Build small reusable widgets and keep them in `core/widgets/`
(`StatusIcon`, `ServiceGlyph`, `IconAction` (icon button with tooltip + semantics),
`CounterTab`, `AreaSwitch`). Make a widget `StatelessWidget` when it only displays what it
receives; use `StatefulWidget` only for local interaction state (a text controller, an
expanded flag).

**Flutter widgets to know.**

- `IconButton(tooltip: '…')` and `Tooltip(message: '…')`: on mobile the name appears on
  long press and is also the screen-reader label. This is how the "every icon has a name"
  rule is met without extra code.
- `Semantics` and `MergeSemantics`: give a whole row one accessible sentence
  ("Issues GitHub critiques, échec, il y a 2 h").
- `ThemeExtension<AreaTokens>` with `ThemeData`: the tokens, read with `context.tokens`.
- `SegmentedButton`: Clair / Sombre / Système in Réglages.
- `MediaQuery.disableAnimationsOf(context)`: the "reduce motion" setting.
- `ListView` builds only the rows on screen (plus a small margin). In widget tests a row
  below the fold does not exist until it is scrolled to: use a tall test window or
  `tester.scrollUntilVisible`.

## 12. Changes from the previous charter

| Before | Now |
|---|---|
| Paper background `#F7F4EE`, ochre accent | Neutral `canvas` / `surface`, blue `accent` (also the main action) |
| Newsreader serif headings | Inter only |
| Text-only bottom tabs, status badges with words | Icon bottom bar, status icons with distinct shapes |
| Cards with long descriptions | Dense rows: name, chain icons, time |
| Segmented / text buttons for most actions | Icon buttons with tooltips; text only for the main action |

## 13. Checklist for a new screen

- [ ] Uses only tokens; looks right in light and dark.
- [ ] One primary action at most; the rest are secondary or icon buttons.
- [ ] Every icon-only control has a name and a long-press / hover tooltip.
- [ ] No paragraph where an icon, a number or two words would do.
- [ ] Status shown with shape and colour; accessible name includes the word.
- [ ] Targets ≥ 48 dp (mobile); focus ring visible (web); text scales; fits in French and English.
- [ ] Loading, empty and error states exist.
