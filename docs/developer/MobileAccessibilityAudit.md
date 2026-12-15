# AREA mobile accessibility status (WCAG 2.2 AA)

This is the current state of the mobile accessibility work, kept honest: it
separates what has been **measured**, what has been **checked in the code**, and
what **still has to be done on a device**. The final audit report required for
the Final milestone must come from the last section, with the tool, the screens
and the findings.

## 1. Measured: colour contrast

Computed from the token values with the WCAG relative-luminance formula, and
guarded by `test/core/tokens_test.dart` (the test fails if any pair drops below
its threshold).

| Pair | Required | Light | Dark |
|---|---|---|---|
| Primary text on page | 4.5:1 | 16.93:1 | 16.20:1 |
| Primary text on card | 4.5:1 | 18.59:1 | 14.99:1 |
| Secondary text on page | 4.5:1 | 8.01:1 | 10.04:1 |
| Secondary text on card | 4.5:1 | 8.79:1 | 9.29:1 |
| Accent text (links, active tab) on page | 4.5:1 | 5.68:1 | 9.18:1 |
| Accent text on card | 4.5:1 | 6.24:1 | 8.50:1 |
| Button label on primary button | 4.5:1 | 16.93:1 | 16.20:1 |
| Success badge | 4.5:1 | 5.29:1 | 6.24:1 |
| Danger badge | 4.5:1 | 6.22:1 | 6.17:1 |
| Warning badge | 4.5:1 | 4.96:1 | 7.25:1 |
| Danger text on page | 4.5:1 | 6.86:1 | 7.67:1 |
| Danger text on card | 4.5:1 | 7.53:1 | 7.10:1 |
| Accent graphic (active tab indicator) on page | 3.0:1 | 3.21:1 | 7.92:1 |
| Input / switch outline on page | 3.0:1 | 3.67:1 | 5.13:1 |
| Input / switch outline on card | 3.0:1 | 4.03:1 | 4.75:1 |

The tinted indicator of the selected tab (accent graphic at reduced opacity) is
decorative: the selected tab is also shown by the filled icon, the accent-coloured
label and the heavier label weight.

## 2. Checked in the code (not yet verified with a screen reader)

| WCAG criterion | What the code does |
|---|---|
| 1.1.1 Non-text content | Decorative icons are excluded from the semantics tree; icon-only buttons have a tooltip, which is their accessible name |
| 1.3.1 Info and relationships | Screen and section titles are marked as headings. Each field's label shares one semantics node with the field (`LabeledField`), so it is read together |
| 1.3.2 Meaningful sequence | Linear layouts; reading order follows the visual order |
| 1.4.1 Use of colour | Every status carries an icon and a word (succeeded, failed, running, inactive, connected, needs renewal) |
| 1.4.3 Contrast (text) | See the table above |
| 1.4.4 Resize text | Sizes follow the system font scale. Rows use minimum heights and wrap; to be verified at 200 % |
| 1.4.10 Reflow | Single column, no horizontal scrolling; content is capped at 480 wide on large screens |
| 1.4.11 Non-text contrast | Input outlines and the "off" switch use the control-border token (3:1 or more) |
| 2.1.1 Keyboard | Standard Material controls; a hardware keyboard reaches every control (to be verified) |
| 2.4.2 Page titled | Each pushed screen has an app bar title |
| 2.4.6 Headings and labels | Descriptive labels; section headings |
| 2.5.1 Pointer gestures | Pull-to-refresh is duplicated by an explicit Refresh button; no path-based gestures |
| 2.5.8 Target size | All interactive elements are at least 48 dp (rows, buttons, tabs, switches, icon buttons) |
| 3.1.1 Language of page | The app language sets the locale, so a screen reader uses the right voice |
| 3.3.1 Error identification | Field errors are shown as text under the field. Request errors appear in a snackbar (a live region) and, for lists, in an inline notice with a retry button |
| 3.3.2 Labels or instructions | Visible labels above every field; the password rule is stated |
| 4.1.2 Name, role, value | Each workflow switch is named after its workflow ("Disable <name>"); rows are announced as buttons with a hint; busy buttons expose their loading state |
| 4.1.3 Status messages | Loading, error and empty states are live regions |

Automated check in the test suite: `test/features/app_flow_test.dart` runs
Flutter's `androidTapTargetGuideline` and `labeledTapTargetGuideline` on the
sign-in and workflow screens. These tests were written but could not be run in
the environment where this code was produced; run them with `flutter test`.

## 3. Still to do on a device (for the final report)

| Check | Tool | Notes |
|---|---|---|
| Read every main-flow screen with a screen reader, in French and English | TalkBack | Registration, sign-in, workflows, workflow detail, history, run detail, services, settings |
| Automated scan of each screen | Accessibility Scanner (Google) | Light and dark theme |
| Layout at 200 % font size and at the largest display size | System settings | Check clipped text, overlapping controls |
| Contrast of tinted surfaces (warning notice, error box) in both themes | Visual check + the table above | The web audit lists the same area as a manual review item |
| Focus order and visible focus with a hardware keyboard | Emulator + keyboard | |
| Reduced motion | Android "Remove animations" | The app has no decorative motion; confirm transitions |
| Orientation | Rotate | Layout should stay usable |

The report committed for the Final milestone must state what was measured, with
which tool, on which screens, what was fixed and what was left unfixed and why.

## Known limits

- OIDC and the system browser are not part of the app yet; their accessibility cannot be assessed before they exist.
- The app has not been run on a device by the author of this document: everything in section 3 is open.
