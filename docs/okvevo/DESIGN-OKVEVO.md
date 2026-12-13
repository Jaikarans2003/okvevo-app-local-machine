# OkVevo desktop design contract (dark only)

Status: **draft for P2.** Sections 1–10 from the OkVevo-Web token report; sections 11–13 from `REFERENCE-SPEC-sessions.md`, `REFERENCE-SPEC-bots.md`, `BRIEF-DRAFT.md` and Karan's images (clean-room — no evidence folder). Anything marked **(review)** needs Karan's review.

Sources, in priority order:
1. Karan's references (`references/sessions/`, `references/bots/`, `BRIEF-DRAFT.md`): structure and polish.
2. OkVevo-Web (`Nia/OkVevo-Web`): every color, font, radius, shadow, spacing and motion value. Where the website and `brand/nia.json` differ, the website wins.
3. The design skills installed from OkVevo-Web's `skills-lock.json` (22 UI skills read; about 36 UI entries in the lock are not installed on this machine, so they could not be read).

Rules that hold everywhere:
- Dark only. No light theme, no theme switch.
- One typeface family: Ubuntu for UI, Ubuntu Mono for code, terminal output and command text. Only glyph-coverage fallbacks (color emoji, CJK) follow it.
- Colors, fonts, radii, shadows and durations come from the tokens below, never literals in components.
- Nothing may look like the upstream app: no upstream icons, fonts, colors or motion.

## 1. Color roles

The website is light by default with a `.dark` set (`OkVevo-Web/src/app/globals.css:69-102`). The desktop palette starts from that dark set and adds the roles a chat app needs. Hex values below are the website's HSL triplets converted exactly, except where marked derived.

### 1.1 Surfaces

| Role | Value | Source | Use |
|---|---|---|---|
| `surface-sunken` | `#262626` | `.dark --sidebar-background 0 0% 15%` (globals.css:94) | sidebar, bots roster |
| `surface-canvas` | `#2b2b2b` | `.dark --background 0 0% 17%` (:70); charcoal `#2b2b2b` (:17) | main window, chat thread |
| `surface-raised` | `#333333` | `.dark --card 0 0% 20%` (:72) | cards, tool rows, composer body |
| `surface-overlay` | `#383838` | `.dark --popover 0 0% 22%` (:74) | menus, popovers, dialogs, toasts |
| `surface-hover` | `#3d3d3d` | `.dark --muted 0 0% 24%` | row and button hover |
| `surface-selected` | `#424242` | `.dark --accent 0 0% 26%` | active session, selected menu item |
| `scrim` | `#000000` at 60% | website dialog scrim is black/80 (`dialog.tsx:24`); lightened for a dark UI (derived, review) | behind dialogs |

### 1.2 Text

| Role | Value | Source | Contrast (worst surface) |
|---|---|---|---|
| `text-primary` | `#e4ddd8` | `.dark --foreground 28 19% 87%` (:71); close to sand `#e3dcd6` | 7.48 on selected |
| `text-secondary` | `#bcb2a9` | `.dark --muted-foreground 28 12% 70%` (:81) | 4.82 on selected |
| `text-tertiary` | `#a8a09a` | derived (review): placeholder, timestamps, captions | 4.56 on overlay |
| `text-on-accent` | `#2b2b2b` | charcoal on orange, as the website's primary-foreground | 5.03 |

### 1.3 Accent and lines

| Role | Value | Source |
|---|---|---|
| `accent` | `#ff6d1f` | `--color-accent-orange` (globals.css:16) and `.dark --primary 21 100% 56%` (:76). Wins over `#ff6f20` in `brand/nia.json` and the landing CSS |
| `accent-hover` | `#ff8a4a` | derived lighter step (review) |
| `accent-subtle` | `#ff6d1f` at 14% | tinted backgrounds behind accent text or icons (derived, review) |
| `accent-warm` | `#ffd36a` | derived (review): intro splash wordmark gradient tip only — not a UI fill |
| `focus-ring` | `#ff6d1f` | `.dark --ring` (:88) |
| `selection` | `#ff6d1f` background, `#2b2b2b` text | `::selection` (globals.css:134-137) |
| `line-subtle` | `#474747` | `.dark --border 0 0% 28%`; decorative dividers only (no contrast minimum) |
| `line-control` | `#878079` | derived (review): outlines that identify a control (inputs, checkboxes, unselected toggles); 3:1 on every surface |
| `text-bright` | `#ffffff` | derived (review): intro splash secondary gradient tip only — not body text |

### 1.4 States

The website's state colors (olive, rust, ochre, teal in `globals.css:19-24`, used by `portal.css:62-64`) are tuned for light paper. On charcoal they fail contrast, so the desktop uses lighter steps of the same hues (derived, review):

| Role | Value | Website hue it lightens |
|---|---|---|
| `state-success` | `#8fb07a` | moss / olive `#5c6d4a` |
| `state-warning` | `#d6a645` | ochre `#c9962e` |
| `state-danger` | `#f08a72` | rust `#a8422f` |
| `state-info` | `#6fb0a6` | petrol / teal `#2c5a55` |

State color is never the only signal: every state also has an icon or a word.

### 1.5 Contrast pairs (checked by `scripts/okvevo/check_contrast.mjs`)

Kinds: `text` 4.5:1, `large` 3:1, `ui` 3:1 (control boundaries, icons, focus indicators).

```contrast
# primary and secondary text on every surface
#e4ddd8 #262626 text text-primary on sunken
#e4ddd8 #2b2b2b text text-primary on canvas
#e4ddd8 #333333 text text-primary on raised
#e4ddd8 #383838 text text-primary on overlay
#e4ddd8 #3d3d3d text text-primary on hover
#e4ddd8 #424242 text text-primary on selected
#bcb2a9 #262626 text text-secondary on sunken
#bcb2a9 #2b2b2b text text-secondary on canvas
#bcb2a9 #333333 text text-secondary on raised
#bcb2a9 #383838 text text-secondary on overlay
#bcb2a9 #424242 text text-secondary on selected
#a8a09a #2b2b2b text text-tertiary on canvas
#a8a09a #333333 text text-tertiary on raised
#a8a09a #383838 text text-tertiary on overlay
# accent
#2b2b2b #ff6d1f text text-on-accent on accent
#2b2b2b #ff8a4a text text-on-accent on accent-hover
#ff6d1f #2b2b2b text accent link on canvas
#ff6d1f #262626 ui accent on sunken
#ff6d1f #333333 ui accent on raised
#ff6d1f #383838 ui accent on overlay
#ff6d1f #424242 ui focus ring on selected
# control outlines
#878079 #2b2b2b ui line-control on canvas
#878079 #333333 ui line-control on raised
#878079 #383838 ui line-control on overlay
# states
#8fb07a #2b2b2b text state-success on canvas
#8fb07a #383838 text state-success on overlay
#d6a645 #2b2b2b text state-warning on canvas
#d6a645 #383838 text state-warning on overlay
#f08a72 #2b2b2b text state-danger on canvas
#f08a72 #333333 text state-danger on raised
#f08a72 #383838 text state-danger on overlay
#2b2b2b #f08a72 text text-on-accent on danger button
#6fb0a6 #2b2b2b text state-info on canvas
#6fb0a6 #383838 text state-info on overlay
```

## 2. Typography

Family: Ubuntu (400, 500, 700, plus italics where used) and Ubuntu Mono (400, 700), bundled locally with the Ubuntu Font Licence (P3.6). The website loads Ubuntu 300–700 through `next/font` (`OkVevo-Web/src/app/layout.tsx:7-13`). Its display serif and script faces are not used: the app is Ubuntu-only (Addendum 2 B). The website loads no mono face; Ubuntu Mono is the family's own.

Sizes are CSS px before the app's locked 110% zoom.

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `type-caption` | 11 / 14 | 500 | timestamps, counters, kbd hints |
| `type-kicker` | 11 / 14, uppercase, tracking 0.12em | 500 | section labels in sidebar and settings (website kicker: 12px, .12em, uppercase; `okvevo-landing.css:44`) |
| `type-label` | 12 / 16 | 500 | field labels, badges, tooltips |
| `type-ui` | 13 / 18 | 400; 500 for emphasis | menus, buttons, list rows |
| `type-body` | 14 / 22 | 400 | settings copy, tool output summaries |
| `type-chat` | 15 / 24 | 400 | message text (website body runs 17/1.6; one step smaller for dense reading) |
| `type-title` | 17 / 24 | 500 | pane and dialog titles |
| `type-heading` | 20 / 28 | 500 | page headings (settings, capabilities) |
| `type-display` | 26 / 32, tracking -0.02em | 500 | empty-state greeting |
| `type-mono` | 13 / 20 | 400 | code, terminal, command text |

Weights: only 400, 500 and 700 exist; 600 in a website recipe maps to 500. Numbers in tables and counters use tabular figures.

## 3. Radius

The website's base is `--radius: 1rem` with `-2px` and `-4px` steps (`globals.css:52`, `tailwind.config.js:145-148`), pills at 999px (`okvevo-landing.css:39`) and portal inputs at 14px (`portal.css:99`).

| Token | Value | Use |
|---|---|---|
| `radius-xs` | 6px | chips inside rows, kbd keys, inline code |
| `radius-sm` | 10px | menu items, small buttons, list rows |
| `radius-md` | 12px | buttons, inputs, tool rows (website `rounded-md`/`sm` steps) |
| `radius-lg` | 16px | cards, popovers, dialogs, composer (website `--radius`) |
| `radius-pill` | 999px | toggles, badges, segmented controls, avatar frames |

Use raw CSS variables for radius-sensitive surfaces (composer, bubbles): `--radius-scalar` scales every Tailwind `rounded-*` (progress.md repo rules).

## 4. Elevation

The website's shadows (`--shadow-premium 0 20px 80px rgba(43,43,43,.08)`, `--shadow-glass`, `globals.css:29-30`) are tuned for light paper and vanish on charcoal. On dark, elevation is a lighter surface step plus a 1px `line-subtle` border plus a deeper shadow (derived, review):

| Level | Surface | Shadow |
|---|---|---|
| 0 flat | canvas / sunken | none |
| 1 raised | `surface-raised` | none; border only |
| 2 overlay | `surface-overlay` | `0 8px 24px rgba(0,0,0,.35)` |
| 3 dialog | `surface-overlay` | `0 20px 60px rgba(0,0,0,.45)` |

No glass or backdrop blur on scrolling content (high-end-visual-design skill: blur costs frames on scrollers). Blur is allowed only on the dialog scrim (8px).

## 5. Spacing

4px base grid: 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48. The website's card padding is 24px (`card.tsx:26`) and its gutter 40px (`okvevo-landing.css:11`). App-specific widths (sidebar, thread column, composer) come from the reference specs (section 11).

## 6. Motion

Website signature easing: `cubic-bezier(0.16, 1, 0.3, 1)` (`globals.css:141, 659, 753`); ink-in `cubic-bezier(.3,.7,.2,1)` (`okvevo-landing.css:56`); dialogs 200ms (`dialog.tsx:41`).

| Token | Value | Use |
|---|---|---|
| `ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | every enter |
| `ease-move` | `cubic-bezier(0.3, 0.7, 0.2, 1)` | things that move or resize on screen |
| `ease-in` | `cubic-bezier(0.4, 0, 1, 1)` | exits |
| `dur-instant` | 0ms | hover paint-in |
| `dur-fast` | 120ms | hover return, press, tooltip |
| `dur-base` | 180ms | menus, popovers, row expand |
| `dur-slow` | 240ms | dialogs, panels, toasts |
| `dur-page` | 320ms | route or pane change |

Rules (emil-design-eng, review-animations, apple-design skills; DESIGN.md invariants):
- Hover paints instantly; only the return eases (`dur-fast`).
- Press: `scale(0.97)` while pressed, released with `ease-out`.
- Popovers and menus grow from their trigger (`transform-origin` at the trigger), from `scale(0.96)` and opacity 0. Never from `scale(0)`.
- Exits are about 70% of the enter duration.
- Animate only `transform` and `opacity`. No `transition: all`.
- Actions done 100+ times a day (sending a message, switching sessions) get no decorative motion.
- Reduced motion: transforms are removed, opacity fades stay at `dur-fast` or less.

## 7. Icons

The website uses lucide-react (`OkVevo-Web/components.json:13`). Lucide is an upstream icon set here and is banned (PROMPT §1 rule 4), so the app uses **Phosphor** (`@phosphor-icons/react`, MIT), decided in P4.1.

- Weight: regular. Bold only for tiny sizes where regular breaks up. No duotone or fill except for selected or active states (filled version of the same glyph).
- Sizes: 14 (inline with `type-ui`), 16 (rows, buttons), 18 (toolbar), 20 (empty states, dialogs).
- Color: `text-secondary` at rest, `text-primary` on hover or active, `accent` only for the one primary action or a live state.
- Icon-only buttons have an accessible name and a tooltip.

## 8. Focus, selection, scrollbars, tooltips

- **Focus:** 2px `focus-ring` outline with 2px offset, visible on keyboard focus only (`:focus-visible`). Never removed. Website: landing focus is a 2px outline at 2px offset (`okvevo-landing.css:31`).
- **Selection:** orange background, charcoal text (section 1.3).
- **Scrollbars:** overlay style. 10px hit area, 6px thumb, `text-primary` at 18% (30% on hover or drag), no track, fade out 800ms after scrolling stops. The website's 4px thumb at 5% white (`globals.css:1281-1297`) is too faint for an app.
- **Tooltips:** as the website (`tooltip.tsx:23`): accent background, `text-on-accent`, `type-label`, `radius-xs`, 6px × 8px padding. Open after 500ms, instantly when moving between triggers within 300ms. Enter from the trigger side, `scale(0.96)` → 1, `dur-fast`, `ease-out`. No native `title=` on buttons.

## 9. Toasts

The website has no toast library; its portal uses inline note strips with a colored left rule (`portal.css:57-64`). The app keeps its existing toast mechanism (behavior unchanged) and restyles it as that note strip: `surface-overlay`, elevation 2, `radius-md`, a 3px left rule in the state color, icon plus one line, an optional action button. Enter from the bottom edge, `dur-slow`, `ease-out`. (review)

## 10. Copy and identity

- Product name: OkVevo. No upstream product or company name, no `.hermes` path and no internal id in anything the user sees.
- Paths under the data folder display as `OkVevo data/…` (display-only mapping; PROMPT §5).

## 11. Layout

Widths and rhythms come from the two reference specs (±4–8 CSS px). Surfaces and type use the tokens in §§1–3. Traffic lights sit in the **left column** top, not over the chat.

### 11.1 Sessions shell (chat)

| Region | Size | Surface |
|---|---|---|
| Window (reference wide) | ≈1437×901 | `surface-canvas` |
| Session rail | **280** (spec ≈282) | `surface-sunken` |
| Main stage | remainder | `surface-canvas` |
| Collapsed rail (if supported) | 48–64 icon-only **(review)** | `surface-sunken` |

**Rail (top → bottom):** new-chat control (full width minus 16–24 padding, `radius-sm`) → icon+label action rows (height 32–36, gap 4–8, `type-ui`) → session list (section `type-kicker` / `type-label`, rows 28–32, hover `radius-xs` inset 8–12, active `surface-selected`) → sticky account footer (avatar 28–32, `type-label` meta).

**Stage — empty / new chat:** header 40–48 (`type-title` + 28–32 icon hits) → centered hero (`type-display` + optional `type-body` subline) → centered composer (§12.8) → meta row 28–32 under composer (project + model + effort + auto) → optional recent-artifacts strip (3 cards 220–260 wide, gap 12–16, `radius-lg`).

**Stage — active thread:** content column **720** preferred (spec 680–760), side inset 48–64 or centered; composer docks bottom with stage padding 24–48. Empty-session / environment variant: center stack 420–520 with environment picker + secondary action list; composer bottom-docked.

### 11.2 Bots shell

| Region | Size | Surface |
|---|---|---|
| Roster column | **300** (spec 280–320) | `surface-sunken` |
| Bot chat | flex remainder (≈900–960 when profile closed) | `surface-canvas` |
| Profile panel (optional) | **290** (spec 280–300) | `surface-raised` |
| Create-bot dialog | 420–480 wide | `surface-overlay`, elevation 3 |

Roster rows are taller than session rows (56–64) with avatar + title + preview + optional unread dot. Profile opens with `dur-slow` / `ease-out` width; create-bot uses scrim + `scale(0.96)→1` at `dur-slow`.

Group chat / bot DMs / mentions: **structure-only** in the bots spec (not in primary screenshots) — reuse roster/chat recipes; mentions use a typeahead above the composer (max-height 240, `radius-lg`, row 40–44). Marked **(review)**.

### 11.3 Settings

Entry from account footer. Separate settings surface with category rail **220** (spec 200–240) and form column; control rows 36–40; section gaps 24–32. IA validated against `FEATURE-INVENTORY.md` at P7 **(review)**.

## 12. Component recipes

All presentation components are new OkVevo overrides (`src/okvevo/overrides/`). Headless Radix only for behavior. Tokens only — no hard-coded colors/fonts.

| Component | Recipe |
|---|---|
| **Button primary** | `accent` fill, `text-on-accent`, `radius-md`, height 32–36, `type-ui` 500; press `scale(0.97)` |
| **Button secondary / ghost** | `surface-raised` or transparent + `line-control`; hover `surface-hover` |
| **Button danger** | `state-danger` fill or outline; never color-only |
| **Icon button** | 28–32 hit; tooltip §8; accessible name |
| **Input / textarea** | `surface-raised`, `line-control` 1px, `radius-md`, height 40–44; focus `focus-ring` |
| **Toggle / checkbox** | Track `radius-pill`; checked `accent`; 3:1 outline when off |
| **Segmented control** | `radius-pill` or underline tabs (profile); active `text-primary` + marker |
| **Menu / popover** | `surface-overlay`, elevation 2, `radius-lg`, grow from trigger `scale(0.96)`, `dur-base` |
| **Dialog** | elevation 3, `radius-lg`, padding 20–24, scrim 60%; enter `dur-slow` |
| **List row** | Sessions 28–32 / Bots 56–64; hover `surface-hover`; selected `surface-selected` |
| **Badge** | `radius-pill`, `type-label`; state badges use state colors + word/icon |
| **Avatar** | Circle; 28–32 rail, 48–64 profile, 72–96 create preview |
| **Composer** | Home: width 560–720, `radius-lg` 16–24, min-height 52–64, padding 12–16, `surface-raised`. Bottom dock: near-pill `radius-lg`–pill. Leading attach 28–32; trailing send circle 28–40 when text present. Mono never in the input. |
| **User bubble** | `surface-raised` or `accent-subtle`; `radius-lg`; padding 10–14; `type-chat` |
| **Assistant block** | No heavy bubble required; `type-chat` on canvas; block gap 16–24 |
| **Code / terminal** | `type-mono` on `surface-sunken`; `radius-sm`; copy keeps original bytes |
| **Empty** | `type-display` greeting + one `type-body` line + way forward (new chat / create bot) |
| **Loading** | Skeleton rows or spinner in list; honest copy; never blank forever |
| **Error** | Inline banner `radius-sm` / toast note strip §9; composer stays usable |

## 13. Tool-call and approval recipes

PROMPT §5: display mapping only; IPC and backend payloads stay byte-identical. Not fully evidenced in Karan's frames — recipes below are structural; polish **(review)** when after-screens exist.

### 13.1 Tool rows

| State | Presentation |
|---|---|
| Default / collapsed | One row: Phosphor status mark + verb (`type-ui`) + optional duration (`type-caption`); height 28–32; `radius-xs`; `surface-raised` |
| Running | Indeterminate spinner; no fake progress |
| Done | Quiet check; secondary text |
| Failed | `state-danger` mark + word; expand preferred |
| Waiting approval | Same row style; links visually to approval card |
| Denied | Muted + denial word |
| Expanded | IO panels below; **Ubuntu Mono** payloads; padding 10–12 |
| Grouped | Consecutive tools → one summary row with count; expand reveals children |
| Motion | Expand/collapse `dur-base`, `ease-move`; reduced motion → instant |

### 13.2 Approval and clarify cards

| Part | Spec |
|---|---|
| Container | Card over transcript or stacked above composer; max width 520–560; `radius-lg`; padding 16–20; elevation 2 |
| Headline | Plain-language action, `type-title` |
| Detail | Command/target in `type-mono` |
| Risk | Optional `type-label` muted |
| Actions | Allow once / allow session / always / deny — **same handlers and labels as today**; height 32–36; gap 8 |
| Clarify | Same card chrome; answer field uses input recipe; submit does not change IPC shape |
| Queue | Stack with peek offset 6–8; enter `dur-slow` |
| Expired | Muted card; actions disabled; history retained |

Display sanitizer (PROMPT §5) applies to visible paths and brand strings inside these cards; clipboard and payloads stay original.
