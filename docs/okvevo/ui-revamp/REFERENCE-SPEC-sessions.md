# REFERENCE-SPEC — Sessions (clean-room)

Product-surface target: normal chat sessions (sidebar + thread + composer).
Evidence basis: measured layout from reference screenshots under `references/sessions/` (device pixels ÷ 2 for Retina frames ≈ CSS px), plus static packaging notes. No runtime CDP capture. Numbers are approximate ±4–8 px unless marked measured.

**Sources used for structure**
- Primary frames: wide desktop empty/home chat and empty-session / environment-picker chat (≈1437×901 CSS).
- Supplemental frames in the same folder that do not match this product’s chrome were not used for anatomy.

**Static vs runtime**
- Static (packaging): work-copy Electron bundle confirmed; `app.asar` + secondary renderer archive present; fuse inspection observed Node CLI inspect arguments **disabled** (inspect flags not honored). Full JavaScript application-graph analysis was **not** completed (integrity mismatch on an unpacked native companion, then analysis hung and was aborted).
- Runtime: **skipped** — no debug instance was launched (inspect fuse disabled; finish ordered without hung waits).

---

## 1. App frame

| Region | Approx. size / behavior |
|---|---|
| Window (observed wide frame) | ≈1437×901 CSS |
| Chrome | Native traffic lights inset in the top-left of the left rail; no custom title text in the rail |
| Overall | Two columns: left session rail + main stage. Dark-only. Soft outer window radius (native). |

---

## 2. Session sidebar (left rail)

### Layout (measured)

| Token | Value |
|---|---|
| Rail width | **≈282 CSS px** (~19.6% of ≈1437-wide window) — measured divider peak |
| Main stage width | **≈1155 CSS px** (remainder) |
| Vertical structure | Top actions → optional mid empty/list → bottom account row |

### Anatomy

1. **Primary actions (top)**
   - One emphasized control for **new chat** (filled/soft surface, rounded ≈8–12 CSS, full rail width minus ~16–24 CSS horizontal padding).
   - Stack of icon+label rows: search, projects (or equivalent), artifacts, scheduled/automation, plugins, overflow/more.
   - Row height ≈ **32–36 CSS**; icon box ≈16–18 CSS; label ≈13–14 CSS / weight 400–500.
   - Vertical gap between rows ≈ **4–8 CSS**.

2. **Session list**
   - Section labels (e.g. pinned / recents): ≈11–12 CSS, weight 500–600, muted vs row titles; top margin ≈12–16 CSS.
   - **Folder / project groups**: collapsible; chevron + folder mark + title; children indented ≈16–20 CSS.
   - **Session row**: single-line title, truncate with ellipsis; optional trailing artifact/type mark ≈14–16 CSS.
   - Row height ≈ **28–32 CSS**; hover fills a soft rounded rect (radius ≈6–8) inset ≈8–12 CSS from rail edges.
   - Active row: same fill as hover or slightly stronger; optional leading status dot ≈6–8 CSS.

3. **Empty list state**
   - Centered in the list region: small decorative mark + short helper line (≈12–13 CSS).
   - Generous vertical empty space (list region mostly blank).

4. **Account footer (bottom)**
   - Sticky to rail bottom: avatar ≈28–32 CSS, name + plan meta ≈12–13 CSS, disclosure chevron.
   - Optional collapse control near footer or rail edge ≈28 CSS hit target.
   - Top hairline or spacing ≈8–12 CSS above footer.

### States

| State | Behavior |
|---|---|
| Default | Quiet list; section headers always visible when content exists |
| Hover row | Soft fill; cursor pointer |
| Active session | Persistent fill / indicator; title stays primary weight |
| Empty | Helper copy in mid-rail; actions remain |
| Collapsed rail | Not fully evidenced in primary frames — assume icon-only ≈48–64 CSS if product supports toggle |
| Loading | Not evidenced — assume skeleton rows or spinner in list region |

### Motion

- Row hover: ≈100–150 ms ease-out opacity/fill.
- Section expand/collapse: ≈150–220 ms ease-in-out height.
- New-chat navigation: instant route change; no full-page wipe.

---

## 3. Main stage — new chat / home (empty thread)

### Regions (top → bottom)

1. **Stage header** (height ≈40–48 CSS)
   - Left: session title (“new” state) ≈14–15 CSS / weight 500–600.
   - Right cluster: 2–3 icon buttons ≈28–32 CSS hit targets (artifacts/docs, code/tools, rail toggle) + optional “what’s new” text control ≈12–13 CSS.
   - Icons show **tooltip on hover** (compact dark tip, ≈8 CSS radius, ≈120–180 ms fade).

2. **Hero / greeting block** (vertically centered above composer when no messages)
   - Optional decorative mark ≈24–32 CSS.
   - Greeting line ≈ **28–36 CSS**, weight 500–600 (display emphasis; do not copy wording).
   - Optional short subline ≈14–15 CSS, muted.
   - Stack gap ≈8–12 CSS; sits optically above the vertical midpoint.

3. **Composer** (see §5) — centered in stage, not full-bleed.

4. **Meta row under composer** (height ≈28–32 CSS)
   - Left: project/folder picker (icon + label + chevron), gap ≈8–12 CSS between controls.
   - Right: model picker + effort/depth control + auto toggle; labels ≈12–13 CSS.
   - Horizontal inset matches composer width.

5. **Recent artifacts strip** (home only, when present)
   - Section label ≈13–14 CSS + trailing “view all” ≈12–13 CSS.
   - **3 cards** in a row; card width ≈ **220–260 CSS**; gap ≈12–16 CSS; radius ≈12–16 CSS.
   - Card anatomy: preview pane (≈120–140 CSS tall) + footer band (title ≈12–13 CSS, date ≈11–12 CSS muted).
   - Strip sits below meta row with ≈24–32 CSS top margin.

### Empty-session / environment variant

When the stage is a blank “new session” focused on connecting an environment (second primary frame):

- Center stack (≈420–520 CSS wide): environment dropdown (radius ≈8–10) + secondary action list (connect source / import session) as stacked rows inside a rounded panel (radius ≈8–10, row height ≈40–48).
- Composer docks to **bottom** of stage (not mid); pill-like field.
- Status/meta bar under composer mirrors §3.4 with computer + project + model + effort + auto.

---

## 4. Message list (active thread)

Primary screenshots are empty-home; message anatomy below is inferred from typical session chrome continuity and should be validated when a populated frame is available.

| Element | Spec |
|---|---|
| Column width | Content column ≈ **680–760 CSS** centered in stage, or left-aligned with ≈48–64 CSS padding from rail divider |
| User bubble | Right or full-width block; radius ≈12–16; padding ≈10–14; body ≈14–15 / 400 |
| Assistant block | Left/full width, no heavy bubble required; body ≈14–15 / 400; block gap ≈16–24 |
| Streaming | Caret or gentle pulse on trailing edge; partial markdown paints progressively |
| Thinking / interim | Collapsed single line or subtle activity label above tokens; ≈12–13 CSS muted |
| Error | Inline banner in column; radius ≈8; padding ≈10–12; does not replace composer |

### States

| State | Notes |
|---|---|
| Empty | Hero + composer (§3) |
| Typing (user) | Composer expanded; send affordance enables when non-empty |
| Streaming | Stop control replaces send; list autoscrolls unless user scrolled up |
| Complete | Send returns; optional follow-up chips (not evidenced) |
| Error | Retry affordance near failed assistant block |

---

## 5. Composer

### Anatomy

| Part | Spec |
|---|---|
| Width (home, centered) | ≈ **560–720 CSS** (visually ~½–⅔ of stage); bottom-docked variant ≈ stage width minus ≈48–64 CSS side padding |
| Min height | ≈ **52–64 CSS** single line; grows with content to ≈160–240 before internal scroll |
| Radius | **≈16–24 CSS** (home card); bottom dock may read more pill-like (**≈24–28**) |
| Padding | ≈12–16 CSS |
| Leading control | Attach / plus ≈28–32 hit target, bottom-leading inside field |
| Trailing controls | Voice / waveform and/or send; send becomes primary filled circle ≈28–32 when text present |
| Placeholder | ≈14–15 CSS, muted (do not reuse reference wording) |
| Focus | Soft ring or brighter border; ≈100–150 ms |

### States

| State | Behavior |
|---|---|
| Idle empty | Placeholder; send muted or hidden; mic visible |
| Typing | Placeholder gone; send active |
| Streaming | Stop square/icon; field may stay editable or lock per product — prefer lock of send path only |
| Drag-over attach | Dashed/emphasized border (assume; not evidenced) |
| Disabled | Reduced opacity ≈40–50%; no submit |

### Motion

- Height grow: ≈100–150 ms while typing multiline.
- Send → stop morph: ≈120–180 ms.
- Focus ring: ≈100 ms ease-out.

---

## 6. Tool-call rows

Not visible in the provided session screenshots. Spec for parity (structure only; OkVevo supplies visuals later):

| Part | Spec |
|---|---|
| Default | Single compact row: status mark + verb phrase + optional duration; height ≈28–32; radius ≈6–8 |
| Expanded | Reveals input/output panels below; mono for payloads; padding ≈10–12 |
| Grouping | Consecutive tools collapse to one summary row with count |
| Statuses | Running (indeterminate/spinner), Done, Failed (emphasis only on failure), Waiting approval, Denied |
| Motion | Expand/collapse ≈150–200 ms ease-in-out |

---

## 7. Permission / approval prompts

Not visible in provided screenshots. Required structural slots:

| Part | Spec |
|---|---|
| Container | Card over transcript or stacked above composer; radius ≈12–16; padding ≈16–20; max width ≈520–560 |
| Headline | Plain-language action ≈15–16 / 600 |
| Detail | Monospace command/target ≈12–13 |
| Risk line | Optional muted ≈12–13 |
| Actions | Row of buttons mapped 1:1 to allow-once / allow-session / always / deny; height ≈32–36; gap ≈8 |
| Queue | If multiple, stack with peek of next card (offset ≈6–8) |

---

## 8. Settings (entry from sessions chrome)

Not fully shown. From account footer disclosure pattern:

- Entry: account row opens menu or settings surface.
- Expect a separate settings window or full-stage panel with left category rail ≈200–240 CSS and form column.
- Controls: standard row height ≈36–40; section gaps ≈24–32.
- No runtime evidence of settings IA in this pass — mark **needs live validation**.

---

## 9. Type scale (roles only — no typeface names)

| Role | Size (CSS px) | Weight |
|---|---|---|
| Hero greeting | 28–36 | 500–600 |
| Stage title | 14–15 | 500–600 |
| Body / message | 14–15 | 400 |
| Sidebar row | 13–14 | 400–500 |
| Section label | 11–12 | 500–600 |
| Meta / footer | 12–13 | 400 |
| Placeholder | 14–15 | 400 |
| Card title | 12–13 | 500 |
| Card meta | 11–12 | 400 |

---

## 10. Spacing rhythm

| Step | CSS px |
|---|---|
| Micro | 4 |
| Tight | 8 |
| Default | 12 |
| Comfort | 16 |
| Section | 24 |
| Stage block | 32 |

Horizontal rail padding ≈12–16; stage content side inset ≈24–48 when centered.

---

## 11. Radii

| Surface | CSS px |
|---|---|
| Sidebar row hover | 6–8 |
| Action button (new chat) | 8–12 |
| Panels / environment card | 8–10 |
| Artifact cards | 12–16 |
| Composer (home) | 16–24 |
| Composer (bottom pill) | 24–28 |
| Approval card | 12–16 |
| Tooltips | 6–8 |
| Avatars | full circle |

---

## 12. Interaction flows

1. **New chat** — primary rail control → clears stage to hero/composer; rail selection none or “new”; focus moves to composer.
2. **Open session** — click row → stage shows transcript; title updates; composer bottom-sticky.
3. **Send** — submit → user block appears → streaming assistant → tool rows as needed → approval cards interrupt before side effects.
4. **Search** — rail search opens filter or palette (shortcut not measured).
5. **Artifacts** — rail or header entry → gallery/list; home shows recent strip shortcut.
6. **Account** — footer opens plan/settings/sign-out menu.

---

## 13. Motion summary

| Interaction | Duration | Easing |
|---|---|---|
| Hover fill / tooltip | 100–150 ms | ease-out |
| Expand/collapse (sections, tools) | 150–220 ms | ease-in-out |
| Composer morph (send/stop, height) | 120–180 ms | ease-out |
| Card stack (approvals) | 180–250 ms | ease-out |
| Reduced motion | Disable non-essential motion; keep state changes instant |

---

## 14. Coverage checklist

| Area | Screenshot structure | Static packaging | Runtime |
|---|---|---|---|
| Sidebar / session list | Yes | Partial (bundle only) | Skipped |
| New chat / home | Yes | Partial | Skipped |
| Composer | Yes | Partial | Skipped |
| Message streaming | Inferred (no populated frame) | No | Skipped |
| Tool-call rows | Structural placeholder only | No | Skipped |
| Permission / approval | Structural placeholder only | No | Skipped |
| Settings | Entry inferred only | No | Skipped |

---

## 15. Gaps / follow-ups

1. Populated transcript + streaming + tool + approval frames were not in `references/sessions/`; §§4, 6, 7 need confirmation from new captures or a future runtime pass if remote debugging becomes available.
2. JavaScript feature trace was not completed (ASAR integrity + hung analysis). Do not block OkVevo build on that — screenshot structure is enough for layout/rhythm.
3. Two files in `references/sessions/` appear to show different products’ chrome; they were excluded from this anatomy to avoid cross-contaminating the sessions pattern.
