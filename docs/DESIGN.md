# DESIGN.md: Gachieve

Version 0.1 · 2026-11-05 · Companion to the PRD, schema v1 and API Spec v0.1

This document fixes how Gachieve looks, moves and behaves. It holds rules and values, not code. When code and this document disagree, this document wins until it is updated.

---

## 1. Design Direction

**Design read:** a fan-made achievement tracker (product UI, not a landing page) for Genshin Impact players on phone and desktop. The language is airy and calm: the page sits under an open sky (a bright morning sky with slowly drifting clouds in light mode, a night sky of twinkling stars in dark mode), panels are see-through so the sky shows through, sky blue is the one accent, shapes are soft and rounded, a quiet Anemo / Mondstadt feeling without official game art (the Primogem image, the logo and the footer scenery are the owner-approved exceptions). The sky is drawn with CSS gradients plus a living layer of stars and clouds (2.9), never with images, and it stands still under reduced motion.

| Dial | Value | Why |
| --- | --- | --- |
| Design variance | 4 | A tool people use daily; predictable layout beats surprise |
| Motion intensity | 4 | Motion only for feedback and state changes, plus the slow living sky behind everything |
| Visual density | 5 | 1,558 achievements need a compact list, but rows still breathe |

**Principles**

1. **The list is the product.** Every pixel above the list must earn its place.
2. **One accent, one radius system, one icon family.** Consistency is the brand.
3. **Feedback is instant.** A click changes the screen at once (optimistic), and a failure is explained, never silent.
4. **Content follows the language toggle; technical text stays English.** Buttons, errors and validation messages are English. Labels, descriptions, hints and tutorials follow ID / EN.
5. **Readable first.** Every text and control meets WCAG AA in both themes.

**Fan-site rules**

- Footer always shows: "Fan-made project. Not affiliated with HoYoverse.", the About text and links to the privacy policy (4.6), the tutorial hub (4.7) and the category index (4.8). See 4.9.
- No official game logos, character art, achievement icons or HoYoverse fonts. Visual flavor comes from color, shape and Phosphor icons only.
- **Owner-approved exceptions:** the Primogem currency image (`assets/img/primogem.webp`) marks rewards next to their numbers and is never used as decoration, a logo or a background (see 2.3). The logo (`logo-day.webp`, `logo-night.webp`, also in the favicon and the Apple touch icon) and the footer scenery (`footer-scene-day.webp`, `footer-scene-night.webp`) are artwork the owner approved for the brand and the footer only (PRD Decisions Log 73). One game screenshot (`assets/img/detect-example.webp`, UID blurred in the file) shows the achievement banner in the Auto-Detect guide, full width with `--radius-card`, a 1 px `--border` and a caption (PRD Decisions Log 80). One screen recording (`assets/img/select-achievements.mp4`) shows step 1 of the Bulk Mark JSON guide (4.2, PRD Decisions Log 81).

---

## 2. Design Tokens

All tokens are CSS variables defined once in `assets/css/app.css` (`:root` for light, `[data-theme="dark"]` for dark). There is no CSS framework; every component reads these variables.

Contrast figures are worst cases: the text on a see-through panel, composited over the lightest and the darkest point of that theme's sky.

### 2.1 Color: Light ("Day Sky", default)

| Token | Value | Use | Contrast |
| --- | --- | --- | --- |
| `--page-sky` | gradient `#BDE2FF` to `#F2F9FF` with four soft haze ellipses | The fixed sky layer behind the page; drifting clouds sit above it (2.9) | |
| `--cloud-back`, `--cloud-mid`, `--cloud-front` | `rgb(252 254 255 / 0.95)`, `rgb(222 236 248 / 0.9)`, `rgb(190 212 232 / 0.85)` | The three layers of each drifting cloud, bright top to cooler underside | decorative |
| `--bg` | `#E4F3FF` | Fallback under the sky | |
| `--surface` | `rgb(252 254 255 / 0.78)` | Rows, panels, sidebar, inputs | |
| `--surface-muted` | `rgb(226 240 251 / 0.82)` | Segmented tracks, hover fill, skeleton | |
| `--surface-solid` | `#FCFEFF` | Anything that floats: modals, sheets, menus, dropdowns, toasts, popups, the editor | |
| `--bar` | `rgb(240 248 255 / 0.97)` | Sticky bars that rows scroll under | |
| `--header-glass` | `rgb(244 250 255 / 0.62)` | The header, with its blur | |
| `--border` | `rgb(150 190 224 / 0.5)` | Dividers and container outlines (decorative) | |
| `--border-strong` | `#5D82A1` | Input, checkbox and toggle outlines | 3.4:1 |
| `--text` | `#0E2233` | Primary text | 13.6:1 |
| `--text-muted` | `#45607A` | Descriptions, secondary text | 5.5:1 |
| `--text-subtle` | `#4A667C` | Hints, placeholders, timestamps | 5.1:1 |
| `--accent` | `#0868A3` | Primary buttons, checked boxes, links, focus ring | 5.0:1, white text 5.9:1 |
| `--accent-strong` | `#075C8F` | Accent text on `--accent-soft`, pressed state | 6.0:1 |
| `--accent-soft` | `#DDF0FC` | Selected chip, active nav item, done-row tint | |
| `--sky` | `#38BDF8` | Decorative only: progress bar fill. Never text | |
| `--danger` | `#C2352B` | Errors, destructive actions | 4.6:1 |
| `--warning` | `#935104` | Lock warning, offline banner text | 5.1:1 |
| `--logo`, `--footer-scene` | day images (`logo-day.webp`, `footer-scene-day.webp`) | The logo and the footer scenery (4.9) | decorative |
| `--footer-base` | `#F2F6FE` | The footer ground under the scenery | |
| `--footer-name` | `--accent-strong` | Site name in the footer | |
| `--footer-line` | `rgb(140 176 228 / 0.7)` | Footer dividers | decorative |
| `--footer-sparkle`, `--footer-wave` | `#8DB2F2`, `rgb(150 196 252 / 0.6)` | Footer sparkles and corner waves | decorative |

### 2.2 Color: Dark ("Night Sky")

| Token | Value | Contrast |
| --- | --- | --- |
| `--page-sky` | gradient `#1B2A5C` to `#070D1F` with a faint glow at the top right; no painted stars, every star is a twinkling element (2.9) | |
| `--star` | `rgb(232 240 255)` | decorative |
| `--bg` | `#0B1430` | |
| `--surface` | `rgb(16 30 62 / 0.72)` | |
| `--surface-muted` | `rgb(34 54 100 / 0.55)` | |
| `--surface-solid` | `#101E3E` | |
| `--bar` | `rgb(11 20 48 / 0.97)` | |
| `--header-glass` | `rgb(11 20 48 / 0.55)` | |
| `--border` | `rgb(120 160 230 / 0.18)` | |
| `--border-strong` | `#6A8DC6` | 3.4:1 |
| `--text` | `#E8F0FF` | 9.9:1 |
| `--text-muted` | `#B4C4E0` | 6.4:1 |
| `--text-subtle` | `#9DB1D4` | 4.6:1 |
| `--accent` | `#5CC8FF` | 6.0:1; text on accent buttons uses `#062435` (8.5:1) |
| `--accent-strong` | `#9ADCFF` | 6.7:1 on `--accent-soft` |
| `--accent-soft` | `rgb(92 200 255 / 0.18)` | |
| `--sky` | `#5CC8FF` | |
| `--danger` | `#FF8A7F` | 5.0:1 |
| `--warning` | `#F2B45A` | 6.2:1 |
| `--logo`, `--footer-scene` | night images (`logo-night.webp`, `footer-scene-night.webp`) | |
| `--footer-base` | `#10285F` | |
| `--footer-name` | `--text` | |
| `--footer-line` | `rgb(120 160 230 / 0.4)` | |
| `--footer-sparkle`, `--footer-wave` | `#7FA8F2`, `rgb(44 86 178 / 0.7)` | |

### 2.3 Color rules

- **Sky blue is the only accent** (badge colors are the exception, 3.10). It is used the same way on every page, tracker and admin alike.
- **Done state uses the accent**, not green. A completed row gets an `--accent-soft` tint and a filled accent checkbox.
- **Semantic colors** (`--danger`, `--warning`) appear only for real states (error, destructive, lock, offline), never as decoration.
- **The Primogem image is the single documented exception** to the one-accent palette: `assets/img/primogem.webp`, 16 px in rows and 20 px in the progress summary, always decorative (`alt=""`) beside its number. The number uses `--text`. There is no gold color token, and gold is never used on buttons, borders or backgrounds.
- **No pure `#000` or `#fff`**, no glow, no neon, no gradient text, no purple. The owner-approved logo art (1) is the one exception: its own colors and glow stay as drawn. Contributor badges are the other: an Administrator picks their colors (3.10).
- **Shadows are tinted with the sky hue**, never black (see 2.6).
- **The night sky stays blue, never purple.** Its hue sits around navy so it does not drift into the purple-and-black default.
- **Glass is one surface only:** the header blurs what scrolls under it. Every other panel is see-through without blur, overlays are solid, and backdrops never blur (3.7).

### 2.4 Typography

**Poppins** for all interface text (weights 400, 500, 600, 700) and **JetBrains Mono** (400) only in the bulk mark JSON textarea. Both are self-hosted (`assets/css/fonts.css`, Latin and Latin Extended) with `font-display: swap`. All numbers use `font-variant-numeric: tabular-nums`.

| Token | Size / line height | Weight | Use |
| --- | --- | --- | --- |
| `display` | 30 / 36 | 700 | Overall progress percentage |
| `h1` | 24 / 32 | 600 | Page title (Studio pages, profile) |
| `h2` | 20 / 28 | 600 | Modal title, drawer title, section title |
| `h3` | 16 / 24 | 600 | Achievement name, category name |
| `body` | 15 / 24 | 400 | Default text, tutorial body |
| `small` | 14 / 20 | 400 | Descriptions, table cells (admin), inputs |
| `caption` | 12 / 16 | 500 | Version chip, timestamps, counters |
| `button` | 14 / 20 | 600 | All button labels |

- Body text max width 100 characters (`.ui-prose`: tutorial body, privacy page, descriptions in wide layouts).
- No uppercase tracking labels above sections. Headings alone are enough.
- Emphasis inside text uses Poppins 600, never another family.

### 2.5 Spacing, size and layout

- **Base unit 4 px.** Allowed steps: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- **Touch target** minimum 44 × 44 px for every interactive element on touch screens (checkbox hit area included).
- **Breakpoints:** `sm` 640, `md` 768, `lg` 1024, `xl` 1280.
- **Content width:** max 1280 px, centered, side padding 16 px (mobile) and 24 px (`md` and up).
- **Header height:** 56 px mobile, 64 px desktop.
- Full-height layouts use `min-height: 100dvh`, never `100vh`.

### 2.6 Radius and elevation

| Token | Value | Applies to |
| --- | --- | --- |
| `--radius-pill` | 9999 px | Buttons, chips, segmented toggles, search field, badges |
| `--radius-input` | 12 px | Inputs, selects, textareas, TinyMCE frame, checkboxes (6 px, see 3.3) |
| `--radius-card` | 16 px | Panels, list containers, sidebar, toasts, dropdown menus |
| `--radius-modal` | 24 px | Modals, drawers (inner edge), bottom sheets (top corners), SweetAlert2 popups |

This is the only radius system. No sharp corners anywhere except the 1 px dividers.

| Token | Value | Applies to |
| --- | --- | --- |
| `--shadow-sm` | `0 1px 2px rgb(10 116 180 / 0.06)` | Sticky header after scroll, hovered row |
| `--shadow-md` | `0 8px 24px rgb(10 116 180 / 0.10)` | Dropdowns, toasts |
| `--shadow-lg` | `0 24px 64px rgb(7 60 100 / 0.18)` | Modals, drawers, sheets |

In dark mode shadows switch to `rgb(0 0 0 / 0.35)` and containers rely more on `--border`.

### 2.7 Layers (z-index)

| Layer | Value |
| --- | --- |
| The fixed sky layers (painted gradient and the living sky), behind all content | -1 |
| Sticky progress summary, sticky filter bar, sticky table headers, sticky admin action bar, bottom navigation | 30 |
| Sticky header (with its account menu), drawer, bottom sheet, dropdown | 40 |
| Modal and its backdrop, card stack | 50 |
| SweetAlert2 container | 60 |

The header sits at 40, above the other sticky bars, so the account menu that opens from it covers the filter bar.

No other z-index values.

### 2.8 Motion tokens

| Token | Duration | GSAP ease | Use |
| --- | --- | --- | --- |
| `press` | 120 ms | `power2.out` | Button and checkbox press |
| `check` | 200 ms | `power2.out` (check pop: `back.out(2)`) | Checkbox fill and check pop, row tint |
| `enter` | 260 ms | `power3.out` | Modal, drawer, sheet in |
| `exit` | 180 ms | `power2.in` | Modal, drawer, sheet out |
| `count` | 600 ms | `power1.out` | Progress and Primogem numbers counting |
| `morph` | 360 ms | `power3.out` | Progress summary between its full and small form |

### 2.9 Living sky

A decorative layer behind every page, built by `assets/js/core/sky.js` and animated with CSS keyframes (only `opacity` and `transform`), so it costs no GSAP work.

- **Night:** 150 stars (75 under 768 px), every one twinkling from its peak opacity to 0 and back. Tempos are random per star: about 30% slow (7 to 14 s), 55% easy (2.5 to 5 s), 15% quick (0.9 to 1.8 s); about 12% are bright and larger. Random start offsets keep them out of step.
- **Day:** 4 clouds (2 under 768 px) from svg-clouds 1.0.1 (MIT), each with a random shape seed. Its own shape animation is off; each cloud drifts left to right on a linear loop of 80 to 150 s.
- Rebuilt on theme change and when the screen crosses 768 px. `aria-hidden`, no pointer events.
- **Reduced motion:** both animations are off; stars and clouds stay still.

---

## 3. Components

Every component exists once and is reused. Custom HTML ids and classes use the prefixes from PRD 9.3: `ui-` (shared), `trk-` (tracker), `adm-` (Studio).

### 3.1 Buttons

All button labels are English, at most 3 words, one line.

| Variant | Look | Use |
| --- | --- | --- |
| Primary | `--accent` fill, white text (dark: `#062435` text), pill | The single main action of a view: Apply, Submit for Review, Publish, Approve, Save |
| Secondary | `--surface` fill, `--border-strong` 1 px outline, `--text` | Other actions: Check, Bulk Mark, Cancel, Load more |
| Ghost | No fill, `--accent` text, `--surface-muted` on hover | Low-weight actions in rows and toolbars |
| Danger | `--danger` text, outline on hover; filled only inside confirmation popups | Reject, Delete (editor), Delete account, Force Unlock |
| Icon button | 40 px circle (44 px hit area), ghost style, `aria-label` required | Theme toggle, close, menu |

- Heights: 40 px default, 36 px compact (admin tables), 48 px for the main action in mobile sheets.
- States: hover (slightly darker fill), active (`scale 0.98`, `press`), focus-visible (ring, see 7), disabled (`--surface-muted` fill, `--text-subtle` text, no shadow, `not-allowed` cursor; `progress` while loading), loading (label replaced by an inline spinner of the same width so the button does not resize).
- One primary button per view. Two buttons with the same intent never appear together.

### 3.2 Inputs

- Label above the input (`small`, 500, `--text`), helper text below in `--text-subtle`, error text below in `--danger` with a Phosphor `warning-circle` icon. No placeholder-as-label.
- Height 44 px, `--radius-input`, `--surface` fill, `--border-strong` outline, focus ring on focus.
- **Search field:** pill, leading `magnifying-glass` icon, clear button when filled, `Ctrl/Cmd + K` and `/` focus it on desktop. Placeholder (ID): "Cari achievement, stage, atau deskripsi". Placeholder (EN): "Search achievements, stages or descriptions".
- **Select / dropdown:** native `<select>` styled like an input on mobile; custom dropdown menu (`--radius-card`, `--shadow-md`) on desktop only where native is not enough (version filter with many options).
- **Textarea:** same style, min 6 rows; the JSON tab of bulk mark uses JetBrains Mono 13 / 20.

### 3.3 Stage checkbox (the core control)

- A real `<input type="checkbox">` with a visible label, 22 px box, 6 px radius, inside a 44 px hit area.
- Unchecked: `--surface` fill, `--border-strong` outline. Checked: `--accent` fill, white check icon (Phosphor `check`, bold).
- Label shows the stage number and its reward: "Stage 1" plus Primogem icon plus the count (for example 5). Single-stage achievements show only the reward.
- **Cascade is visible:** checking stage 3 checks 1 and 2 in order with a 40 ms stagger; unchecking stage 1 unchecks 2 and 3 in reverse order.
- **Rollback:** if saving fails, the boxes return to their previous state, the row nudges horizontally (4 px, twice, 160 ms total) and a SweetAlert2 error toast explains why.

### 3.4 Achievement row

The list uses compact rows, not cards.

```
[ Name (h3)                              v6.7   Hidden ]   [ ☐ Stage 1 ◆ 5 ] [ ☐ Stage 2 ◆ 10 ] [ ☐ Stage 3 ◆ 20 ]
[ Description (small, muted), {param0} filled from progress ]                      [ How To Achieve ]
```

- **Left:** name, description (with `{param0}` replaced using the stage's progress target; stages sharing one description show every target on one line, for example "30 / 150 / 300"), version chip (`caption`, pill, `--surface-muted`), and a "Hidden" chip for hidden achievements.
- **Right (desktop) / below (mobile):** stage checkboxes in a row.
- **Stages with their own text:** when a stage title differs from the name (for example Zoo Tycoon stage 3), or the description text differs between stages beyond `{param0}`, the stages switch to a vertical list, each with its own description, and its own title when that differs.
- **Tutorial action:** ghost button "How To Achieve" with a `book-open` icon. When a tutorial exists the icon is filled in `--accent`; when none exists the button is still shown in `--text-subtle` and opens the default "not available yet" notice.
- **Done row:** every stage checked gives the row an `--accent-soft` tint and the name a small filled `seal-check` icon. No strike-through.
- Rows are grouped in one `--radius-card` container per category with 1 px `--border` dividers between rows (bottom border only, never top and bottom).
- Row min height 72 px desktop; padding 16 px.

### 3.5 Chips and segmented toggles

- **Filter chip** (Studio, All Tutorials, from 768 px): pill, 36 px high, `--surface` with outline; selected uses `--accent-soft` fill and `--accent-strong` text.
- **Segmented toggle:** pill track in `--surface-muted`, selected segment is `--surface` with `--shadow-sm`. Used for language (ID | EN), status filter (All | Done | On progress | Not done) and the bulk mark mode tabs, where one segment is always selected, and for the on/off filters (Has tutorial | Hidden), where each segment switches on and off by itself, so both, one or neither can be active.

### 3.6 Progress summary

One wide panel under the header, not three equal cards:

- Left: the overall percentage in `display`, a whole number with normal rounding (PRD Decisions Log 93), under it "1.204 / 1.558 achievement selesai" (`small`, muted).
- Middle: a thin 8 px progress bar (`--sky` fill on `--surface-muted`, pill).
- Right: Primogem icon plus "9.870 / 14.085 Primogem" (number in `h3`, tabular).
- Totals are computed from the loaded JSON (currently 1,923 achievements, 14,535 Primogems) and always follow the data. Every stage counts as one achievement, here, in the sidebar and in the category headings (PRD Decisions Log 86).
- Mobile: the three parts stack; the percentage and Primogems sit on one line above the bar.

**Narrowed view.** While a category is chosen or any filter control is active (status other than All, a version, Has tutorial, Hidden), the summary splits into two panels of the same shape:

- Left, titled "Semua achievement": the totals above, unchanged.
- Right: the same parts counted only over the achievements that match the chosen category and filters. Its title is "Hasil filter", the category name when only a category is chosen, or "Hasil filter di {kategori}" when both are.
- The percentage is stages done out of all stages in the matching set, so the status filter Done always shows 100%, while On progress and Not done include the stages already done of an achievement in progress.
- Search and sort never open or change the right panel.
- From 768 px the panels sit side by side, each stacked inside; below 768 px the right panel sits under the left one.
- With nothing narrowing the list, the summary is the single wide panel again and the left title is hidden.

**Small form** (PRD Decisions Log 87). Scrolled past, the summary sticks under the header as one line, 48 px tall, on `--bar` with `--shadow-sm`, layer 30, and morphs between the two forms (6).

- It changes once half of the height difference has scrolled away, found with an IntersectionObserver. The difference stays reserved under the bar, so the list never jumps.
- The percentage is 18 / 24; the count and Primogems are 14 / 20.
- One panel: percentage, count, bar and Primogems in a row from 768 px. On phones the bar is a 4 px line at the bottom edge and the words after the numbers are left out.
- Two panels: they join into one bar with a 1 px line between them, each with its title (cut with an ellipsis), percentage, count without its words and a 4 px line at the bottom edge. Primogems show from 1024 px and on phones. On phones only the narrowed panel shows, so the bar stays one line.
- On a screen at most 500 px high the header does not stick, so neither does the summary.

### 3.7 Modal, drawer and bottom sheet

| Container | Where | Size |
| --- | --- | --- |
| Modal | Desktop: tutorial, profile, confirmations not handled by SweetAlert2 | Max width 720 px, max height 85 dvh, internal scroll, `--radius-modal` |
| Drawer (right) | Desktop: bulk mark | Width 560 px, full height, left corners 24 px |
| Drawer (left) | Under 1024 px: categories | Screen width minus 56 px, at most 320 px, full height, right corners 24 px |
| Bottom sheet | Mobile: tutorial, filters, profile | Max height 92 dvh, top corners 24 px, drag handle, close button |
| Full screen | Mobile: bulk mark | 100 dvh, sticky header with close and the primary action at the bottom |

- Backdrop `rgb(10 21 32 / 0.45)` with no blur, because a full-screen blur made overlays stutter (the card stack in 3.15 is the exception); click on backdrop closes (except while saving).
- Focus moves into the container on open, is trapped while open and returns to the trigger on close. `Esc` closes.
- Page scroll is locked while open.

### 3.8 SweetAlert2 (all alerts, toasts and confirmations)

Every alert, toast, confirmation and prompt uses SweetAlert2, wrapped once in `assets/js/core/toast.js` (toasts) and `assets/js/core/modal.js` (confirmations), so no page calls SweetAlert2 directly.

- **Styling:** `buttonsStyling: false`; buttons get our Primary / Secondary / Danger classes via `customClass`. Popup uses `--surface`, `--text`, `--radius-modal`, `--shadow-lg`, Poppins. Toast uses `--radius-card`, `--shadow-md`. Both follow the active theme.
- **Animation:** SweetAlert2's default show / hide classes are replaced with our own opacity plus scale (0.96 to 1) using the `enter` / `exit` durations; disabled under reduced motion.
- **Icons:** SweetAlert2's built-in icons are replaced with Phosphor icons through `iconHtml` (`check-circle` accent, `warning-circle` danger, `warning` warning, `info` accent).
- **Toast:** top right on desktop, top center on mobile, 3,000 ms (errors and info 5,000 ms), pause on hover, max one visible (a new toast replaces the old).
- **Text:** toast and popup text is English when it is technical (errors) and follows ID / EN when it is content. Button labels are always English: OK, Cancel, Undo, Retry, Keep editing, Save and close, Leave without saving, Delete, Reject.

| Situation | Type | Example |
| --- | --- | --- |
| Progress save failed or offline | Error toast | "Could not save. Changes were reverted." |
| Bulk mark applied | Success toast with **Undo** button | "128 stage ditandai selesai" |
| Guest progress imported after sign-in | Success toast | "Progres dari browser ini sudah digabung ke akun Anda" |
| New badge earned | Popup with badge icon and title | "Badge baru: Trailblazer" |
| Lock expiring in 2 minutes | Popup with live countdown; Keep editing / Save and close | |
| Lock lost | Popup; Copy text / Reopen | "Your edit lock expired." On timeout it adds a blue info callout (3.9): the lock is released, the text is saved as a draft (or, if the last save failed, use Copy text), and Reopen locks it again if nobody else has opened it. |
| Bulk approve or reject: 31st tick | Info toast (`info` icon) | "Maksimal 30 tutorial dalam sekali proses, karena server hanya mengizinkan 30 persetujuan atau penolakan setiap 10 menit." |
| Bulk approve finished | Success toast, or error toast when any was not approved | "30 tutorial disetujui. 300 poin diberikan ke penulisnya." |
| Reject tutorial | Prompt with required textarea (1 to 1,000 chars); Reject / Cancel | |
| Bulk reject | Same prompt, title with the count, one reason for every selected version; then a success toast, or error toast when any was not rejected | "Tolak 12 tutorial?", then "12 tutorial ditolak" |
| Delete account, delete draft, force unlock, delete user | Danger confirmation; destructive button on the right | |

### 3.9 Skeleton, empty and banners

- **Skeleton:** rows with the same shape as achievement rows (two text bars plus three checkbox blocks) in `--surface-muted`, with a slow shimmer (1.6 s) that becomes static under reduced motion. Never a lone spinner for page loads.
- **Empty state:** large Phosphor icon (48 px, `--text-subtle`), one sentence and one action. Example: "Tidak ada achievement yang cocok dengan pencarian." plus **Clear filters**.
- **Banner:** full-width strip under the header, `--radius-card`, icon plus one sentence plus optional action. Used for the Guest notice ("Progres disimpan di browser ini. Masuk untuk menyimpannya ke akun.", dismissible, with no button of its own because sign-in lives in the header), offline ("Anda sedang offline. Perubahan belum tersimpan.") and the rejection reason in the editor.
- **Info callout** (`ui-banner-info`): the banner on `--accent-soft` with a Fill `info` icon in `--accent-strong`, text in `--text`, left aligned, padding 12 / 16, `role="note"`. Used inside popups to explain what just happened, for example the lock timeout (3.8).

### 3.10 Avatar, badges and account menu

- **Avatar:** 32 px circle with the Google photo; fallback is the first letter of `display_name` on `--accent-soft`.
- **Account on the tracker under 1024 px:** the header has no avatar or Google button; **Profile** in the bottom navigation (3.14) opens the account menu as a sheet, without its Studio item, or for a Guest a sheet with one sentence and Google's button (a `circle-notch` spinner while it loads, or a message when it cannot load; PRD Decisions Log 84).
- **Account menu** (dropdown on desktop, sheet on mobile): display name with the user's own email under it as a `caption` label in `--text-muted`, top badge, then Profile, My Points (Contributor), Studio (Contributor and Administrator, `pencil-ruler` icon), Settings (Administrator, `gear-six` icon), Sign out.
- **Names in messages:** a toast or popup that names a person shows "Name (email)" when the viewer may see that email (their own, or any user for an Administrator), and the name alone otherwise (PRD Decisions Log 57).
- **Contributor badges** (PRD Decisions Log 95): a Phosphor icon (regular weight) and the title inside a pill. Icon, color and an optional gradient with its angle come from Points Settings; colors are free, the one place where they may leave the palette. The title is `--badge-ink` or `--badge-paper`, whichever reads better, always at least 4.5:1 over the whole background. Same look in both themes.
  - Default pill: 28 px high, icon 16 px, title 12 / 16 weight 600. Used in the account menu, My Points and Points Settings.
  - Small pill beside a name (tutorial credit, All Tutorials, Users): 20 px high, icon 16 px.
  - New badge popup: the icon at 48 px on a 96 px circle with the badge's background.
  - The writer agent's title is a plain chip (`ui-meta-chip`).
- **Defaults**, each one plain color:

| Badge | Icon | Color |
| --- | --- | --- |
| Wayfinder | `compass` | `#BAE6FD` |
| Trailblazer | `path` | `#7DD3FC` |
| Seasoned Guide | `map-trifold` | `#38BDF8` |
| Master Cartographer | `globe-hemisphere-west` | `#0369A1` |
| Legend of Teyvat | `crown-simple` | `#075985` |
| A new badge | `medal` | `#BAE6FD` (`--badge-default`) |

### 3.11 Icons

- **Phosphor Icons** 2.1.1 (self-hosted web font with only the icons in use, PRD Decisions Log 85), one family only. Regular weight by default, Fill weight only for "on" states (checked tutorial icon, done seal, active nav item).
- Sizes 16, 20, 24 and 48 px. Icon-only buttons always have `aria-label`.
- No hand-drawn SVG icons and no emoji in the interface.

### 3.12 Tooltip

- tippy.js through `core/tooltip.js`, theme `ui`: `--surface-solid`, 1 px `--border`, `--radius-input`, `--shadow-md`, padding 8 / 12, `small` text in `--text`, max width 280 px, no arrow, no animation, layer `--z-overlay`.
- Opens on hover and keyboard focus after 200 ms, and on a 400 ms hold on touch. The target gets `tabindex="0"` when it is not focusable, and tippy links it with `aria-describedby`.
- Plain text only, following the ID / EN toggle. A tooltip explains; it never holds the only copy of something the user needs to act.
- Used on the editor's "Locked by you" status (cursor `help`).

### 3.13 Pagination

- `« ‹ 1 ... 5 6 7 ... n › »`, centered under the list, 24 px above it: first page (`caret-double-left`), previous (`caret-left`), the first and last page numbers plus two on each side of the current one with `...` for the gaps, next (`caret-right`), last (`caret-double-right`). Icon steps carry `aria-label` "First page", "Previous page", "Next page", "Last page"; the nav is labelled "Pagination".
- Each item is a 36 px pill (44 px tall hit area), `small` text in `--text`, `--surface-muted` on hover. The current page uses `--accent-soft` with `--accent-strong` text, weight 600 and `aria-current="page"`. Steps that lead nowhere (first and previous on page 1, next and last on the last page) stay in place in `--text-subtle` so nothing shifts.
- Below 480 px the numbers and gaps hide and "7 / 20" (`small`, 600, tabular) sits between the steps, which grow to 44 px.
- Public pages render it on the server as links (`includes/views/public-pagination.php`); Studio tables build the same markup with buttons (`studio/ui.js`). Nothing renders for a single page.

### 3.14 Bottom navigation (tracker, under 1024 px)

- A fixed bar at the bottom of the tracker, 64 px tall (48 px with icon and name on one line when the screen is at most 500 px high), `--bar` with a 1 px `--border` top line, layer 30. The page keeps the same space free at its end, so the footer is never covered.
- Items, each a 24 px icon over its name (`caption`), equal widths up to 160 px, names in English in both languages: **Home** (`house`), **Category** (`squares-four`), **Studio** (`pencil-ruler`, Contributor and Administrator only), **Profile** (`user-circle`).
- Home shows all categories, clears the search and goes to the top; filters stay. Category opens the category drawer (4.1). Studio opens `/studio`. Profile opens the account sheet (3.10).
- Text is `--text-muted`; the current item uses `--accent-strong`, weight 600 and a Fill icon: Home while all categories show, Category while one is chosen.

### 3.15 Card stack

- `core/stack-cards.js`: cards that must be answered first, centered over the whole page, 440 px wide, `--surface-solid`, 1 px `--border`, `--radius-modal`, `--shadow-lg`, padding 24, layer 50. The backdrop is `--backdrop` with a 12 px blur (owner decision, PRD Decisions Log 79; the only blurred backdrop). A click on it does nothing.
- The oldest card is in front and is the only one that can be used; up to two more peek out 8 px each above it at 96% and 92% size. From two cards on, a pill above the stack gives the count.
- The card itself takes the focus, not a button, so a key pressed by accident answers nothing. Focus stays inside and returns when the last card is gone. `Esc` dismisses the front card.
- Used by detection (PRD Decisions Log 78): `seal-question` Fill icon with "Kemungkinan achievement baru", the name (20/28, 600), description, category and Primogem, or radio options when several fit, then **Dismiss** (ghost) and **Confirm** (primary). Dismissing a new card shows a toast that it is kept in the history.
- **Detection history:** a modal with a segmented toggle (3.5), **Deteksi** | **Sesi monitor** ("Detections" | "Monitor sessions"), and one line saying whether the list belongs to the account or this browser (PRD Decisions Log 79, 83).
  - Deteksi: one row per detection, newest first: name, date and time, and a status, `seal-check` Fill "Sudah ditandai selesai" in `--accent-strong` or `seal-question` "Belum dikonfirmasi" in `--text-muted`. A row opens its card over the modal, with a close button; when it is done, Dismiss and Confirm are disabled.
  - Sesi monitor: one row per session, newest first: start and end ("24 Des 2026 19.30 - 21.05"), the duration under it, and at the right (at most half the width) why it stopped, `stop-circle` for a manual stop and `warning-circle` for anything else, in `--text-muted`; a running one shows `scan` Fill "Sedang berjalan" in `--accent-strong`.
  - The account's list loads each time the modal opens (a skeleton row while there is nothing to show yet). Warning banners (3.9) say when it could not load and how many entries are not saved to the account yet.
- **Stop toast:** info toast "Deteksi berhenti. {alasan}.", for example "Deteksi berhenti. Dihentikan manual."

### 3.16 Image viewer

- `core/image-viewer.js` with PhotoSwipe (PRD Decisions Log 89): the images of a tutorial body show the `zoom-in` cursor, take focus as buttons ("Enlarge image: {alt}") and open full screen on layer 50, above the tutorial modal.
- Dark in both themes: `--viewer-bg` (`rgb(10 21 32 / 0.97)`), text and icons `--viewer-text` (`#E8F0FF`), controls on `--viewer-control` (`rgb(10 21 32 / 0.6)`) so they stay readable over a bright image.
- Controls: 44 px round buttons, Zoom (`magnifying-glass-plus`, `magnifying-glass-minus` while zoomed) and Close (`x`) at the top right, Previous and Next (`caret-left`, `caret-right`) at the sides, and "1 / 3" at the top left. With one image the count and the arrows are left out; on touch screens the arrows are hidden and a swipe changes the image.
- The wheel zooms toward the pointer; click or double tap zooms in and out; a click beside the image, a vertical drag, Close or `Esc` closes it. Focus stays inside and returns to the image that opened it. Arrow keys change the image.

---

## 4. Page Layouts

### 4.1 Tracker (`index.php`)

Numbers in the sketches below are examples only.

**Desktop (≥ 1024 px)**

```
┌ Header 64 px (sticky) ─────────────────────────────────────────────────────────────┐
│ Gachieve                  [ Search ............................. ]  Bulk Mark  ID|EN ◐ (avatar) │
├────────────────────────────────────────────────────────────────────────────────────┤
│ [Guest banner, if Guest]                                                            │
│ [ 77%  1.204 / 1.558 selesai   ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▭▭▭   ◆ 9.870 / 14.085 Primogem ]      │
├──────────────────────┬─────────────────────────────────────────────────────────────┤
│ Sidebar 280 px       │ Filter bar (sticky under the small summary)                  │
│ (sticky, own scroll) │ All|Done|On progress|Not done Version▾ Tutorial|Hidden Sort▾ │
│ Semua kategori       ├─────────────────────────────────────────────────────────────┤
│ Keajaiban Dunia 412/980 │ Category title (h2) + its own progress                   │
│ Ingatan Hati   20/57 │ ┌ rows ───────────────────────────────────────────────────┐ │
│ ...                  │ │ achievement row                                          │ │
│                      │ │ achievement row                                          │ │
│                      │ └──────────────────────────────────────────────────────────┘ │
│                      │ [ Load more ]                                                 │
├──────────────────────┴─────────────────────────────────────────────────────────────┤
│ Footer (4.9): scenery, logo, links, About text, fan-made line                         │
└────────────────────────────────────────────────────────────────────────────────────┘
```

- **Sidebar:** "Semua kategori" first, then every category in the order of PRD Decisions Log 91 (Keajaiban Dunia, Ingatan Hati, then by id with the parts of a series together), each with name (wraps to at most 2 lines; names reach about 60 characters) and `done/total`, counted per stage (3.6). Active item uses `--accent-soft` and a Fill icon.
- **Header actions:** wordmark (Poppins 700, `--text`, after the 36 by 28 px logo, `--logo`), search, Auto-Detect (secondary, `scan` icon, desktop Chromium only and only while switched on; reads **Stop** with a `stop-circle` Fill icon while running) and its history (icon only, `clock-counter-clockwise`) as the two halves of one pill with a line between them, Bulk Mark (secondary), language toggle, theme toggle, then avatar or the Google sign-in button (Google's own rendered button, pill shape, "outline" theme in light and "filled_black" in dark).
- **Filters** (all combine with search): status (All, Done, On progress, Not done; On progress shows achievements with some stages done but not all, which in the data means a 3-stage achievement with 1 or 2 done, and Not done still includes them; the label is "On progress" in both languages; in the phone sheet below 480 px the four options form a 2 by 2 grid), version (1.0 to 7.1, multi-select), has tutorial and hidden (on/off segments; hidden shows only achievements marked hidden in the data), sort (Default order, Name A to Z, Version newest, Version oldest). Version and sort are both dropdown buttons that open a panel under them; sort reads "Urutkan" and, for any order but the default, "Urutkan: Versi terbaru"; picking an order applies it and closes the panel, and the active one has a check. In the bar the sort panel opens toward the left.
- **Rendering large lists:** rows render in chunks of 50 per category or result set. An IntersectionObserver near the end loads the next chunk, with a **Load more** button as fallback. This keeps "Keajaiban Dunia" (980 rows) light on phones.
- **Search results:** replace the category view with one list grouped by category headings, matched words highlighted with `--accent-soft` background.
- **Linked category:** `?category={id}` (from **Open Tracker** on the public pages, 4.7 and 4.8) selects that category once the data loads, and is removed from the address. An unknown id leaves All categories.
- **About text:** the About panel that sat under the list was replaced by one paragraph in the footer (4.9, PRD Decisions Log 73). The rest of this item is kept for history only: under the list, before the footer, one `.ui-doc` panel with 32 px above it, rendered on the server for readers and search engines (PRD Decisions Log 72): `h2` "Tentang Gachieve" / "About Gachieve" (20/28, 600), four paragraphs in `small` `--text-muted` (14/22), `h3` "Kategori dengan achievement terbanyak" / "Categories with the most achievements" (16/24, 600), the 10 largest categories as the hub's link rows (name, then the count in `caption` `--text-muted`), then **All Tutorials** (`book-open`) and **All Categories** (`squares-four`), secondary buttons that wrap. It follows the ID | EN toggle like the rest of the content.

**Tablet (768 to 1023 px):** the sidebar moves into the category drawer and the bottom navigation shows (as mobile); filters stay inline; Bulk Mark is an icon button (as mobile), so the search field keeps its width.

**Mobile (< 768 px)**

```
┌ Header 56 px ───────────────────────────┐
│ ≋ Gachieve                    ⇪  ID|EN  ◐│   (⇪ = Bulk Mark icon button)
├─────────────────────────────────────────┤
│ [ Search ............................ ] │   sticky with the header
├─────────────────────────────────────────┤
│ 77%   ◆ 9.870 / 14.085                  │
│ ▬▬▬▬▬▬▬▬▬▬▬▬▭▭▭                         │
│ [ Filter (2) ]                           │   opens filter bottom sheet
├─────────────────────────────────────────┤
│ Name                        v6.7         │
│ Description                              │
│ [☐ Stage 1 ◆5] [☐ Stage 2 ◆10]           │   stages wrap below text
│ [☐ Stage 3 ◆20]       How To Achieve     │
├─────────────────────────────────────────┤
│  Home    Category    Studio    Profile   │   fixed (3.14)
└─────────────────────────────────────────┘
```

- Below 480 px the wordmark drops its logo and takes two lines, so the header actions fit.
- The search field stays sticky, with the small form of the progress summary under it (3.6).
- **Category drawer:** slides in from the left, titled "Kategori" / "Categories", with the same list as the desktop sidebar (name and `done/total`, active item in `--accent-soft`), opened at the active item. Choosing one closes the drawer, then shows that category.
- The filter button shows the number of active filters.

### 4.2 Bulk Mark (drawer on desktop, full screen on mobile)

1. Title "Bulk Mark" and a short hint for the active mode. The JSON tab shows a numbered guide "Cara penggunaan" instead: (1) record the achievement list, (2) send the recording to an AI (Claude or Gemini recommended) with the prompt, (3) paste the AI answer below and press **Check**, (4) press **Apply** when it is valid. Step 1 holds the example recording `assets/img/select-achievements.mp4` in a 16:9 `.ui-video` box (`--radius-card`), 8 px below the text: muted, looping, no controls, `aria-hidden`, loaded only when the drawer opens; with reduced motion it waits for Play and shows its controls (PRD Decisions Log 81). Step 2 holds a read-only textarea "Prompt untuk AI" (Poppins, not mono) with **Copy prompt** (secondary). The prompt is the Markdown file `assets/js/tracker/bulk-prompt.md`, one text for both languages, edited by the owner and loaded when the drawer opens.
2. Segmented tabs: **By name + stage (JSON)** (default, left) | **By name**. Each tab shows a small format example under the textarea.
3. Textarea (JSON tab in JetBrains Mono). **Use sample** (ghost, JSON tab) shows only while it is empty.
4. **Check** (secondary) runs Inquiry in the browser.
5. Result groups, each a collapsible section with an icon and a count: Found (accent), Already done (muted), Ambiguous (warning; each item offers its candidates as radio options, using `dupealias` only to tell equal names apart), Suggested ("Mungkin maksud Anda" / "Did you mean", warning, Fill `seal-question`; up to 3 similar names as radio options with their category and stage, then "Bukan salah satu ini" / "None of these"), Not found (danger), Invalid format (danger, with line numbers). Found opens with the hint "Jika ada yang salah terbaca, hapus centangnya atau ubah stage-nya."; each of its rows is a checkbox (3.3 look) with the name, and at the right a stage select (3.2) when the achievement has several stages, disabled while unchecked. Candidates of Ambiguous and Suggested show the category under the name and the same select, and so do Already done rows with an open stage. Stages that are done read "Stage 1 (selesai)" (PRD Decisions Log 92).
6. Sticky footer: summary "128 stage akan ditandai" and **Apply** (primary, disabled until Check has run and at least one item is Found or resolved).
7. **Apply** shows its loading state while saving and the input is read-only. After a save the drawer closes, rows update and a success toast offers **Undo**. Items that were not applied stay in the input for the next opening, and the toast says how many: "120 stage ditandai selesai. 3 item belum beres dan masih ada di Bulk Mark." After a failed save the drawer stays open with its input and report (PRD Decisions Log 90).
8. Below the report, a section "Aksi massal terakhir" shows the count and date of the last action with **Undo**, when one can still be undone.
9. Last, a section "Cadangan" holds **Export** and **Import** (PRD 5.4).

### 4.3 How To Achieve (modal on desktop, bottom sheet on mobile)

- Header: achievement name (h2), category (caption), close button.
- Credit row, above the video: a bordered box with a 40 px avatar (first letter when there is no picture), the label "Dipublikasikan oleh" in caption, the name in 14/20 weight 600 with the top badge chip, and the date and time ("7 Nov 2026 12.30") in caption. Once a later version is live, a second panel "Terakhir diedit oleh" sits on the right with the live version's author and time. The two panels split with a 1 px divider from 768 px and stack below it.
- Language note when needed (viewer language has no text, or the only video is in the other language), as an inline banner in `--surface-muted`.
- Video: 16:9 facade with the YouTube thumbnail and a large play button; the iframe (`youtube-nocookie.com`) loads only after a tap. Rounded `--radius-card`.
- Video credit: under the player, at the left, 4 px below it, a `figcaption` "Video oleh" / "Video by" plus the channel name: `caption` (12 / 16, 500) in `--text-muted`, the name in 600 `--accent` (`--accent-strong` and underline on hover), linking to the channel in a new tab, 44 px tall hit area. Left out when the channel is unknown (PRD Decisions Log 74). The public tutorial page (4.7) shows the same.
- Body: sanitized HTML with prose styles (headings, lists, quotes with an accent left border, images max width 100% with `--radius-card` that open in the image viewer (3.16), links in `--accent`).
- No tutorial: empty state "Tutorial untuk achievement ini belum tersedia." plus, for Contributors, **Write Tutorial**.
- Under the body, **Open Page** (ghost, `arrow-square-out` icon) opens the tutorial's public page (4.7).

### 4.4 Profile and My Points

- **Profile** (modal / sheet): avatar, display name input, email (read only), **Save**; a separated danger zone with **Delete Account** (danger confirmation).
- **My Points** (Contributor, in the Studio): total points in `display`, next badge with "35 poin lagi menuju Seasoned Guide" and a thin progress bar, earned badges as a wrapping row of badge pills, recent ledger entries as a simple list: date, the achievement name (600) over the event in `caption` `--text-muted` (the event alone when the achievement is not known), and points. A reversal is in `--danger` and its event reads "Poin dibatalkan karena tutorial dihapus ({event})".

### 4.5 Studio

Same tokens and components, denser and plainer. No hero, no decorative panels.

- **Shell:** pages live at `/studio`, tab title "Studio - Gachieve". Left sidebar nav 240 px: All Tutorials and My Points (Contributor) first, then an "Admin" group heading (`caption`, `--text-subtle`) over Dashboard, Analytics, Approvals, Users, Points Settings, Audit Log, Maintenance and Settings, shown to Administrators only. Items are hidden when the role lacks access, and the active item is in `--accent-soft`. On mobile the sidebar becomes a top bar with a menu sheet titled "Studio".
- **Tables:** `small` text, row height 48 px, header row sticky, bottom divider per row, actions at the row end as ghost buttons or a "more" menu, pagination at the bottom (3.13). On mobile each row becomes a stacked block with label and value pairs.
- **Dashboard:** one panel with four numbers separated by vertical dividers (users by role, pending reviews, published tutorials, active locks), then the pending reviews list.
- **Analytics** (PRD Decisions Log 88): a segmented toggle 7 | 30 | 90 days | Custom, where Custom ("Kustom") shows two date fields filled with the dates on screen and **Apply** (primary), and an error under them (3.2) when the dates cannot be used; one panel with four numbers as the Dashboard (total, Indonesian, English, from the tracker modal with the tutorial page under it); a panel "Kunjungan per hari" / "Views per day"; then the tutorials with search, a sort select and a table: names and id, views (modal and page under it), views ID, views EN, SEO ID, SEO EN.
  - Chart: one bar per UTC day (per 7 days, titled "Kunjungan per minggu" / "Views per week", when the period is longer than 92 days) in `--accent`, 160 px tall, 4 px rounded top, a 1 px `--border` line at the highest value and at zero, the first and last date under it. A line above names the highest day, or the day under the pointer. "Lihat sebagai tabel" / "Show as a table" opens the same numbers. No views: the empty state (3.9).
  - SEO chip: icon and word, `check-circle` "Baik" in `--accent-soft`, `warning` "Perlu perbaikan" in `--warning`, `warning-circle` "Kurang" in `--danger`; the reasons are plain text under it.
- **All Tutorials:** search (name or stage id) plus state filter chips (None, Live, Draft, Pending, Rejected, Locked); below 768 px one **Filter** button (secondary, `sliders-horizontal`) replaces the chips and opens the same choices as a sheet, where picking one applies it and closes the sheet, and the button then names it ("Filter: Draf"); each row shows names ID and EN, the achievement id ("ID 80442"), live version, open version status chip, lock holder, **Edit**.
- **Editor:** top bar with achievement name, status chip, lock status ("Locked by you" plus time left, shown in `--warning` during the last 2 minutes, with a tooltip explaining the lock, 3.12), language tabs ID | EN, each showing a check icon once it has content, TinyMCE per tab (frame `--radius-input`, toolbar on `--surface-muted`), YouTube URL input with live thumbnail preview, sticky action bar, right to left: Publish (primary, `globe-simple` icon, Administrator) or Submit for Review (primary, `paper-plane-tilt` icon, Contributor), Save (secondary, `floppy-disk` icon), then three icon-only buttons whose label is a tooltip (3.12): Preview (ghost, `eye`), Cancel (ghost, `arrow-u-up-left`: leaves without saving and releases the lock, asking first only when there are unsaved changes) and Delete (danger, `trash`: deletes the open version after a danger confirmation; shown only when a version exists, the live tutorial stays). Below 768 px every button shows its label, full width, stacked top to bottom from Publish to Delete. The back arrow in the top bar still saves and closes. Autosave status text: "Saved 12:04" or "Saving...".
- **Approvals:** a search field above the queue (name, stage id or version id) that searches the whole queue; every row and the review page header show "ID 80442 · #1078" (achievement id, version id). The queue is a table with a checkbox column and "Pilih semua di halaman ini" above it. Columns: achievement (names ID and EN), game version of the achievement ("Versi game", `v` plus `game_version` from the data files, for example `v2.3`), author, type, languages, submitted, actions. While anything is selected, a sticky bar shows "12 dari 30 dipilih" (progress "Menyetujui 7 dari 30" while running) and **Reject selected** (danger, opens the reject prompt once: one reason for every selected version) beside **Approve selected** (primary, one confirmation); progress "Menolak 7 dari 30" while rejecting. The selection holds at most 30 and survives page changes; the 31st tick shows an info toast naming the 30 per 10 minutes limit, shared by approve and reject. The result is one toast: success with the count (and the points total for approve), or the done and not done counts with the reason. Then a review page with Proposed and Live side by side on desktop (stacked tabs on mobile); when nothing is live yet (a first version), only Proposed is shown, at full width. Review history below, sticky bar with Approve (primary) and Reject (danger, opens the prompt).
- **Users:** the user cell has a 32 px avatar (first letter when there is no picture), the name with the top badge chip, and the email below. For the writer agent Charlotte the role is plain text and there is no Delete button; Disable stays. A "Total: 128" chip beside the page title counts the users that match the search and filters. Below 768 px each user is a card instead of a table row: a 40 px avatar, the name, the email and the top badge chip, the status as a chip (active in `--accent-soft`, disabled in `--danger` text) and a `dots-three-vertical` button, then role, points, joined and last sign-in as a two-column grid of `caption` labels over values. The dots open a sheet with **Edit**, **Disable** or **Enable**, and **Delete**. Edit holds only role and status (for Charlotte only status) with **Save**; disabling asks for confirmation either way. Your own card has no dots.
- **Approvals author:** a tutorial from the writer agent shows a 24 px round robot chip (`ph-fill ph-robot`, `--accent-soft` with `--accent-strong`) after the name, with the tooltip "Ditulis oleh agen AI" (3.12).
- **Points Settings, Audit Log, Maintenance:** standard tables and forms.
  - Points Settings, badges: the table shows each badge pill, key, minimum points, order and status, with **Edit**; **Add Badge** (secondary) is under it. Both open one dialog (3.7): a preview of both pill sizes that stays at the top while the form scrolls, title, key, minimum points, order, a searchable icon grid (44 px cells, radio buttons, 240 px tall with its own scroll), a color picker with its hex code, a Gradient checkbox that shows the second color and the angle (slider and number, 0 to 360), Active, and **Save** (primary). A color the title cannot be read on shows an error and disables Save (PRD Decisions Log 95).
  - Maintenance shows the dry-run list first, then **Delete Unused** behind a danger confirmation.
- **Settings:** under "Fitur", one panel row per feature: name, one-sentence description, and an On | Off segmented control that saves at once with a toast (PRD Decisions Log 78).

### 4.6 Privacy policy (`privacy.php`)

- **Header:** wordmark, language toggle and theme toggle only; no search, Bulk Mark or sign-in.
- **Body:** one `.ui-doc` panel, centered, max width 800 px: `--surface`, 1 px `--border`, `--radius-card`, padding 24 / 16 on mobile and 32 / 40 from 768 px. Inside, the shared `.ui-prose` styles (100 characters wide, so the 800 px panel sets the width). Title in `h1`, "Terakhir diperbarui" / "Last updated" date under it in `caption` `--text-subtle`, sections in `h2`, links in `--accent`.
- **Language:** both languages are in the page; only the block that matches `<html lang>` shows, and the tab title follows the toggle ("Kebijakan Privasi | Gachieve" / "Privacy Policy | Gachieve").
- **Footer links** (every page): "Kebijakan Privasi" / "Privacy Policy", "Tutorial" / "Tutorials" and "Kategori" / "Categories", with icons, in the footer's main row (4.9).

### 4.7 Public tutorial pages (`tutorial.php`, `tutorials.php`)

- **Header:** as the privacy page (wordmark, language toggle, theme toggle). The language comes from the URL; the toggle opens the same page in the other language.
- **Tutorial page:** one `.ui-doc` panel (as 4.6). Top: breadcrumb links (site name, then "Tutorial" / "Tutorials") in `caption`, underlined, with a `caret-right` icon between them; the `h1` "Cara Mendapatkan Achievement {nama} di Genshin Impact" / "How to Get {name} Achievement in Genshin Impact"; a row with the category chip, the version chip and the Primogem total; the achievement description in `small` `--text-muted`. The category chip links to the category page (4.8). Then the same credit row, language notes, video facade and prose as the modal (4.3), all rendered on the server. Times print in UTC and switch to the reader's local time once the script runs. Last, **Open Tracker** (secondary, `list-checks` icon), which opens the tracker on this achievement's category (4.1).
- **Hub:** the same panel with the `h1` "Tutorial Achievement Genshin Impact" / "Genshin Impact Achievement Guides" and one intro line, then each category as an `h2` that links to its category page, with a count chip and its tutorials as a plain list of links (15 / 24, 44 px rows, bottom divider, `--accent` on hover). No tutorials yet: the empty state (3.9) with one sentence. The hub shows 50 tutorials per page with pagination (3.13); a category that continues from the previous page repeats its heading, with the category's full count.
- **Not found:** the panel holds the empty state, "Tutorial ini tidak ditemukan..." and **All Tutorials** (secondary) to the hub.

### 4.8 Public category pages (`category.php`, `categories.php`)

- **Header and panel:** as 4.7, with the breadcrumb "Gachieve > Kategori" / "Gachieve > Categories".
- **Category page:** `h1` "Daftar Achievement {Kategori} Genshin Impact" / "{Category} Achievements in Genshin Impact", one intro line with the count (per stage, PRD Decisions Log 86) and Primogem total (`small`, `--text-muted`), then every achievement as a row: name (`h3` size in an `h2`), description (`small`, `--text-muted`), and a row of the version chip, the Hidden chip, the Primogem total and, when a tutorial is live, **Baca tutorial** / **Read the tutorial** (accent text link, Fill `book-open`, 44 px tall). Rows split with a 1 px `--border` bottom divider and use `content-visibility: auto`. Fifty rows per page, with pagination (3.13) under the list and above **Open Tracker**. Last, **Open Tracker** to the tracker on this category.
- **Index:** `h1` "Kategori Achievement Genshin Impact" / "Genshin Impact Achievement Categories", one intro line, then the categories as a plain list of links in the tracker's order (PRD Decisions Log 91): the name on the left and, on the right in `caption` `--text-muted`, "{n} achievement" (per stage, PRD Decisions Log 86) and the Primogem total. Rows as the hub list in 4.7.
- **Not found:** the empty state with "Kategori ini tidak ditemukan..." and **All Categories** (secondary) to the index.

### 4.9 Footer (every page, `includes/views/footer.php`)

Owner-approved artwork (PRD Decisions Log 73). From the top:

- **Scenery:** `--footer-scene` (a town under a day sky, or under a night sky in dark mode), 132 px tall (180 px from 768 px), `cover` toward the right, masked so it fades in from the living sky and out into the footer ground. The footer background runs from transparent to `--footer-base` over the scenery's height.
- **Main row**, pulled 24 px (40 px from 768 px) up into the faded scenery: the logo (`--logo`, 76 by 58 px; 104 by 80 px from 1024 px) and the site name (Poppins 700, 32 / 40, 40 / 48 from 1024 px, `--footer-name`), linking home; then the links "Kebijakan Privasi" / "Privacy Policy" (`shield-check`), "Tutorial" / "Tutorials" (`book-open`) and "Kategori" / "Categories" (`squares-four`): 15 / 24 (16 px from 1024 px), 600, `--text`, icon 24 px in `--accent`, 44 px tall, `--accent` and underline on hover. Below 1024 px the row stacks and centers; from 1024 px a 1 px `--footer-line` divider, 72 px tall, separates the name from the links.
- **About text:** one paragraph, centered, max width 760 px, `small` 14 / 22 in `--text-muted`, following the ID | EN toggle. It names no totals, because they change with the data.
- **Divider:** two 1 px `--footer-line` rules with a 20 px Fill `sparkle` in `--footer-sparkle` between them.
- **Fan-made line:** "Fan-made project. Not affiliated with HoYoverse." with an `info` icon, 14 / 20, 500, `--text-muted`, centered.
- **Decoration** (`aria-hidden`): soft `--footer-wave` swells in both bottom corners and five Fill `sparkle` icons in `--footer-sparkle` (three on phones, placed below the text).

---

## 5. States

| State | Where | Treatment |
| --- | --- | --- |
| Loading data JSON | Tracker first load | Skeleton summary plus 8 skeleton rows |
| Loading more rows | End of list | 3 skeleton rows under the list |
| Saving a stage | Row | No spinner; optimistic change, button state unchanged |
| Save failed / offline | Row | Rollback, nudge, error toast; offline banner while offline |
| No results | List | Empty state with Clear filters |
| Category fully done | Category heading | `seal-check` Fill icon beside the title |
| Data failed to load | Tracker | Inline panel: "Data achievement gagal dimuat." plus **Retry** |
| Not signed in | Tracker | Guest banner (dismissible, remembered in localStorage) |
| Account disabled | Any | Danger popup, session ends, back to Guest mode |
| Lock held by someone | Editor open | Popup naming the holder (with email for Administrators) and time left, **OK** |
| Lock warning / lost | Editor | SweetAlert2 popups from 3.8 |
| Rejected version | Editor | Danger-tinted banner with the reason at the top |
| Submitting / approving | Buttons | Loading button state; other actions disabled |

---

## 6. Motion

GSAP is the only animation library. Every animation answers "what does this tell the user?"; if there is no answer, there is no animation.

| Moment | Animation | Purpose |
| --- | --- | --- |
| Stage checked | Fill grows from 70% as it fades in, box scale 0.9 to 1, check pops in with a small overshoot (`check`), row tint fades in. Unchecking shrinks the check out in 150 ms | Feedback |
| Cascade | Earlier stages follow with a 40 ms stagger | Shows the dependency |
| Rollback | Horizontal nudge 4 px twice (160 ms) | Error feedback |
| Progress and Primogem numbers | Count to the new value (`count`) | State change |
| Modal / drawer / sheet | Fade plus 12 px slide (sheet from bottom, drawer from its own side) (`enter` / `exit`) | State change |
| SweetAlert2 popup and toast | Fade plus scale 0.96 to 1 | State change |
| Stacked card | Fade plus 12 px slide in, fade out; the cards behind move forward (CSS transition, `enter`) | State change |
| Progress summary sticks or returns | Every part travels and scales from its old place to its new one, and the panel background resizes (`morph`) | State change |
| Rows appearing (load more) | Fade in, 20 ms stagger, max 12 animated rows per batch | Continuity |

| Image viewer | Fade in and out (`enter` / `exit`), zoom in 260 ms (PhotoSwipe's CSS transitions, 3.16) | State change |
| Living sky | Stars twinkle, clouds drift (CSS keyframes, see 2.9) | Atmosphere: the owner-approved exception to "every animation is feedback" |

- **Not animated:** page load hero effects, hover floats, parallax, infinite loops (except the skeleton shimmer and the living sky in 2.9), marquee, confetti.
- GSAP drives every animation in the table except the image viewer, which PhotoSwipe animates, and the living sky, whose endless loops run as CSS keyframes so they cost no script time.
- Only `transform` and `opacity` animate. One exception: the summary's panel background, an empty element, animates `width` and `height` in the morph, with its color and corners as CSS transitions, so its round corners are not stretched.
- **Reduced motion:** `gsap.matchMedia()` with `(prefers-reduced-motion: reduce)` turns every animation above into an instant change; the skeleton shimmer becomes static, and the stars and clouds stand still (CSS `prefers-reduced-motion`).
- No `scroll` event listeners; lazy loading uses IntersectionObserver.

---

## 7. Accessibility

- WCAG AA contrast for all text and for control outlines (3:1), verified in both themes (tables in 2.1 and 2.2).
- **Focus ring:** 2 px `--accent` outline with 2 px offset in `--bg`, on `:focus-visible` only, on every interactive element.
- Full keyboard use: Tab order follows the layout; Space toggles stage checkboxes; `Esc` closes overlays; `/` or `Ctrl/Cmd + K` focuses search.
- Progress changes are announced through one `aria-live="polite"` region ("Stage 2 ditandai selesai").
- Each stage checkbox has an accessible name that includes the achievement and stage ("Dua Puluh Lima Gansa, Stage 1").
- Language attribute on `<html>` follows the toggle (`id` / `en`).
- Theme: follows `prefers-color-scheme` until the user picks one; the choice is remembered in localStorage.

---

## 8. Language and Copy

- **Buttons and technical messages:** English, short (OK, Cancel, Apply, Check, Undo, Retry, Sign in, Bulk Mark, How To Achieve, Load more, Clear filters).
- **Labels, hints, descriptions, empty states, banners:** Indonesian (semi-formal, "Anda") or English, following the toggle. Examples: "Selesai", "Belum selesai", "Semua kategori", "Cari achievement, stage, atau deskripsi".
- "Achievement" and "stage" stay as English terms in Indonesian copy, matching the game's player vocabulary; "Primogem" is never translated.
- Indonesian text runs about 20 to 30 percent longer than English, so no label sits in a fixed-width box; buttons size to their English label.
- Numbers use the language's format: `1.558` and `14.085` in ID, `1,558` and `14,085` in EN (via `Intl.NumberFormat`).
- Dates: "12 Okt 2026" (ID) / "12 Oct 2026" (EN), always converted from UTC to the viewer's local time.

---

## 9. Anti-Slop Rules (adopted)

- No em dash or en dash in any interface text; use a period, comma, colon or hyphen.
- No emoji in the interface.
- No purple, no glow, no neon, no gradient text, no pure black or white (the owner-approved logo art keeps its own, 2.3, and badge backgrounds are free, 3.10).
- One accent, one radius system, one icon family, one theme per page (no section flips).
- No uppercase tracking eyebrow labels, no section numbering labels, no decorative dots.
- No three equal cards; summaries use one panel with dividers.
- No hand-drawn SVG icons or fake screenshots; no official game art (the owner-approved images and the recording listed in 1 are the exceptions).
- No invented numbers in UI: every count comes from the data or the API.
- No `100vh`, no `scroll` listeners, no animation without a purpose, reduced motion always respected.
- Copy self-check before release: every visible string is read once for grammar, clarity and the ID / EN split.

---

## 10. Implementation Notes (for later, not code)

- Libraries from CDN with pinned versions and SRI: GSAP, SweetAlert2, svg-clouds 1.0.1 (loaded by `core/sky.js` only in light mode). Fonts and the icon font are self-hosted in `assets/css/fonts/` (PRD Decisions Log 85). Self-hosted in `assets/js/vendor/`: TinyMCE, and tippy.js 6.3.7 with Popper 2.11.8 (Studio pages only), and PhotoSwipe 5.4.4 (loaded on the first click on a tutorial image). No CSS framework: the small base reset lives at the top of `assets/css/app.css`.
- Tokens live only in `assets/css/app.css`, and the dark theme switches via `data-theme` on `<html>`.
- The sky is a `position: fixed` layer on `.ui-page::before`, not `background-attachment: fixed`, which iOS ignores. The living sky (2.9) is a second fixed layer, `.ui-sky`, at the same z-index and inserted before it in the DOM order of `.ui-page`.
- svg-clouds builds its SVG filter with `crypto.randomUUID`, which exists only on secure origins (https, localhost); elsewhere the day sky shows the gradient alone.
- SweetAlert2 is only called from `core/toast.js` and `core/modal.js`.
- GSAP timelines live with the component that owns them (`tracker/progress.js`, `core/modal.js`), each cleaned up when the element is removed.

---

## 11. Out of Scope for This Document

- Code and finished HTML.
- Pixel-final mockups (a separate visual mockup follows this document).
- Every UI string word by word (only patterns and key examples are fixed here).
- API behavior (see API Spec) and database (see schema v1).
- Image assets (logo art, badge art) until they exist.
