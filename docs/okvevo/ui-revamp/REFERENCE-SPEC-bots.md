# REFERENCE-SPEC — Bots (clean-room)

Own-words structural / interaction spec for OkVevo Bots surfaces, derived from Karan’s `references/bots/` screenshots plus shipped-app static inventory notes. **No reference colors, typeface names, icons, illustrations, copy text, class names, or source.** Spacing and sizes are CSS-px estimates at ~2× capture (frame ≈ **1237 × 811**). Builder maps these roles onto OkVevo-Web tokens.

**Sources used**
- Screenshots: roster + chat, chat + profile panel, create-bot dialog (four captures at 2474×1622 device).
- Static: Electron ASAR present; agent/bot UI chunk family present; create-bot avatar shape pack present; partial JS graph (heap-limited); fuses recorded.
- One additional reference image (different shell / landing layout) is **not** treated as the Bots product surface.

**Skipped**
- Runtime CDP / live measurement: app was already running (do not quit); Node CLI inspect fuse disabled; hung REA MCP abandoned per interrupt.
- Full feature-trace of group chat / DM / mention flows: not visible in the primary screenshot set; called out below as structure-only / needs review.

---

## 0. Global shell (Bots mode)

### Layout regions
| Region | Role | Width / size (CSS px) |
|---|---|---|
| App chrome | Traffic lights sit in the **left column** top (not over the chat). | Lights inset ≈ **12–14** from left/top |
| Left column | Bot / conversation **roster** | **≈ 280–320** (luminance edge ≈ 346; visual reading favors ~300) |
| Center column | Active **bot chat** (messages + composer) | Flex remainder; with profile closed ≈ **900–960** |
| Right column | **Bot profile** panel (optional) | **≈ 280–300** when open |
| Overlay | **Create-bot** dialog | Centered modal ≈ **420–480** wide |

### Spacing rhythm
- Column gutters / outer padding: **12–16**
- Roster row horizontal padding: **10–14**
- Roster row vertical padding: **8–10**; row height ≈ **56–64**
- Chat column horizontal inset for message stack: **24–40**
- Composer bottom inset: **12–16**; side inset matches chat column
- Profile panel section padding: **16–20**
- Modal padding: **20–24**

### Radii
| Surface | Radius (CSS px) |
|---|---|
| Roster selected row | **12–14** |
| Avatars (roster / header) | Circle **≈ 28–32** diameter (radius half) |
| Chat choice / structured card | **16–20** |
| Composer shell | Pill **20–28** (near-full capsule) |
| Icon buttons in composer | Circle **28–32** |
| Primary round action (voice / send) | Circle **36–40** |
| Profile panel container | **12–16** outer; inner controls **8–10** |
| Create-bot modal | **16–20** |
| Modal text field | **10–12** |
| Modal footer pills | **999** / full pill **20+** |
| Color swatches | Circle |

### Type scale (size / weight roles only)
| Role | Size (px) | Weight |
|---|---|---|
| Roster title | **14–15** | Semibold / medium |
| Roster preview line | **12–13** | Regular |
| Chat header title (center pill) | **14–15** | Medium |
| Timestamp divider | **11–12** | Regular |
| Bot / user message body | **14–15** | Regular; line-height ≈ **1.45–1.55** |
| Structured choice label | **14** | Regular |
| Profile bot name | **16–18** | Semibold |
| Profile section labels | **12–13** | Medium |
| Profile control values | **13–14** | Regular |
| Modal title | **16–18** | Semibold |
| Modal field placeholder | **14** | Regular |
| Modal footer actions | **13–14** | Medium |

### Elevation / overlay
- Create dialog: dimmed backdrop; modal floats above with soft shadow (depth only — no palette).
- Profile panel: docked, same plane as chat (no modal scrim).

### Motion (observed / inferred)
| Interaction | Timing | Easing feel |
|---|---|---|
| Open / close profile panel | **180–240 ms** | Ease-out width / opacity |
| Open create modal + backdrop | **160–220 ms** | Ease-out scale ≈ **0.96 → 1** + fade |
| Roster selection highlight | **80–120 ms** | Ease-out |
| Choice-row hover | **80–100 ms** | Ease-out |
| Streaming tokens (inferred) | Continuous; caret / trailing glyph | Linear / soft pulse **800–1200 ms** if present |
| Unread dot appear | Instant or **100 ms** fade | — |

Prefer `prefers-reduced-motion`: skip scale; keep fade ≤ **100 ms** or cut.

---

## 1. Bot roster (left column)

### Anatomy
1. **Top toolbar** (aligned with traffic lights): search control, create / add control (icon-only, ≈ **28–32** hit targets).
2. **Scrollable list** of bot / conversation rows.
3. **Footer**: account avatar (circle ≈ **28–32**) + “connect apps” style action cluster (compact icons + label).

### Row anatomy
- Leading **avatar** (circle or soft-squircle ≈ **28–32**).
- **Title** (one line, truncate).
- **Preview** (one line, truncate, lower contrast role).
- Optional **unread** indicator: small filled dot ≈ **6–8** on the trailing edge.
- **Selected** row: filled rounded rectangle behind the whole row; unselected rows are flat on the column.

### States
| State | Behavior |
|---|---|
| Empty roster | List area empty; create control still available (not shown in refs — assume centered empty hint). |
| Default | Rows at rest; preview visible. |
| Hover | Slight fill lift on row (**80–100 ms**). |
| Selected / active | Persistent fill; matches open chat. |
| Unread | Trailing dot; clears on open. |
| Focus (keyboard) | Visible focus ring on row / toolbar icons (≥ **2** px, **3:1** against adjacent). |

### Interaction
- Click row → loads that bot chat in center; selection moves.
- Search icon → filters or search field (exact UI not in refs).
- Add / plus → opens create-bot dialog (confirmed by create screenshot path).

---

## 2. Bot chat (center column)

### Anatomy
1. **Top bar**
   - Center: **identity pill** (avatar + name + disclosure chevron) — opens profile panel.
   - Trailing: secondary outline / ghost action (share-style), height ≈ **28–32**, radius pill.
2. **Message scroller**
   - Centered **timestamp** chips between groups.
   - Assistant blocks: left-aligned text; may attach a **structured choice card** below.
   - User blocks: not strongly evidenced in these frames; reserve right-aligned or distinct bubble treatment with same radii family (**16–20**).
3. **Composer** (bottom, full width of center column)
   - Leading: circular add / attach control.
   - Multiline field (single-line appearance at rest), generous horizontal padding **12–16**.
   - Trailing: voice affordance + primary circular action (≈ **36–40**).

### Structured choice card (in-thread)
- Container radius **16–20**; padding **12–16**.
- Prompt line, then vertical list of options.
- Each option: circular letter badge ≈ **22–24** + label; row gap **8–10**; hover fill.

### States
| State | Behavior |
|---|---|
| Empty / new bot chat | No messages; composer focused; optional onboarding choice card. |
| Typing (user) | Composer expands vertically up to ≈ **120–160** before internal scroll. |
| Streaming (assistant) | Tokens append in place; composer may disable send or swap to stop. |
| Tool running / done / failed | Not visible in refs — specify OkVevo tool-row recipe (compact status row; expand for IO). |
| Awaiting approval / denied | Not visible — map to OkVevo approval card stack; do not invent reference chrome. |
| Error | Inline message or toast; keep composer usable. |
| Loading history | Skeleton or spinner in scroller center. |

### Interaction / motion
- Identity pill click → profile panel slides in (**180–240 ms**).
- Choice click → submits as user turn; card may lock or highlight selection.
- Composer Enter sends (expected); Shift+Enter newline (industry default — mark assumed).

---

## 3. Bot profile panel (right column)

### Anatomy
1. **Header**: large avatar ≈ **48–64**, display name, close control (hit ≈ **28–32**).
2. **Segmented tabs** (two): underline / active marker on selected; height ≈ **36–40**.
3. **Body sections** (Activity tab observed):
   - Suggested actions (row with trailing chevron).
   - Status block (icon + label + state text).
   - Voice settings: stacked select rows (label left / value right).
4. Library tab: not detailed in refs — treat as alternate content list in the same padding.

### States
| State | Behavior |
|---|---|
| Closed | Center column uses full width beside roster. |
| Open | Center narrows; panel fixed width ≈ **280–300**. |
| Tab switch | Instant content swap or **120–160 ms** fade. |
| Asleep / idle status | Dimmed status glyph; no modal. |

### Interaction
- Close (X) or second click on identity pill → dismiss panel.
- Selects open native-style menus (motion per OS; keep panel static).

---

## 4. Create-bot dialog

### Anatomy
1. Backdrop dim over roster + chat.
2. Modal card (radius **16–20**):
   - Title row + close.
   - Large **preview avatar** (≈ **72–96**).
   - **Name field** (full modal content width, radius **10–12**, height ≈ **40–44**).
   - **Shape grid**: ≈ **3–4** columns, **12–16** cells; selected cell gets stroke ring **2** px.
   - **Color row(s)**: circular swatches ≈ **28–32**; selected = ring + optional scale **1.05**.
   - Footer: cancel (ghost/secondary pill) + create (primary pill); gap **8–12**; right-aligned.

### States
| State | Behavior |
|---|---|
| Open / empty name | Primary action **disabled** (reduced emphasis). |
| Name valid | Primary enabled. |
| Shape / color change | Preview updates immediately (≤ **100 ms**). |
| Submitting | Primary shows progress; inputs disabled. |
| Error | Inline under field or toast; keep modal open. |
| Cancel / Esc / X | Close **160–220 ms**; discard unsaved. |

---

## 5. Group chat

**Coverage:** Not shown in the primary screenshot set. Static inventory indicates multi-agent / team-line rendering exists in the shipped app.

### Spec for OkVevo (structure-only)
- Reuse **roster row** pattern; distinguish groups with a small stack-of-avatars (2–3 overlapping circles, **−6 to −8** overlap) instead of a single avatar.
- Center column: same composer; messages may show **speaker avatar + name** above each assistant turn.
- Header pill shows group name; profile panel becomes **member list** (avatar + name + role) rather than single-bot voice settings.
- States: empty group, member typing, multi-bot streaming (serialize or braid with clear speaker labels), tool/approval same as 1:1.

*Needs Karan’s review if group chrome should diverge further.*

---

## 6. Bot DMs

**Coverage:** Not visually isolated in refs; roster appears to mix 1:1 bot threads.

### Spec for OkVevo (structure-only)
- Same shell as bot chat; roster row = peer bot avatar + title + preview.
- No group member stack; profile panel = that bot’s profile (section 3).
- Unread dot identical to roster unread.
- Optional “DM” is a data distinction, not a separate layout.

---

## 7. Mentions

**Coverage:** No mention picker / highlighted mention screenshot in the set. Static invite / agent UI presence only.

### Spec for OkVevo (structure-only)
- In composer, typing a trigger token opens a **typeahead list** anchored above the composer (width ≈ composer inner width, max-height ≈ **240**, radius **12**, row height ≈ **40–44** with avatar + name).
- In messages, mentions render as medium-weight inline chips (padding **1×6–8**, radius **6–8**) — OkVevo styling, not reference styling.
- In group chat, mention inserts participant; in 1:1, may no-op or mention the single bot.
- Keyboard: arrows move, Enter selects, Esc closes (**80–120 ms**).

*Needs Karan’s review for exact trigger and scope.*

---

## 8. Cross-cutting states checklist (Bots)

| State | Where |
|---|---|
| Empty | Roster; new chat; group with no messages |
| Loading | History fetch; profile open |
| Typing | Composer |
| Streaming | Assistant message |
| Tool running / done / failed | In-thread status rows (OkVevo recipe) |
| Awaiting approval / denied | Approval card stack (OkVevo recipe) |
| Error | Inline / toast |
| Disabled | Create primary without name; composer while hard-blocked |

---

## 9. Mapping notes for the builder

1. Apply **OkVevo-Web** color, typeface, icon, and motion tokens — never reference look-alikes.
2. Keep OkVevo feature parity: roster, profile, create, group, DMs, mentions, screen pane, skills hub as already inventoried in-product.
3. Prefer shadow overrides / tokens; presentation only.
4. Treat luminance widths as ±**16–24** px tolerance; validate on Mac/Windows at 100% and 110% zoom.

---

## 10. Coverage record

| Area | Screenshots | Static inventory | Runtime |
|---|---|---|---|
| Bot roster | Yes | Yes (agent chunk family) | Skipped |
| Bot chat | Yes | Partial | Skipped |
| Bot profile panel | Yes | Partial | Skipped |
| Create-bot dialog | Yes | Yes (avatar editor / shape pack) | Skipped |
| Group chat | No | Indirect only | Skipped |
| Bot DMs | No (inferred from roster) | Indirect | Skipped |
| Mentions | No | Indirect | Skipped |

**Runtime skip reasons:** existing reference-app process left untouched; `EnableNodeCliInspectArguments` disabled on work-copy fuses; REA MCP discovery hung — finish-from-references ordered.
