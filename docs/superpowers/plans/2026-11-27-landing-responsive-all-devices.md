# Landing Page: Responsive Polish for All Devices (Phone, Tablet, Laptop)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make tta2027.kmutt.ac.th look intentional and easy to read on every common screen, from a 320 px phone to a 1920 px monitor, in portrait and landscape. No sideways scroll, no clipped or cut text, and no text too small to read. Every section should read as designed for that width, not as a squeezed desktop.

**Starting point:** Phone work is done. The 2026-11-02 plan (`2026-11-02-landing-mobile-responsive.md`) was carried out, and `scripts/mobile-audit.mjs` checks phones. This plan covers what that one didn't: **tablets (600–1023 px), laptops (1024–1439 px), large screens (≥ 1440 px), landscape phones**, and the open states (menu, modal).

**Prerequisite:** The content update (dates 1 Dec 2026 / 30 Dec 2026 / 7 Feb 2027, KMUTT listed first among the universities) is merged before you start. Audit the new content, not the old.

**Architecture:** CSS-first, as before. All new rules go into `src/styles/index.css`, inside the existing breakpoint blocks or a new tablet/laptop block placed after them. Components get class hooks only. Extend `scripts/mobile-audit.mjs` to cover the full device matrix; it stays the acceptance test.

**Tech stack:** React 18 + Vite 5, plain CSS, `playwright-core` (already installed) with the local Chromium in `%LOCALAPPDATA%\ms-playwright`.

---

## Baseline (audit on 27 Nov 2026, production build via `vite preview`)

13 viewports (320×640 to 1920×1080), with motion both on and off, plus landscape phones 667×375 and 844×390.

**Already good:**
- No viewport scrolls sideways, motion on or off.
- No clipped text.
- The phone layout is fine. The previous plan's fixes hold.

**Problems found:**

| # | Where | Width | Finding |
|---|---|---|---|
| 1 | Topics "ดูเพิ่มเติม" button text | ≥ 1024 | Font is **10.5 px** at 1024 and 11.9 px at 1280–1920. It is below the 12 px minimum and is the main call to action on each card |
| 2 | Topics grid | 768–820 | 4 columns with 9 cards leaves **"Pitching" alone** on the last row |
| 3 | Universities grid | 768–991 | 3 columns with 10 logos leaves **RMUTI alone** on the last row. Desktop (5 × 2) is fine |
| 4 | Hero | 768–1023 | Text column and logo sit side by side with a lot of empty space. The CTA pair stacks vertically, with buttons sized to their text, so they look accidental |
| 5 | Schedule | 768–1023 | Switches to the vertical list, which works, but the cards are capped at about 540 px in the middle of a 768 px screen. Check whether the 3D timeline fits from 900 px or wider |
| 6 | Large screens | ≥ 1440 | Every section is in a narrow column (about 900–1100 px) with small text on a wide screen. The topic cards and timeline look tiny at 1920. Allow a wider container and scale the type up a step |
| 7 | Landscape phone | 667×375, 844×390 | The hero (title, 2 CTAs, logo) is taller than the screen, so the second CTA is below the fold at 375 px tall. Check the topic modal: rules must start on the first screen. The slide-in menu panel must scroll when it is taller than 375 px |
| 8 | Section headings | all | Check that Thai headings never break mid-word (Thai has no spaces, so the browser breaks anywhere). See the "Thai line-breaking" rule |

**Not measured by the audit; check by eye and add to the audit where you can:**
- The mobile menu while open, at every width below the desktop navbar breakpoint.
- The topic modal while open, at every width. It has tabs, a rules list and a close button.
- The venue tooltips and the building list.
- Banner slider dots and arrows on tablets (tap targets).

## Acceptance rules (the audit enforces these at every viewport)

1. `document.documentElement.scrollWidth <= innerWidth`. No sideways page scroll, motion on and off.
2. No element with text overflows its box (`scrollWidth > clientWidth` with `overflow: hidden/clip`), **including with `text-overflow: ellipsis`**. A meaningful label cut to "…" fails.
3. Every visible text is **≥ 12 px**. Body and paragraph text is **≥ 14 px below 768 px**.
4. Every interactive element (`a, button, [role=button]`) is **≥ 44 × 44 px** below 1024 px, measured with its padding or hit area.
5. Fixed and sticky bars (navbar, back-to-top) never cover a heading or button. After clicking each navbar link, the section heading is fully visible below the navbar.
6. No grid row with one orphan card when a column count without orphans exists for that width. This is a design rule; check it by eye with the screenshots.
7. **Desktop 1280–1366 looks the same as before**, except the intended fixes (#1, #6). Compare against the baseline screenshots from Task 1.

## Device matrix

| Group | Viewports (w × h) |
|---|---|
| Small phone | 320×640, 360×780 |
| Phone | 390×844, 430×932 |
| Landscape phone | 667×375, 844×390 |
| Small tablet / foldable | 600×960 |
| Tablet portrait | 768×1024, 820×1180 |
| Tablet landscape / small laptop | 1024×768, 1180×820 |
| Laptop | 1280×800, 1366×768 |
| Desktop | 1440×900, 1920×1080 |

Run with `isMobile`/`hasTouch` for widths < 1024. Run once with `reducedMotion: 'reduce'` and once with `'no-preference'`, because reveal animations use transforms that can push content sideways.

## Thai line-breaking rule

Thai text has no spaces between words, so the browser may break a line inside a word ("ผู้ประสาน|งาน"). For headings, buttons, chips and short labels:
- Wrap phrases that must stay together in `<span class="nowrap">` (`white-space: nowrap`), or use `display: inline-block` per phrase.
- Never use `word-break: break-all` on Thai text.
- Long body paragraphs may break normally.

## File structure

| File | Change |
|---|---|
| `scripts/mobile-audit.mjs` | Rename its job to "responsive audit": full device matrix, motion on and off, the rules above, open-menu and open-modal states, baseline screenshot capture |
| `package.json` | Add the script `"audit:responsive": "node scripts/mobile-audit.mjs"`. Keep `audit:mobile` as an alias |
| `src/styles/index.css` | New block at the end: `/* ---- Tablet & laptop (768–1439) ---- */` and `/* ---- Large screens (≥1440) ---- */`, plus a landscape-phone block `@media (max-height: 500px) and (orientation: landscape)` |
| `src/components/Topics.jsx`, `Universities.jsx`, `Hero.jsx`, `Schedule.jsx` | Class hooks only, if a selector is missing |

---

### Task 1: Baseline screenshots and the extended audit (failing test)

**Files:** `scripts/mobile-audit.mjs`, `package.json`

- [ ] **Step 1:** Build and serve: `npm run build && npx vite preview --port 4317 --strictPort`.
- [ ] **Step 2:** Before changing any CSS, capture full-page screenshots for every viewport in the matrix into `audit-shots/baseline/` (git-ignored; add it to `.gitignore`). These are the desktop "no change" reference.
- [ ] **Step 3:** Extend the audit:
  - Loop over the device matrix and both motion settings.
  - Add the generic checks (rules 1–4) over `document.querySelectorAll('body *')`: visible elements only, and skip `.sr-only`. An element inside its own horizontal scroller (an ancestor with `overflow-x: auto|scroll`) is allowed past the right edge.
  - Add a state pass: open the mobile menu (below the navbar breakpoint) and run rules 1–4 inside it. Open the first topic modal and run rules 1–4, and assert that the first rule line is visible at 375 px height.
  - Add the navbar-anchor check (rule 5): click each nav link, then assert that the target `h2` top is ≥ the navbar's bottom edge.
  - Save screenshots of every run into `audit-shots/after/`.
- [ ] **Step 4:** Run it. It must fail at least on #1 (10.5 px "ดูเพิ่มเติม" at 1024). Commit: `test(responsive): full device matrix audit`.

### Task 2: Topic cards on laptop and tablet (#1, #2)

- [ ] Make the topic card's "ดูเพิ่มเติม" button ≥ 12 px at every width (≥ 13 px from 1024). Find why it scales down at 1024: likely a `clamp()`/`vw` value or a `transform: scale` on the card. Fix the cause, not the symptom.
- [ ] Topics grid at 600–1023: pick a column count without an orphan for 9 cards (3 columns gives 3 × 3). Check 600, 768 and 820.
- [ ] Rerun the audit. Commit.

### Task 3: Universities grid on tablet (#3)

- [ ] 10 logos: use 2 columns (≤ 599), 5 columns from 992 (as now), and 600–991 must not leave an orphan. Use 5 columns if the cards fit at ≥ 768 (check that the Thai name doesn't break mid-word), otherwise 2. Center the last row as a fallback (`justify-content: center` with flex-wrap, or a grid with centred auto-placement).
- [ ] KMUTT must stay the first card, from the content update.
- [ ] Rerun the audit. Commit.

### Task 4: Hero and schedule on tablet (#4, #5)

- [ ] Hero 768–1023: put the two CTAs side by side with equal width, or stacked with equal width. No ragged sizes. Balance the title/logo columns so neither looks stranded. Keep the hero ≤ 100svh at 1024×768.
- [ ] Schedule: find the narrowest width where the 3D timeline fits without clipped labels. The milestone labels are long Thai text, and "ประกาศรายชื่อผู้มีสิทธิ์แข่งขัน" is the longest. Below that width, the list layout should use the available width (up to about 680 px), not a 540 px column.
- [ ] Rerun the audit. Commit.

### Task 5: Large screens ≥ 1440 (#6)

- [ ] Raise the container max-width at ≥ 1440 (for example to about 1240–1320 px). Scale headings and the topic cards and timeline up proportionally so they don't look tiny at 1920.
- [ ] 1280–1366 must not change: compare with the baseline.
- [ ] Rerun the audit. Commit.

### Task 6: Landscape phones (#7)

- [ ] `@media (max-height: 500px) and (orientation: landscape)`: compact hero (smaller title, logo beside the text or hidden, CTAs side by side) so both CTAs are on the first screen at 667×375.
- [ ] The mobile menu panel scrolls (`overflow-y: auto`, `max-height: 100dvh`).
- [ ] Topic modal: use `100dvh`, not `90vh`, and keep the header compact so the tabs and the first rule are visible.
- [ ] Rerun the audit. Commit.

### Task 7: Thai line-breaking and tap targets sweep (#8, rule 4)

- [ ] Go through the screenshots at 320, 360, 768 and 1024. Look at every heading, button, chip and card title for a mid-word break, and fix each with the Thai line-breaking rule.
- [ ] Fix any tap-target failures the audit reports below 1024: banner arrows and dots on tablet, venue pins, footer links.
- [ ] Rerun the audit. Commit.

### Task 8: Final verification

- [ ] `npm test` passes.
- [ ] `npm run build` succeeds.
- [ ] The audit passes for the whole matrix, motion on and off.
- [ ] Build a montage of before/after screenshots (Python/PIL or similar), one image per device group, so a person can review it.
- [ ] Check by eye on a real phone or Chrome DevTools device mode: iPhone SE, iPhone 14 Pro, iPad, iPad landscape, a 1366×768 laptop and a 1920 monitor.
- [ ] Report: the list of fixes, the audit output, and the montage paths. Don't deploy; the owner deploys.

## Out of scope

- Content changes: dates, university order, texts. They are done before this plan.
- Redesigns of the sections. Keep the current look; adapt the layout only.
- The Login Portal. It has its own plan: `TTA-LoginPortal/docs/superpowers/plans/2026-11-27-portal-responsive-all-devices.md`.
