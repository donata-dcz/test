# Visual charter (web and mobile)

This charter replaces the previous one (warm paper, serif titles, ochre accent).
It is the reference for both clients: the React web client and the Flutter
mobile client share the same tokens, icons, patterns and wording rules.

**Reference prototype:** `AREA - prototype du nouveau design` (HTML). When the
prototype and this document disagree, this document wins and the prototype is
updated.

## 1. Why we changed

| Problem with the previous design | What we do instead |
|---|---|
| It looked generated: serif titles, warm beige, decorative accents | A sober, neutral interface close to the tools our users already know (GitHub, IFTTT) |
| Too much text; people do not read | Icons first, short labels, the name of an icon on demand |
| The workflow builder was hard to understand | A guided **If, then** flow: one choice per screen, one obvious next step |
| A developer-dashboard feel (dense tables) | Rows that tell the story of a workflow in one glance: icon chain, status, switch |

## 2. Principles

1. **Icons carry meaning, words confirm it.** Every service, state and action
   has one icon, used everywhere. Navigation on mobile is icons only.
2. **A name on demand.** Hovering or focusing an icon shows its name; on a
   touch screen, a long press shows the name and does **not** trigger the action.
3. **A workflow reads left to right.** A chain of service icons (`github → discord → notion`) is
   the identity of a workflow in lists, headers and history.
4. **One next step.** Each screen has one primary button. The builder never
   shows a second column of choices while a first choice is open.
5. **Plain words.** Verbs, no jargon (`Run` is shown as "Execution"), no
   marketing sentences, no "Welcome back".
6. **State is never colour alone.** Success, failure, pause: icon and word and colour.
7. **Light and dark are equal.** Both themes are designed and tested, on web and on mobile.

## 3. Colour

The same tokens exist in CSS (`web/src/styles/tokens.css`) and in Dart
(`AreaTokens`, `mobile/lib/core/theme/tokens.dart`). Components use the token
name, never the hex value.

| Token | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#ffffff` | `#0d1117` | Page and cards |
| `surface` | `#f6f8fa` | `#161b22` | Side bar, panels, table headers, tab bar |
| `hover` | `#eaeef2` | `#21262d` | Hover and pressed states |
| `border` | `#d0d7de` | `#30363d` | Separators, card borders |
| `control` | `#818b98` | `#6e7681` | Borders of inputs, switches and buttons (3:1 minimum) |
| `text` | `#1f2328` | `#e6edf3` | Body and titles |
| `muted` | `#59636e` | `#8b949e` | Secondary text, inactive icons |
| `accent` | `#0969da` | `#4493f8` | Links, focus ring, selected tab |
| `accent-fill` | `#0969da` | `#1f6feb` | Switch on, selected step border |
| `accent-tint` | `#ddf4ff` | `#0d2240` | Selected item background |
| `primary` (button) | `#1f883d` | `#238636` | The one main button per screen, white label |
| `success` / tint | `#1a7f37` / `#dafbe1` | `#3fb950` / `#12261e` | Succeeded |
| `danger` / tint | `#cf222e` / `#ffebe9` | `#f85149` / `#2d1214` | Failed, destructive action |
| `warning` / tint | `#9a6700` / `#fff8c5` | `#d29922` / `#272115` | Unsaved, expiring |

### Contrast (WCAG 2.2 AA), computed

| Pair | Light | Dark | Required |
|---|---:|---:|---:|
| `text` on `canvas` | 15.8 | 16.0 | 4.5 |
| `text` on `surface` | 14.8 | 14.6 | 4.5 |
| `muted` on `canvas` | 6.1 | 6.2 | 4.5 |
| `muted` on `surface` | 5.7 | 5.6 | 4.5 |
| `muted` on `hover` | 5.2 | 4.95 | 4.5 |
| `accent` text on `canvas` | 5.2 | 6.1 | 4.5 |
| `accent` text on `accent-tint` | 4.6 | 5.1 | 4.5 |
| white label on `primary` | 4.5 | 4.6 | 4.5 |
| `success` on its tint | 4.6 | 6.3 | 4.5 |
| `danger` on its tint | 4.7 | 5.2 | 4.5 |
| `warning` on its tint | 4.5 | 6.3 | 4.5 |
| `control` on `canvas` | 3.45 | 4.1 | 3 |
| `control` on `surface` | 3.2 | 3.8 | 3 |

Rules:

- Text never uses `control` or `border`: they are for shapes only.
- The primary button is green so that it is never confused with a link or a selection (blue).
- Contrast pairs are checked by a unit test on each side (`tokens_test.dart` on mobile).

## 4. Typography

| Role | Font | Size and weight |
|---|---|---|
| Interface | Inter, then the system font | 14 px / 20 px, 400 and 500; titles 600 |
| Page title | Inter | 20 px / 28 px, 600 (web); 20 px (mobile) |
| Small label (section) | Inter | 12 px, 600, capital letters, `muted` |
| Identifiers, numbers, times | IBM Plex Mono | 12 px |

No serif font. Fonts are bundled with the app (no download at run time).
Dates and durations follow the language (`il y a 16 min`, `3,4 s` in French).

## 5. Icons

- One family: **Lucide**, 24 px grid, 1.75 px stroke, rounded caps, drawn in `currentColor`.
- Sizes: 16 px in rows and chips, 20 px in navigation and buttons, 24 px in tiles and mobile navigation, 32 px in empty states.
- **Service tile:** a 44 px square, 8 px radius, `surface` fill, 1 px `border`, the service icon at 24 px. The same tile
  is used in the builder, the picker and the mobile structure view.
- One icon per concept, never reused for another meaning:

| Concept | Icon | | Concept | Icon |
|---|---|---|---|---|
| Workflows | `workflow` | | Succeeded | `circle-check` |
| Services | `layout-grid` | | Failed | `circle-x` |
| History | `history` | | Paused | `circle-pause` |
| Settings | `sliders-horizontal` | | Condition | `split` |
| New | `plus` | | Next step | `arrow-right` |
| Search | `search` | | Delete | `trash-2` |
| Refresh | `refresh-cw` | | Warning | `triangle-alert` |

- Services: GitHub `git-branch`, Google `mail` (email) / `hard-drive` (Drive) / `calendar`, Discord `message-square`, Notion `file-text`, RSS `rss`, Timer `timer`, web (JSON) `globe`.
- Every icon-only control has an accessible name and a tooltip with the same text.

## 6. Shape and spacing

| Element | Value |
|---|---|
| Spacing scale | 4, 8, 12, 16, 20, 24, 32 px |
| Radius | 6 px controls, 8 px cards and steps, 12 px dialogs, full for switches and pills |
| Borders | 1 px `border`; 1.5 px dashed `control` for "add" areas |
| Shadow | none, except on dialogs (a soft shadow) |
| Touch target | 44 px minimum on mobile (36 px minimum on web, 24 px with spacing for dense rows) |
| Content width | Web: 1280 px max, side bar 220 px. Mobile: single column, 16 px margins |
| Motion | 120 ms for switches and hovers; none when the system asks for reduced motion |

## 7. Navigation

**Web.** Side bar, 220 px, `surface` background: logo, then four entries (icon 20 px and label): Workflows, Services,
History, Settings. The current page has a 3 px `accent` bar on the left and the `accent-tint` background. Below 860 px the
side bar is replaced by the mobile bottom bar.

**Mobile.** Bottom bar with four icons (24 px), 56 px high.

- The current tab shows its label under the icon and an `accent` bar on top.
- The other tabs show the icon only; each has an accessible name and a long-press tooltip.
- The bar never contains more than four entries, and never a badge with text.

## 8. Screens

### 8.1 Workflows

- Header: title, then the main button `+ New workflow` (web) or the icons search and refresh (mobile).
- Tabs `All`, `Active`, `Failed`, each with a count pill.
- **Web:** a table: workflow, chain of service icons, status, last execution, switch. **Mobile:** rows with the same information on two lines.
- Status is icon and word on web; icon only on mobile, with an accessible name and a tooltip.
- Tapping a row opens the detail: switch, structure (vertical chain of tiles), last executions.
- Empty state: an icon, one sentence, the main button.

### 8.2 Workflow builder (web only)

The builder is a vertical **If, then** flow with a side panel.

1. **If**: a dashed block `+ Choose a trigger`. Opens the picker.
2. **Picker, step 1:** a dialog "If… which service?" with a grid of service tiles (icon above the name).
   Only services that offer an Action are shown.
3. **Picker, step 2:** the list of the service's events, one row each, with a back arrow and the service name in the header.
4. The chosen event becomes a **step block** (tile, event name, one-line summary). It is selected and the side panel opens.
5. **Then**: a dashed block `+ Add a reaction`, same picker with the services that offer a REAction.
6. **Condition:** a switch `Condition`, then one text field. It creates the two branches **Yes** and **No**, side by side,
   each with its own `+ Add a reaction`. Branches never merge.
7. **Side panel:** the fields of the selected step in the order of the catalogue, optional fields marked "(optional)", and under each
   text field the chips of the keys that earlier steps publish (`{{ trigger.title }}`). A click on a chip inserts it.
   Delete and move buttons are icons with a tooltip.
8. **Footer bar:** name of the workflow, `Active` switch, validity checks (trigger, reaction, fields, references), and the
   `Save` button, disabled until the workflow is valid.

Rules that come from the documentation (`docs/project/Areas.md`):

- One trigger, always first; at least one reaction overall; at most one condition, never nested; at most 50 steps.
- The catalogue is read from the server (`/about.json`), never written in the client.
- A reference can only point to a key published by a step that always runs before.
- The Timer asks for **minutes** (`every_minutes`) or for **a date, a time and a time zone**.
- A service that needs OAuth2 and is not connected is shown with a "Connect" state (see section 11); until connections exist, the
  tile is shown disabled with the text "Not available yet".

### 8.3 Services, History, Settings

- **Services:** a grid of service tiles, name, and state (Connected, Expired, Not needed). Services without an account show "No account needed".
- **History:** rows `status icon · #run · workflow name · time · duration`, filter `All / Failed`; detail with the list of nodes and the error message.
- **Settings:** profile, language (`FR` / `EN`), theme (`System`, `Light`, `Dark`), server address (mobile), sign out (confirmation).

## 9. Components

| Component | Rule |
|---|---|
| Primary button | Green, white label, 36 px high (44 px on mobile), one per screen |
| Secondary button | `surface` fill, `control` border |
| Icon button | 36 px square (44 px on mobile), tooltip, no label |
| Switch | 40 x 24 px, `accent-fill` when on, always named after its workflow |
| Input | 36 px high, `control` border, 2 px `accent` ring on focus, label above (never only a placeholder) |
| Chip | 12 px, `surface` fill, `border`, inserts a reference |
| Tab | Label and count pill, 2 px `accent` underline on the selected one |
| Toast | Dark pill at the bottom, 4 s, announced to screen readers |
| Dialog | 560 px max on web, a full-height sheet on mobile |

## 10. Wording

- Menu and button labels: one or two words, a verb for actions (`Save`, `Delete`).
- Errors say what to do: `Enter a number of minutes (1 or more)`.
- Technical terms stay in the interface only where users need them: `Trigger` is "If", `Reaction` is "Then".
- Every text exists in French and English, in both clients, on the whole path from registration to the first workflow.

## 11. Decisions of the team that this charter applies

| Decision | Effect on the design |
|---|---|
| No OAuth for now | No "Connect" flow is drawn. The Services screen reserves the slot for the state and the button |
| Timer in minutes, not only hours | The Timer form asks for a number of minutes, or a date, a time and a time zone |
| Discord must work on the web | The Discord tile uses the same states as other services; connection errors are shown on the tile |
| Icons in the navigation | Section 7 |
| Name on long press | Section 2 and the tooltip component below |
| Dark theme on mobile | Section 3, same tokens, tested separately |

## 12. Implementation

### Web

- Tokens in `web/src/styles/tokens.css`, dark values under `@media (prefers-color-scheme: dark)` and `:root[data-theme="dark"]`.
- A `Tooltip` component: opens on hover and keyboard focus, and on a 450 ms long press on touch (the press does not click).
- The builder reads the catalogue with `useCatalog()` and keeps its state in `builderReducer`.

### Flutter

**Stateless or stateful.** A widget is `StatelessWidget` when everything it shows comes from its parameters (a row, a tile,
a badge). It is `StatefulWidget` only when it owns something that changes over time and that nobody else needs: a text field
controller, a focus node, an animation, an open or closed state. Shared state (the lists, the session) lives in
`DataController` and `AreaApp`, not in widgets.

**Built-in widgets to use before adding a package:**

| Need | Widget |
|---|---|
| Name on long press | `Tooltip(triggerMode: TooltipTriggerMode.longPress)` around every icon-only button |
| Bottom bar with icons | `NavigationBar` with `NavigationDestination` (label shown for the selected one: `labelBehavior: onlyShowSelected`) |
| Tokens | `ThemeExtension<AreaTokens>` read with `Theme.of(context).extension<AreaTokens>()` |
| Dark theme | `ThemeData(brightness: Brightness.dark)` with the dark tokens, `themeMode` from the settings |
| Language and theme choice | `SegmentedButton` |
| Switch | `Switch.adaptive` inside `Semantics(label: ...)` |
| Lists | `ListView.separated`, `RefreshIndicator` |
| Time with minutes | `showTimePicker` with `alwaysUse24HourFormat: true` |
| Accessibility | `Semantics`, `MergeSemantics`, `ExcludeSemantics` for decorative icons |

**Packages to know (add only if needed):** `go_router` (navigation and deep links, for example the email confirmation link),
`flutter_secure_storage` (already used), `shared_preferences` (already used), `lucide_icons_flutter` (the icon family; check the
licence and the maintained version at install time), `intl` with generated ARB files if the `tr()` helper becomes too heavy.

## 13. Checklist before merging a screen

- [ ] Uses tokens only (no hex value in a component).
- [ ] Light and dark checked on web and on mobile.
- [ ] Every icon-only control has an accessible name and a tooltip.
- [ ] The state is readable without colour.
- [ ] Touch targets are large enough; keyboard order is logical.
- [ ] French and English strings exist.
- [ ] No text longer than needed.
