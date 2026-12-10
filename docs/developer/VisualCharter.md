# AREA visual charter

## Authority and scope

This document is the visual standard for the AREA product. It applies to every
AREA client, including the web application and the Android application. New
screens, existing screens being redesigned, and shared states MUST follow this
charter.

The charter defines the shared identity and semantic design values. Web and
Flutter MUST implement those same roles with their native platform tools; they
do not need identical layouts or controls. Where existing code differs from
this standard, this document is the target and the implementation is brought
into alignment. A platform-specific exception is valid only when stated in the
relevant section below.

## Product identity

AREA is a practical workflow tool. Its interface is quiet, editorial, and
information-led: warm paper surfaces, near-black ink, a restrained ochre
accent, serif page headings, and compact sans-serif controls. Workflow names,
service connections, execution state, and actionable errors take priority over
decoration.

Authenticated screens MUST remain dense enough to scan and compare. Use clear
hierarchy, aligned content, concise labels, and restrained dividers. Do not use
marketing-style hero layouts, decorative illustrations, strong gradients,
glows, or a second accent palette in the product interface.

## Colour system

Use the semantic roles in this table throughout the product. A role MUST keep
the same value and meaning in both clients. Components MUST use semantic theme
values, not introduce local colour literals. The light and dark values are
equally authoritative.

| Semantic role | Light | Dark | Applied to |
|---|---|---|---|
| Page background | `#f7f4ee` | `#14130f` | Main screen canvas |
| Card surface | `#ffffff` | `#1d1b16` | Forms, tables, dialogs, framed content |
| Inverse panel | `#14130f` | `#0c0b09` | Inverse surfaces and emphasis panels |
| Primary text | `#14130f` | `#f3efe6` | Headings and primary content |
| Secondary text | `#4f4a41` | `#c4beb0` | Supporting copy, metadata, labels |
| Soft text | `#2e2b25` | `#ddd7ca` | Secondary emphasis |
| Text on primary action | `#ffffff` | `#14130f` | Text and icons on filled primary actions |
| Accent text | `#7a5c12` | `#d4b26a` | Links and text emphasis |
| Accent graphic | `#a88332` | `#c9a45c` | Active navigation and small graphic emphasis |
| Avatar surface | `#eae5d9` | `#2a2720` | Account avatars |
| Track surface | `#e8e3d7` | `#2e2b24` | Tracks and low-emphasis controls |
| Code surface | `#efeadf` | `#26241e` | Code and technical values |
| Success text / surface | `#2f6b4f` / `#e3eee7` | `#6fbf97` / `#1c3227` | Successful runs and confirmations |
| Danger text / surface | `#9b2c2c` / `#f6e6e3` | `#f08a82` / `#3a201d` | Errors and destructive actions |
| Warning text / surface | `#8a5a0b` / `#f5ead3` | `#e0b25c` / `#342916` | Warnings and attention states |
| Card border | `#dbd5c8` | `#38342c` | Card and popover boundaries |
| Hairline border | `#e9e4d9` | `#2f2c25` | Subtle separators |
| Navigation border | `#d6d0c3` | `#38342c` | Navigation boundaries |
| Field border | `#7a7468` | `#9a9487` | Form-control outlines |
| Divider | `#cfc9bc` | `#46423a` | Section separators |
| Backdrop | `rgb(15 14 11 / 55%)` | `rgb(15 14 11 / 55%)` | Modal and dialog overlays |

Error, success, and warning text must meet WCAG AA contrast against its surface.

## Typography

The product uses three type roles. Both clients MUST use the same typefaces
where the font files are available; fallback fonts are only for unavailable
families.

| Role | Typeface | Weight | Use |
|---|---|---|---|
| Editorial | Newsreader | 400, 500 | Page, dialog, and prominent section headings |
| Interface | Inter | 400, 500 | Body copy, controls, navigation, tables, labels |
| Technical | IBM Plex Mono | 400 | Identifiers, code, and machine-oriented values |

Web loads these families through Fontsource. Flutter MUST bundle the same
licensed font files before using them in production; a generic serif is not the
AREA heading typeface.

On small mobile screens, page headings MUST use the compact end of their role's
range and MUST wrap without clipping. Do not shrink body or control text below
the readable scale to fit a layout.

## Components and surfaces

| Element | Standard |
|---|---|
| Card | Card surface, 1px semantic border, 8px radius |
| Large framed surface | 10px radius, only where the component needs a larger frame |
| Input and control | 6px radius |
| Chip | 4px radius |
| Status badge | 5px radius |
| Dialog | 12px radius |
| Avatar | Circular |
| Primary action | Filled with primary-action colour and matching on-primary text |
| Secondary action | Bordered, with clear text or familiar icon |
| Destructive action | Danger colour and an explicit action label |

Cards MUST NOT be nested inside cards. Use a framed surface only for an
individual repeated item, dialog, or tool that needs a distinct boundary; page
sections remain unframed. Buttons, fields, menus, badges, tables, dialogs, and
navigation MUST retain stable dimensions while loading, validation, or status
content changes.

## Interaction and motion

- Every interactive control has default, hover where supported, focus, pressed,
  disabled, and loading states as applicable.
- Web focus uses a visible 2px outline with a 2px offset. Android preserves a
  visible focus state for keyboard and hardware-keyboard users.
- Interactive targets are at least 40px on web and 48dp on Android, with enough
  spacing to distinguish adjacent actions.
- Motion uses 140ms (fast), 220ms (base), or 360ms (slow) with the shared
  ease-out curve `cubic-bezier(0.22, 1, 0.36, 1)`. It communicates state,
  navigation, or feedback; it is not decoration.
- Both clients respect the operating system's reduced-motion preference.
  Web also disables view-transition motion when reduced motion is requested.

## Accessibility and content

Both clients target WCAG 2.2 AA. All controls MUST have accessible names,
visible selected and error states, and keyboard or assistive-technology
operation. Validation feedback is associated with its field; asynchronous
feedback is announced to assistive technology. Contrast is checked for both
themes and for hover, focus, tinted, and disabled states.

The whole main flow is available in French and English. User-facing text uses
the client's localisation system; strings are not hard-coded inside reusable
components. Dates, statuses, required fields, and errors use clear language
and do not rely on colour alone.

Web preserves its skip link, semantic landmarks, useful page titles, and
document language. Android provides equivalent screen-reader labels, traversal
order, page context, and touch-target sizing using Flutter semantics.

## Themes

The supported preferences are `light`, `dark`, and `system`. System mode follows
the operating system's colour-scheme preference. Explicit choices persist
between launches using browser storage on web and app preferences on Android.
Every component follows the resolved semantic theme; component-only dark
palettes are not allowed.
