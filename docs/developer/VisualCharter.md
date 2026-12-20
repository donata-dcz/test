# AREA visual charter

- **Scope:** web client and mobile client (Android first)
- **Status:** proposal, to replace `WebVisualCharter.md` and `MobileVisualCharter.md` once adopted
- **Reference mock-ups:** the "Piste B" boards (dark and light, mobile and web)

One charter, two clients. The same colours, icons, status vocabulary and
components are used everywhere, so a user who learns one client already knows
the other.

## 1. Principles

1. **Clear before pretty.** A screen must be understood in a few seconds, with
   little text. Icons and states carry the meaning; words confirm it.
2. **Never colour alone.** Every state (success, failure, paused) has an icon
   and a word, in addition to its colour.
3. **Flat and quiet.** One thin border, no shadows, no gradients, no
   decoration. The content (workflows, status, times) is the interface.
4. **Familiar.** The look follows the conventions developers already know
   from GitHub: tabs with counters, boxed lists, a green primary action, a
   blue accent.
5. **Both themes are first-class.** Light, dark and "follow the system" are
   designed and tested together, never one as an afterthought.
6. **Same on both clients.** Differences come only from the device (bottom bar
   on mobile, sidebar and table on the web).

## 2. Themes

| Setting | Behaviour |
|---------|-----------|
| System (default) | Follows the device or browser setting |
| Light | Always light |
| Dark | Always dark |

The choice is stored per client and applies at once, without a reload or a
restart. Every token below exists in both themes.

## 3. Colour

Components use the **roles**, never a raw hex value.

### 3.1 Tokens

| Role | Use | Dark | Light | CSS variable | Flutter field |
|------|-----|------|-------|--------------|---------------|
| Canvas | Page and list background | `#0D1117` | `#FFFFFF` | `--color-canvas` | `canvas` |
| Surface | Sidebar, bottom bar, tab strip, table header, inputs hover | `#161B22` | `#F6F8FA` | `--color-surface` | `surface` |
| Border | Separators, box outlines, counter pills | `#30363D` | `#D1D9E0` | `--color-border` | `border` |
| Control border | Outline of inputs, off switch, focus-less controls | `#6E7681` | `#818B98` | `--color-control-border` | `controlBorder` |
| Text | Titles, body | `#E6EDF3` | `#1F2328` | `--color-text` | `text` |
| Text muted | Secondary text, inactive icons, times | `#9198A1` | `#59636E` | `--color-text-muted` | `textMuted` |
| Accent | Active tab, on switch, links, focus ring | `#4493F8` | `#0969DA` | `--color-accent` | `accent` |
| Success | "Succeeded" | `#3FB950` | `#1A7F37` | `--color-success` | `success` |
| Danger | "Failed", errors | `#F85149` | `#CF222E` | `--color-danger` | `danger` |
| Warning | Attention, expired access | `#D29922` | `#9A6700` | `--color-warning` | `warning` |
| Action | Primary button background | `#238636` | `#1F883D` | `--color-action` | `action` |
| On action | Text on the primary button | `#FFFFFF` | `#FFFFFF` | `--color-on-action` | `onAction` |

### 3.2 Contrast (WCAG 2.2 AA)

Ratios computed from the values above. Text needs 4.5:1, graphics and control
outlines 3:1.

| Pair | Dark | Light | Need |
|------|------|-------|------|
| Text on canvas / surface | 16.0 / 14.6 | 15.8 / 14.8 | 4.5 |
| Text muted on canvas / surface | 6.5 / 5.9 | 6.1 / 5.7 | 4.5 |
| Accent on canvas / surface | 6.1 / 5.6 | 5.2 / 4.9 | 4.5 |
| Success on canvas / surface | 7.4 / 6.8 | 5.1 / 4.8 | 4.5 |
| Danger on canvas / surface | 5.6 / 5.2 | 5.4 / 5.0 | 4.5 |
| Warning on canvas / surface | 7.5 / 6.9 | 4.9 / 4.6 | 4.5 |
| On action on action | 4.6 | 4.5 | 4.5 |
| Text on border (counter pill) | 10.3 | 11.1 | 4.5 |
| Control border on canvas / surface | 4.1 / 3.8 | 3.5 / 3.2 | 3 |
| Switch thumb on accent | 6.1 | 5.2 | 3 |

### 3.3 Rules

- **Never** put muted text or accent text on the *border* colour (4.2:1 and
  3.9:1 in dark, below 4.5). Only the Text colour goes on it.
- The border colour is decorative (about 1.5:1). A control a user must find
  (input, switch) uses the **control border**.
- Every pair above is checked by a unit test in the Flutter project
  (`tokens_test.dart`) and by a script on the web, so a palette change cannot
  break contrast silently.
- Service pictograms are monochrome (text muted). No third-party brand logos.

## 4. Typography

System fonts only: nothing to download, instant rendering, and the same feel
as the platform.

| Use | Stack |
|-----|-------|
| Text | `-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif` (Flutter: platform default, Roboto on Android) |
| Code and values | `ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace` (Flutter: `monospace`) |

| Style | Size / line | Weight | Use |
|-------|-------------|--------|-----|
| Title | 24 / 32 | 600 | Page title |
| Item title | 16 / 22 | 600 | Workflow name (mobile) |
| Body | 14 / 20 on web, 16 / 24 on mobile | 400 | Paragraphs, inputs |
| Label | 14 / 20 | 600 | Buttons, tabs |
| Caption | 12 / 16 | 500 | Nav labels, counters |
| Mono | 12 to 13 | 400 | Times, run ids, addresses |

Rules: sentence case, no all-caps blocks, no text smaller than 12 px, text
must remain usable at 200 % zoom (web) and at the largest system font size
(mobile).

## 5. Space, shape, size

| Token | Value |
|-------|-------|
| Spacing scale | 4, 8, 12, 16, 24, 32 |
| Page margin | 16 on mobile, 36 on web (24 below 720 px) |
| Radius, controls, boxes and cards | 6 |
| Radius, pills (counters, switch) | full |
| Border | 1 px, Border colour |
| Shadow | none |
| Minimum touch target | 44 px on web, 48 px on mobile |
| Bottom bar | 64 px, plus the system inset |
| Web sidebar | 224 to 248 px; stacks above the content below 720 px |

## 6. Icons

One style: outlined, 24 px grid, 2 px stroke, round caps and joins. Size 24 in
navigation, 20 in buttons and tables, 16 in chains. They follow the text colour.
An icon that stands alone has an accessible name; a decorative one is hidden
from screen readers.

| Meaning | Flutter icon | Notes |
|---------|--------------|-------|
| Workflows | `Icons.account_tree_outlined` | Nav |
| Services | `Icons.apps_outlined` or `Icons.widgets_outlined` | Nav (four squares) |
| History | `Icons.history` | Nav |
| Settings | `Icons.tune` | Nav (sliders); label "Settings" in English, "Paramètres" in French |
| Succeeded | `Icons.check_circle_outline` | Status, success colour |
| Failed | `Icons.cancel_outlined` | Status, danger colour |
| Paused | `Icons.pause_circle_outline` | Status, muted colour |
| Chain step | `Icons.arrow_forward` (16 px) | Between service pictograms |
| Refresh | `Icons.refresh` | Header |
| Search | `Icons.search` | Header, input |
| New | `Icons.add` | Primary button |

Services are drawn as simple generic pictograms: mail, branch, chat bubble,
calendar, document, feed. Each service keeps the same pictogram on both
clients and in both themes.

## 7. Components

**Primary button.** Action background, On-action text, label 14 to 16 semibold,
height 44 (web) or 48 (mobile), radius 6, optional leading icon 20 px. One per
screen. Pressed: 10 % darker. Disabled: 40 % opacity, still readable.

**Secondary button and icon button.** Surface background, Border outline, Text
colour, radius 6. Icon buttons are 44 x 44 (web) or 48 x 48 (mobile), with an
accessible name.

**Tabs with counters.** A strip on the Surface colour, a 2 px accent underline
on the active tab, the count in a pill on the Border colour. Used to filter
(All, Active, Failed). They are toggle buttons, not links.

**List box (workflows).** Canvas background, 1 px Border, radius 6, rows
separated by 1 px Border. A row: status icon, name, chain of service
pictograms with the last run time, switch. The whole row opens the detail; the
switch is a separate target.

**Status.** Icon + word + colour, always together: Succeeded (success), Failed
(danger), Paused (muted). Used in rows, table cells and the run detail.

**Switch.** 40 x 24 pill. On: accent track, Canvas thumb. Off: Surface track
with a 2 px control-border outline and a control-border thumb. The touch target
is larger than the visible switch (56 x 48). It is a switch (`role="switch"`,
`aria-checked` on the web; `Switch` semantics on mobile) and its name states the
action ("Disable Daily digest").

**Input.** Canvas background, 1 px control border, radius 6, height 44 (web) or
48 (mobile). A visible label above it, or a hidden label for a search field.
Focus: 2 px accent ring. Error: danger border, icon and message below, never
colour alone.

**Bottom bar (mobile).** Surface background, 1 px top border, four tabs. Each
tab: 24 px icon above a 12 px label. Active: accent icon, label and a 2 px
accent bar on top; inactive: muted. A long press shows the full name in a
tooltip. Never more than five tabs.

**Sidebar (web).** Surface background, logo, four links of 44 px with a 20 px
icon and a label. The current page has a Border background, semibold text and a
4 px accent bar on its left edge (`aria-current="page"`).

**Table (web).** Header on Surface, 13 px semibold muted; rows 14 px with 14 px
vertical padding; columns: Workflow, Chain, Status, Last run, Active. Wide
tables scroll inside their box.

**Dialogs and sheets.** Canvas background, Border outline, radius 12, a title,
one sentence, then the actions: the primary on the right (web) or at the
bottom (mobile). A destructive action uses the danger colour for its text, not
for its background.

**Empty and error states.** One icon, one short sentence, one action ("Try
again"). Technical details go in a mono line the user can copy.

## 8. Layout

**Mobile.** Title row (title left, up to two icon buttons right), optional
filter tabs, the list, the bottom bar. One column, 16 px margins. Lists scroll;
the title and the bar stay.

**Web.** Sidebar on the left, content on the right: a page header with the
title and the primary button, a search field, then the filter tabs and the
table. Below 720 px the sidebar stacks above the content and the table scrolls.
The workflow builder is web only and follows this charter.

## 9. Motion

Colour and opacity changes take 120 ms, small movements 200 ms, both ease-out.
No bounce, no parallax. When the user asks to reduce motion (system setting),
all non-essential transitions are removed.

## 10. Writing

- Short labels, verbs for actions ("New workflow", "Reconnect"), nouns for
  places ("History").
- At most one explanatory sentence under a title; none if the screen is clear
  without it.
- Dates are relative when recent ("16 min ago") and absolute after a week.
- French and English are always both available; the layout must absorb the
  longer language without truncating meaning. Labels truncate with an ellipsis
  only after the tooltip or accessible name carries the full text.
- Vocabulary is shared: Workflow, Service, Action, REAction, Run, Active,
  Paused, Failed, Succeeded.

## 11. Accessibility checklist

Both clients meet WCAG 2.2 AA. Before a screen is merged:

- [ ] Text contrast 4.5:1, graphics and control outlines 3:1, in both themes.
- [ ] Every state has an icon and a word, not colour alone.
- [ ] Touch targets at least 44 px (web) or 48 px (mobile).
- [ ] Every control has an accessible name; icon-only buttons have a tooltip or
      label.
- [ ] Keyboard: all actions reachable, visible focus ring, no focus trap.
- [ ] Screen reader: headings, landmarks (web), `selected` and `checked` states
      announced, decorative icons hidden.
- [ ] Usable at 200 % zoom (web) and at the largest font size (mobile).
- [ ] Reduced motion respected.
- [ ] French and English both checked.

The accessibility audit report states what was measured, with which tool, on
which screens, what was fixed and what was left, and why.

## 12. Implementation

### 12.1 Web (CSS variables)

```css
:root,
:root[data-theme="light"] {
  --color-canvas: #ffffff;
  --color-surface: #f6f8fa;
  --color-border: #d1d9e0;
  --color-control-border: #818b98;
  --color-text: #1f2328;
  --color-text-muted: #59636e;
  --color-accent: #0969da;
  --color-success: #1a7f37;
  --color-danger: #cf222e;
  --color-warning: #9a6700;
  --color-action: #1f883d;
  --color-on-action: #ffffff;
}

:root[data-theme="dark"] {
  --color-canvas: #0d1117;
  --color-surface: #161b22;
  --color-border: #30363d;
  --color-control-border: #6e7681;
  --color-text: #e6edf3;
  --color-text-muted: #9198a1;
  --color-accent: #4493f8;
  --color-success: #3fb950;
  --color-danger: #f85149;
  --color-warning: #d29922;
  --color-action: #238636;
  --color-on-action: #ffffff;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    /* same values as the dark block above */
  }
}
```

The `data-theme` attribute is set from the stored choice; with "System" it is
absent and the media query decides.

### 12.2 Mobile (Flutter)

Replace the colour fields of `AreaTokens` (`lib/core/theme/tokens.dart`) and
keep the `ThemeExtension` mechanism, `context.tokens` and the contrast test:

```dart
static const light = AreaTokens(
  canvas: Color(0xFFFFFFFF),
  surface: Color(0xFFF6F8FA),
  border: Color(0xFFD1D9E0),
  controlBorder: Color(0xFF818B98),
  text: Color(0xFF1F2328),
  textMuted: Color(0xFF59636E),
  accent: Color(0xFF0969DA),
  success: Color(0xFF1A7F37),
  danger: Color(0xFFCF222E),
  warning: Color(0xFF9A6700),
  action: Color(0xFF1F883D),
  onAction: Color(0xFFFFFFFF),
);

static const dark = AreaTokens(
  canvas: Color(0xFF0D1117),
  surface: Color(0xFF161B22),
  border: Color(0xFF30363D),
  controlBorder: Color(0xFF6E7681),
  text: Color(0xFFE6EDF3),
  textMuted: Color(0xFF9198A1),
  accent: Color(0xFF4493F8),
  success: Color(0xFF3FB950),
  danger: Color(0xFFF85149),
  warning: Color(0xFFD29922),
  action: Color(0xFF238636),
  onAction: Color(0xFFFFFFFF),
);
```

`areaTheme` maps them to Material: `scaffoldBackgroundColor` = canvas,
`NavigationBar`/`AppBar` = surface, `FilledButton` = action / onAction,
`Switch` track = accent when on, `InputDecoration` border = controlBorder,
radii 6, fonts = platform default, `FontFeature` none. `themeMode` follows the
saved choice (System, Light, Dark).

## 13. Out of scope and open points

- OAuth connection flows are not shown yet (no OAuth for now). The Services
  screen shows the connection state only.
- The label of the fourth tab (Settings / Paramètres vs Réglages) must be
  chosen once and used on both clients and in the docs.
- Service pictograms are generic. Using official brand logos requires checking
  each provider's brand rules first.
- Charts, if added later, must follow the same tokens and not rely on colour
  alone.
