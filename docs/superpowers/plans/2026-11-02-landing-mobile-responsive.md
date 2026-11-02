# Landing Page Mobile Responsive Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make tta.cmm.works easy to read and use on phones (360–430 px), so the "desktop only" limitation can be removed from the review document. Desktop (≥ 992 px) must look exactly as it does now.

**Architecture:** CSS-first. Each fix adds a class hook to an existing element and a media query in `src/styles/index.css` (phones ≤ 767 px). Two sections get a phone-only alternative view rendered next to the desktop one and toggled by CSS (statistics table → list, venue map → map plus building list). Their data shaping goes into small pure helpers with unit tests. A Playwright audit script is the acceptance test: it fails before and passes after.

**Tech Stack:** React 18 + Vite 5, plain CSS, Vitest (new, node env) for pure helpers, `playwright-core` + the locally installed Chromium for the layout audit.

---

## Baseline (audit on 2 Nov 2026, production build via `vite preview`)

No section makes the page scroll sideways at 360 / 390 / 768 / 1024 px. Problems found:

| # | Section | Finding at 360 px |
|---|---|---|
| 1 | Hero | The big logo stacks under the buttons and takes a full second screen; the navbar already shows the logo |
| 2 | Stats cards | 5 cards of 220×236 px in one column, 1,700 px of scrolling for 5 numbers |
| 3 | Stats table | 820 px table in a sideways scroller: only 3–4 columns visible per band, headers cut, no hint to swipe |
| 4 | Topics | Grid `minmax(150px, 1fr)` needs 314 px but 312 px is available, so cards go one per row at 360 (two per row from 375). The section is 2,212 px tall |
| 5 | Topic modal | Header (title, chips, description, group list) fills the whole screen; tabs half off-screen; rules start below the fold |
| 6 | Venues | Map has `minWidth: 720px` in a sideways scroller; building pins at 30–57% sit at 216–410 px, so N16 is off-screen and nothing says to swipe. Tooltips are 240 px wide |
| 7 | News | Six cards, each with a 165 px placeholder image, 2,950 px tall (3.7 screens) |
| 8 | Tap targets | Banner dots 10×10, venue pins 65×31, news "คลิกเปิด" 96×34, footer links 25–63 × 18–36 |
| 9 | Small text | 11–12 px in topic cards ("กลุ่มสาขาวิชา"), schedule "ขณะนี้" badge, news tags |

Fine already, so no change: navbar menu (slide-in panel), schedule, universities (2 per row), sponsors (2 per row).

## File structure

| File | Responsibility |
|---|---|
| `scripts/mobile-audit.mjs` (new) | Acceptance test against a running build |
| `src/lib/statsList.js` (new) + `statsList.test.js` | Pure: turns `statsTableBands` into phone list groups |
| `src/lib/venueBuildings.js` (new) + `venueBuildings.test.js` | Pure: buildings with their competitions (moved out of `Venues.jsx`) plus the map scroll target |
| `src/components/StatsList.jsx` (new) | Phone view of the stats table |
| `src/components/VenueList.jsx` (new) | Phone list of buildings under the map |
| `src/components/Hero.jsx`, `Stats.jsx`, `StatsTable.jsx`, `Topics.jsx`, `TopicModal.jsx`, `Venues.jsx`, `NewsDownloads.jsx`, `BannerSlider.jsx`, `Footer.jsx` | Class hooks only (plus rendering the two new components) |
| `src/styles/index.css` | All phone rules, in one new block at the end |
| `package.json` | `vitest`, `playwright-core`, scripts `test` and `audit:mobile` |

---

### Task 1: Tooling and the failing audit

**Files:**
- Modify: `package.json`
- Create: `vitest.config.js`
- Create: `scripts/mobile-audit.mjs`

- [ ] **Step 1: Install and add scripts**

Run: `npm i -D vitest@^2 playwright-core@1.59`

In `package.json` `"scripts"` add:

```json
"test": "vitest run",
"audit:mobile": "node scripts/mobile-audit.mjs"
```

Create `vitest.config.js`:

```js
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'node', include: ['src/**/*.test.js'] }
});
```

- [ ] **Step 2: Write the audit**

Create `scripts/mobile-audit.mjs`:

```js
// Landing page mobile acceptance test. Needs a running build:
//   npm run build && npx vite preview --port 4317 --strictPort
//   npm run audit:mobile            (LANDING_URL overrides http://localhost:4317)
// CHROME_PATH overrides the Chromium in %LOCALAPPDATA%\ms-playwright.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.LANDING_URL || 'http://localhost:4317';
const findChrome = () => {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const root = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  const dir = fs.existsSync(root) && fs.readdirSync(root).filter(d => /^chromium-\d+$/.test(d)).sort().pop();
  if (!dir) throw new Error('No Chromium found; set CHROME_PATH');
  return path.join(root, dir, 'chrome-win64', 'chrome.exe');
};

const failures = [];
const fail = (where, msg) => failures.push(`${where}: ${msg}`);

async function openPage(browser, width) {
  const phone = width < 768;
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, isMobile: phone, hasTouch: phone });
  await ctx.addInitScript(() => sessionStorage.setItem('tta-splash-seen', '1')); // skip the intro
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: 'networkidle' });
  // Scroll through once so every .reveal block has played
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < h; y += 600) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(80); }
  await page.evaluate(() => scrollTo(0, 0));
  return { ctx, page };
}

const shown = (page, sel) => page.$eval(sel, e => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0).catch(() => false);
const height = (page, sel) => page.$eval(sel, e => Math.round(e.getBoundingClientRect().height)).catch(() => -1);

const browser = await chromium.launch({ executablePath: findChrome() });

for (const w of [360, 390]) {
  const { ctx, page } = await openPage(browser, w);
  const at = s => `${s}@${w}`;

  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (over > 0) fail(at('page'), `scrolls sideways by ${over}px`);

  // 1 Hero fits one screen; the big logo is hidden (navbar has it)
  if (await shown(page, '.hero-visual')) fail(at('hero'), 'big logo still shown');
  const heroH = await height(page, '#home');
  if (heroH > 800) fail(at('hero'), `hero is ${heroH}px tall (max 800)`);

  // 2 Stats cards: two per row
  const statCols = await page.$$eval('.stat-card', els => new Set(els.slice(0, 4).map(e => Math.round(e.getBoundingClientRect().left))).size);
  if (statCols !== 2) fail(at('stats'), `stat cards use ${statCols} column(s), want 2`);

  // 3 Stats table: phone list instead of the wide table, all 17 counts
  if (await shown(page, '.stats-table-desktop')) fail(at('stats-table'), 'wide table still shown');
  const statRows = await page.$$eval('.stats-list [data-count]', els => els.length);
  if (statRows !== 17) fail(at('stats-table'), `phone list has ${statRows} counts, want 17`);

  // 4 Topics: two per row
  const topicCols = await page.$$eval('.topics-mobile-grid [role=button]', els => new Set(els.map(e => Math.round(e.getBoundingClientRect().left))).size);
  if (topicCols !== 2) fail(at('topics'), `topic cards use ${topicCols} column(s), want 2`);

  // 6 Venues: every pin visible inside the map box on load, and a building list
  const pinsHidden = await page.evaluate(() => {
    const box = document.querySelector('.venue-map-scroller').getBoundingClientRect();
    return [...document.querySelectorAll('.venue-pin')].filter(p => {
      const r = p.getBoundingClientRect();
      return r.left < box.left || r.right > box.right;
    }).length;
  });
  if (pinsHidden) fail(at('venues'), `${pinsHidden} building pin(s) outside the visible map`);
  const venueItems = await page.$$eval('.venue-list > li', els => els.length);
  if (venueItems !== 5) fail(at('venues'), `building list has ${venueItems} items, want 5`);

  // 7 News: compact cards
  const newsH = await height(page, '#news');
  if (newsH > 1700) fail(at('news'), `news section is ${newsH}px tall (max 1700)`);

  // 8 Tap targets ≥ 44 px (visual size may stay small; the hit area must not)
  const small = await page.$$eval('.banner-dot, .venue-pin, .news-open-btn, .footer-links a', els => els
    .filter(e => e.getBoundingClientRect().width > 0)
    .map(e => { const r = e.getBoundingClientRect(); return `${e.className.split(' ')[0] || e.tagName} ${Math.round(r.width)}x${Math.round(r.height)}`; })
    .filter((s, i, all) => { const [, wh] = s.split(' '); const [x, y] = wh.split('x').map(Number); return x < 44 || y < 44; }));
  [...new Set(small)].forEach(s => fail(at('tap'), s));

  // 9 No body text under 12px
  const tiny = await page.$$eval('body *', els => els.filter(e => {
    if (!e.offsetWidth) return false;
    const hasText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    return hasText && parseFloat(getComputedStyle(e).fontSize) < 12;
  }).map(e => e.textContent.trim().slice(0, 15)));
  [...new Set(tiny)].forEach(t => fail(at('text'), `under 12px: "${t}"`));

  // 5 Topic modal: tabs visible on the first screen
  await page.locator('.topics-mobile-grid [role=button]').first().click();
  await page.waitForSelector('[role=dialog] [role=tablist]');
  const tabsBottom = await page.$eval('[role=dialog] [role=tablist]', e => e.getBoundingClientRect().bottom);
  if (tabsBottom > 800) fail(at('modal'), `tabs end at ${Math.round(tabsBottom)}px, below the first screen`);
  await page.keyboard.press('Escape');

  await ctx.close();
}

// Desktop unchanged: desktop views shown, phone views hidden
{
  const { ctx, page } = await openPage(browser, 1280);
  for (const sel of ['.hero-visual', '.stats-table-desktop', '.topics-desktop-circuit']) {
    if (!(await shown(page, sel))) fail(`${sel}@1280`, 'missing on desktop');
  }
  for (const sel of ['.stats-list', '.venue-list']) {
    if (await shown(page, sel)) fail(`${sel}@1280`, 'phone view visible on desktop');
  }
  await ctx.close();
}

await browser.close();
if (failures.length) {
  console.log(`FAIL (${failures.length})`);
  failures.forEach(f => console.log('  - ' + f));
  process.exit(1);
}
console.log('PASS: landing mobile audit');
```

- [ ] **Step 3: Run it to see it fail**

Terminal 1: `npm run build && npx vite preview --port 4317 --strictPort`
Terminal 2: `npm run audit:mobile`

Expected: `FAIL (...)`, including "big logo still shown", "stat cards use 1 column(s)", "wide table still shown", "topic cards use 1 column(s)" at 360, "building pin(s) outside the visible map", "news section is 29xxpx tall", tap target and small-text lines.

"Re-run the audit" below means: stop preview, `npm run build`, start preview again, run `npm run audit:mobile`.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json vitest.config.js scripts/mobile-audit.mjs
git commit -m "test: add vitest and the landing mobile audit"
```

---

### Task 2: Phone CSS block and the hero

**Files:**
- Modify: `src/components/Hero.jsx` (right column `<div>` after `{/* Right Column: Floating Logo Visual */}`, about line 189; CTA row at about line 129)
- Modify: `src/styles/index.css` (append)

- [ ] **Step 1: Class hooks**

In `Hero.jsx`, add `className="hero-visual"` to the `<div>` directly after `{/* Right Column: Floating Logo Visual */}`.
Add `className="hero-ctas"` to `<div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginTop: '8px' }}>`.

- [ ] **Step 2: Start the phone block (append to `src/styles/index.css`)**

```css
/* ================================================================
   Phones (≤ 767px). Desktop rules above are unchanged.
   ================================================================ */
@media (max-width: 767px) {
  /* Hero: the navbar already shows the logo; keep the first screen for the title and buttons */
  .hero-visual { display: none !important; }
  .hero-ctas > * { flex: 1 1 100%; justify-content: center; }
}
```

- [ ] **Step 3: Re-run the audit**

Expected: no "hero" failures.

- [ ] **Step 4: Commit**

```bash
git add src/components/Hero.jsx src/styles/index.css
git commit -m "feat(mobile): hero fits one phone screen"
```

---

### Task 3: Stats cards two per row

**Files:**
- Modify: `src/components/Stats.jsx` (the `<style>` block at the end, about line 241)

- [ ] **Step 1: Replace the `@media (max-width: 1039px)` rule inside the `<style>` template with**

```css
        @media (max-width: 1039px) {
          .stat-card {
            margin: 0 !important;
            transform: none !important;
          }
          .stat-card:hover {
            transform: translateY(-8px) scale(1.02) !important;
          }
        }

        /* Phones: 2 per row, the last card (total) spans the row */
        @media (max-width: 767px) {
          .stats-card-container {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
          }
          .stat-card {
            width: auto !important;
            height: 150px !important;
            padding: 18px 10px !important;
            border-radius: 22px !important;
          }
          .stat-card:last-child { grid-column: 1 / -1; }
          .stat-card > div:first-child { font-size: 16px !important; white-space: normal !important; }
          .stat-card > div:last-child { font-size: 56px !important; }
          .stat-card:hover { transform: none !important; }
        }
```

(`!important` is needed because the card sizes are inline styles.)

- [ ] **Step 2: Re-run the audit**

Expected: no "stat cards" failure. Look at 360 px in DevTools: labels like "ลงทะเบียนเข้าร่วม" wrap onto 2 lines without clipping.

- [ ] **Step 3: Commit**

```bash
git add src/components/Stats.jsx
git commit -m "feat(mobile): stats cards two per row on phones"
```

---

### Task 4: Stats table as a list on phones (TDD helper)

**Files:**
- Create: `src/lib/statsList.js`, `src/lib/statsList.test.js`
- Create: `src/components/StatsList.jsx`
- Modify: `src/components/StatsTable.jsx` (`<div style={{ display: 'grid', gap: '20px' }}>` holding the bands, about line 165)
- Modify: `src/styles/index.css` (append)

- [ ] **Step 1: Write the failing test**

`src/lib/statsList.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { toStatsList } from './statsList';
import { statsTableBands } from '../data/statsTableData';

describe('toStatsList', () => {
  const list = toStatsList(statsTableBands);
  const rows = list.flatMap(g => g.rows);

  it('keeps all 17 competitions', () => {
    expect(rows).toHaveLength(17);
  });

  it('keeps multi-column groups as their own titled group, in order', () => {
    expect(list.slice(0, 3).map(g => g.label)).toEqual([
      'การแข่งขันสอนทฤษฎี',
      'การแข่งขันสอนปฏิบัติ',
      'การแข่งขันศิลปวัฒนธรรม'
    ]);
  });

  it('removes manual line breaks from labels', () => {
    expect(rows.some(r => r.label.includes('\n'))).toBe(false);
    expect(rows.map(r => r.label)).toContain('ประกวดร้องเพลงลูกทุ่ง');
  });

  it('collects single-column categories into one untitled group', () => {
    const last = list[list.length - 1];
    expect(last.label).toBeNull();
    expect(last.rows.map(r => r.label)).toEqual(['Hardware', 'Software', 'Robot', 'Research', 'Pitching']);
  });

  it('keeps the counts', () => {
    expect(rows.find(r => r.label === 'Robot').count).toBe(7);
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run src/lib/statsList.test.js`
Expected: FAIL, cannot resolve `./statsList`.

- [ ] **Step 3: Implement**

`src/lib/statsList.js`:

```js
// Phone view of the stats table: one list per category instead of 17 columns.
// Multi-column categories keep their title and tone; single-column ones
// (Hardware, Software, ...) are gathered into one untitled group at the end.
const clean = (label) => label.replace(/\n/g, '');

export function toStatsList(bands) {
  const groups = [];
  const singles = { label: null, tone: 'navy', rows: [] };
  bands.flat().forEach((cat) => {
    if (cat.columns) {
      groups.push({
        label: cat.label,
        tone: cat.tone,
        rows: cat.columns.map((c) => ({ label: clean(c.label), count: c.count }))
      });
    } else {
      singles.rows.push({ label: clean(cat.label), count: cat.count });
    }
  });
  return singles.rows.length ? [...groups, singles] : groups;
}
```

- [ ] **Step 4: Run it to see it pass**

Run: `npx vitest run src/lib/statsList.test.js`
Expected: `5 passed`.

- [ ] **Step 5: The component**

`src/components/StatsList.jsx`:

```jsx
import React from 'react';
import { statsTableBands } from '../data/statsTableData';
import { toStatsList } from '../lib/statsList';

const TONE = {
  orange: 'var(--gradient-primary)',
  blue: 'var(--gradient-blue)',
  gold: 'linear-gradient(135deg, #FFD34D, #FFB21E)',
  navy: 'linear-gradient(135deg, #1B2A55, #0E1A33)'
};

// Shown instead of the wide table on phones (CSS: .stats-list / .stats-table-desktop)
export default function StatsList() {
  return (
    <div className="stats-list">
      {toStatsList(statsTableBands).map((g) => (
        <div key={g.label || 'other'} className="stats-list-group">
          {g.label && (
            <div className="stats-list-head" style={{ background: TONE[g.tone] || TONE.navy }}>
              {g.label}
            </div>
          )}
          <ul>
            {g.rows.map((r) => (
              <li key={r.label}>
                <span>{r.label}</span>
                <strong data-count>{r.count}</strong>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 6: Render both views in `StatsTable.jsx`**

Add `import StatsList from './StatsList';`. Change

```jsx
        <div style={{ display: 'grid', gap: '20px' }}>
          {statsTableBands.map((groups, i) => (
            <StatsBand key={groups[0].label} groups={groups} index={i} />
          ))}
        </div>
```

to

```jsx
        <div className="stats-table-desktop" style={{ display: 'grid', gap: '20px' }}>
          {statsTableBands.map((groups, i) => (
            <StatsBand key={groups[0].label} groups={groups} index={i} />
          ))}
        </div>
        <StatsList />
```

- [ ] **Step 7: CSS (append)**

```css
.stats-list { display: none; }

@media (max-width: 767px) {
  .stats-table-desktop { display: none !important; }
  .stats-list { display: grid; gap: 14px; }
  .stats-list-group {
    border-radius: 18px;
    overflow: hidden;
    background: #ffffff;
    border: 1px solid var(--color-border-subtle);
    box-shadow: 0 16px 32px -26px rgba(14, 26, 51, 0.45);
  }
  .stats-list-head { padding: 12px 16px; color: #ffffff; font-weight: 700; font-size: 16px; }
  .stats-list ul { list-style: none; margin: 0; padding: 4px 16px; }
  .stats-list li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 10px 0;
    font-size: 15px;
    color: var(--color-ink-900);
  }
  .stats-list li + li { border-top: 1px solid var(--color-border-subtle); }
  .stats-list strong { font-size: 22px; font-weight: 800; color: var(--color-primary); font-variant-numeric: tabular-nums; }
}
```

- [ ] **Step 8: Run tests and re-run the audit**

Run: `npm test`. Expected: all pass. Re-run the audit. Expected: no "stats-table" failures.

- [ ] **Step 9: Commit**

```bash
git add src/lib/statsList.js src/lib/statsList.test.js src/components/StatsList.jsx src/components/StatsTable.jsx src/styles/index.css
git commit -m "feat(mobile): stats table as a list on phones"
```

---

### Task 5: Topic cards two per row at 360 px; readable small labels

**Files:**
- Modify: `src/components/Topics.jsx:189`
- Modify: `src/styles/index.css` (append)

- [ ] **Step 1: Fix the grid**

In `Topics.jsx` change

```jsx
            // 150px keeps two cards per row on a phone (8 cards in 4 rows instead of 8)
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
```

to

```jsx
            // 140px keeps two cards per row down to 320px phones (8 cards in 4 rows)
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
```

- [ ] **Step 2: Raise the smallest labels to 12px (append to CSS)**

The 11px "กลุ่มสาขาวิชา" label belongs to the stats table, which Task 4 already hides on phones. The other 11px text is the "ขณะนี้" badge: in `Schedule.jsx` (about line 148) add `className="schedule-now"` to the element that renders `ขณะนี้`. Then append:

```css
@media (max-width: 767px) {
  .schedule-now { font-size: 12px !important; }
}
```

(The news tags are already 12px; the audit allows 12px.)

- [ ] **Step 3: Re-run the audit**

Expected: no "topics" or "text" failures at 360.

- [ ] **Step 4: Commit**

```bash
git add src/components/Topics.jsx src/components/Schedule.jsx src/styles/index.css
git commit -m "fix(mobile): two topic cards per row at 360px; 12px schedule badge"
```

---

### Task 6: Compact topic modal header

**Files:**
- Modify: `src/components/TopicModal.jsx` (header `<div className="on-dark">` at about line 134; description `<p>` at about line 255; groups `<ul aria-label="รายการแข่งขันในประเภทนี้">` at about line 268)
- Modify: `src/styles/index.css` (append)

- [ ] **Step 1: Class hooks**

- Header div: change `className="on-dark"` to `className="on-dark topic-modal-head"`.
- Description `<p>` that renders `{topic.desc}`: add `className="topic-modal-desc"`.
- Groups `<ul>`: add `className="topic-modal-groups"`.

- [ ] **Step 2: CSS (append)**

```css
@media (max-width: 767px) {
  .topic-modal-head { padding: 22px 20px 0 !important; }
  .topic-modal-head h2 { font-size: 26px !important; line-height: 1.2 !important; }

  /* The description appears only here (no tab repeats it), so keep it whole; just tighten it */
  .topic-modal-desc {
    margin: 10px 0 14px !important;
    font-size: 14px !important;
    line-height: 1.55 !important;
  }

  /* Competition chips: one swipeable row instead of a 5-line stack */
  .topic-modal-groups {
    flex-wrap: nowrap !important;
    overflow-x: auto;
    margin: 0 -20px 14px !important;
    padding: 0 20px !important;
    scrollbar-width: none;
  }
  .topic-modal-groups li { flex: none; }
}
```

- [ ] **Step 3: Re-run the audit**

Expected: no "modal" failure. If a topic with a long description still pushes the tabs below 800px, open it at 360 px and reduce `.topic-modal-desc` to 13px before considering any text cut.

- [ ] **Step 4: Commit**

```bash
git add src/components/TopicModal.jsx src/styles/index.css
git commit -m "feat(mobile): compact topic modal header so tabs show on the first screen"
```

---

### Task 7: Venues: pins in view and a building list (TDD helper)

**Files:**
- Create: `src/lib/venueBuildings.js`, `src/lib/venueBuildings.test.js`
- Create: `src/components/VenueList.jsx`
- Modify: `src/components/Venues.jsx`
- Modify: `src/styles/index.css` (append)

- [ ] **Step 1: Write the failing test**

`src/lib/venueBuildings.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { buildingsWithTopics, mapScrollLeft } from './venueBuildings';
import { venueBuildings } from '../data/venuesData';

describe('buildingsWithTopics', () => {
  it('returns every building on the map, in order', () => {
    expect(buildingsWithTopics().map(b => b.code)).toEqual(venueBuildings.map(b => b.code));
  });

  it('gives each building a topics array', () => {
    buildingsWithTopics().forEach(b => expect(Array.isArray(b.topics)).toBe(true));
  });
});

describe('mapScrollLeft', () => {
  const pins = [{ x: 30 }, { x: 57 }];

  it('centres the pins in the visible box', () => {
    // map 720 wide, box 312: pins span 216..410, centre 313 → scroll 313 - 156 = 157
    expect(mapScrollLeft(pins, 720, 312)).toBe(157);
  });

  it('never scrolls past either edge', () => {
    expect(mapScrollLeft([{ x: 2 }], 720, 312)).toBe(0);
    expect(mapScrollLeft([{ x: 99 }], 720, 312)).toBe(720 - 312);
  });

  it('does not scroll when the map fits', () => {
    expect(mapScrollLeft(pins, 1000, 1000)).toBe(0);
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run src/lib/venueBuildings.test.js`
Expected: FAIL, cannot resolve `./venueBuildings`.

- [ ] **Step 3: Implement (moves the data code out of `Venues.jsx`)**

`src/lib/venueBuildings.js`:

```js
import { topicsData } from '../data/topicsData';
import { venueBuildings } from '../data/venuesData';

// One entry per competition. A card's groups are listed separately only when they have their
// own venue (e.g. the arts competitions); otherwise the card appears once, at its building.
const competitions = topicsData.flatMap((t) =>
  t.groups?.some((g) => g.buildingCode)
    ? t.groups.map((g) => ({
        id: `${t.id}-${g.name}`,
        name: g.name,
        icon: t.icon,
        buildingCode: g.buildingCode || t.buildingCode,
        building: g.building || t.building,
        date: g.date || t.date
      }))
    : [t]
);

export const buildingsWithTopics = () =>
  venueBuildings.map((b) => ({
    ...b,
    topics: competitions.filter((c) => c.buildingCode === b.code)
  }));

// Horizontal scroll that centres the pins (x in % of the map) in a box `boxWidth` wide.
export function mapScrollLeft(pins, mapWidth, boxWidth) {
  const max = mapWidth - boxWidth;
  if (max <= 0 || !pins.length) return 0;
  const xs = pins.map((p) => (p.x / 100) * mapWidth);
  const centre = (Math.min(...xs) + Math.max(...xs)) / 2;
  return Math.round(Math.min(max, Math.max(0, centre - boxWidth / 2)));
}
```

- [ ] **Step 4: Run it to see it pass**

Run: `npx vitest run src/lib/venueBuildings.test.js`
Expected: `5 passed`.

- [ ] **Step 5: The building list**

`src/components/VenueList.jsx`:

```jsx
import React from 'react';

// Phones: the same information as the map tooltips, as a list under the map.
export default function VenueList({ buildings }) {
  return (
    <ul className="venue-list">
      {buildings.map((b) => (
        <li key={b.code}>
          <div className="venue-list-head">
            <span className="icon" aria-hidden="true">location_on</span>
            อาคาร {b.code}{b.cb && ` (${b.cb})`}
          </div>
          {b.topics.length === 0 ? (
            <p className="venue-list-empty">ยังไม่มีการแข่งขัน</p>
          ) : (
            <ul>
              {b.topics.map((t) => (
                <li key={t.id}>
                  <strong>{t.name}</strong>
                  <span>{t.building} · {t.date}</span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
```

- [ ] **Step 6: Use the helpers in `Venues.jsx`**

1. Replace the imports of `topicsData` and `venueBuildings` and delete the `competitions` and `buildings` constants. Add:

```jsx
import React, { useState, useRef, useEffect } from 'react';
import { venuesIsSample } from '../data/venuesData';
import { buildingsWithTopics, mapScrollLeft } from '../lib/venueBuildings';
import VenueList from './VenueList';
import SampleBadge from './SampleBadge';

const buildings = buildingsWithTopics();
```

2. Inside the component, after `useState`:

```jsx
  const scrollerRef = useRef(null);

  // Phones: the map is wider than the screen, so start scrolled to where the pins are
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const centre = () => { el.scrollLeft = mapScrollLeft(buildings, el.scrollWidth, el.clientWidth); };
    centre();
    window.addEventListener('resize', centre);
    return () => window.removeEventListener('resize', centre);
  }, []);
```

3. On the map box `<div className="reveal" style={{ ... overflowX: 'auto' ... }}>` add `ref={scrollerRef}` and change the class to `className="reveal venue-map-scroller"`.
4. On each marker `<button type="button" aria-label={...}>` add `className="venue-pin"`.
5. After the closing `</div>` of the map box (still inside `<div style={{ maxWidth: '1100px', margin: '0 auto' }}>`), add `<VenueList buildings={buildings} />`.
6. Change the subtitle text to fit both: `แตะรหัสอาคารบนแผนที่ หรือดูรายการด้านล่าง เพื่อดูว่าแต่ละอาคารมีการแข่งขันอะไรบ้าง` (shown on desktop too; the list is hidden there, so on desktop keep the old text by rendering both spans with classes `only-desktop` / `only-phone`):

```jsx
        <p className="section-subtitle">
          <span className="only-desktop">ชี้หรือแตะที่รหัสอาคารบนแผนที่เพื่อดูว่าแต่ละอาคารมีการแข่งขันอะไรบ้าง</span>
          <span className="only-phone">เลื่อนแผนที่เพื่อดูอาคาร หรือดูรายการการแข่งขันของแต่ละอาคารด้านล่าง</span>
        </p>
```

- [ ] **Step 7: CSS (append)**

```css
.venue-list,
.only-phone { display: none; }

@media (max-width: 767px) {
  .only-desktop { display: none; }
  .only-phone { display: inline; }

  .venue-pin { min-height: 44px; padding: 8px 12px 8px 9px !important; font-size: 14px !important; }

  .venue-list {
    display: grid;
    gap: 12px;
    list-style: none;
    margin: 18px 0 0;
    padding: 0;
  }
  .venue-list > li {
    background: #ffffff;
    border: 1px solid var(--color-border-subtle);
    border-radius: 18px;
    padding: 14px 16px;
  }
  .venue-list-head { display: flex; align-items: center; gap: 6px; font-weight: 700; font-size: 16px; color: var(--color-ink-900); }
  .venue-list-head .icon { color: var(--color-primary); font-size: 20px; }
  .venue-list ul { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 8px; }
  .venue-list ul li { display: flex; flex-direction: column; font-size: 14px; }
  .venue-list ul li span { color: var(--color-ink-400); font-size: 13px; }
  .venue-list-empty { margin: 6px 0 0; color: var(--color-ink-400); font-size: 14px; }
}
```

- [ ] **Step 8: Run tests and re-run the audit**

Run: `npm test`, expected all pass. Re-run the audit, expected no "venues" failures. On desktop, check the map tooltips still open on hover exactly as before.

- [ ] **Step 9: Commit**

```bash
git add src/lib/venueBuildings.js src/lib/venueBuildings.test.js src/components/VenueList.jsx src/components/Venues.jsx src/styles/index.css
git commit -m "feat(mobile): venue pins start in view and a building list on phones"
```

---

### Task 8: Compact news cards

**Files:**
- Modify: `src/components/NewsDownloads.jsx` (thumbnail `<div>` after `{/* Card Thumbnail Placeholder */}`, about line 48)
- Modify: `src/styles/index.css` (append)

- [ ] **Step 1: Class hook**

Add `className="news-thumb"` to the `<div>` directly after `{/* Card Thumbnail Placeholder */}`.

- [ ] **Step 2: CSS (append)**

```css
@media (max-width: 767px) {
  /* Placeholder images add 165px per card without information; show a slim banner with the tag */
  .news-thumb { aspect-ratio: auto !important; height: 56px; }
  .news-thumb > *:not(span) { display: none; }
  .news-card { border-radius: 18px !important; }
  .news-open-btn { min-height: 44px; padding: 10px 16px !important; font-size: 14px !important; }
}
```

When real news images arrive, revisit this: a 16:9 thumbnail at 360 px is about 175 px tall, so the 1700 px audit limit would then need to rise.

- [ ] **Step 3: Re-run the audit**

Expected: no "news" failure and no `news-open-btn` tap failure.

- [ ] **Step 4: Commit**

```bash
git add src/components/NewsDownloads.jsx src/styles/index.css
git commit -m "feat(mobile): compact news cards on phones"
```

---

### Task 9: Remaining tap targets (banner dots, footer links)

**Files:**
- Modify: `src/components/BannerSlider.jsx` (dot `<button>`, about line 198)
- Modify: `src/components/Footer.jsx` (links `<div>` at about line 52)
- Modify: `src/styles/index.css` (append)

- [ ] **Step 1: Banner dots: 44 px hit area, same look**

Replace the dot `<button ... style={{ width: ..., height: '10px', ... }} />` with a transparent 44×44 button holding the visible dot:

```jsx
                <button
                  key={banner.id}
                  type="button"
                  className="banner-dot"
                  aria-label={`ไปที่แบนเนอร์ ${banner.title}`}
                  aria-current={i === index}
                  onClick={() => goTo(i)}
                  style={{ width: '44px', height: '44px', padding: 0, display: 'grid', placeItems: 'center', background: 'transparent' }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      display: 'block',
                      width: i === index ? '28px' : '10px',
                      height: '10px',
                      borderRadius: '999px',
                      backgroundColor: i === index ? '#ffffff' : 'rgba(255, 255, 255, 0.55)',
                      boxShadow: '0 2px 6px rgba(0, 0, 0, 0.25)',
                      transition: 'width 0.3s ease, background-color 0.3s ease'
                    }}
                  />
                </button>
```

In the dots' container style change `gap: '8px'` to `gap: 0` and `bottom: '14px'` to `bottom: '0px'`, so the dots stay where they were visually.

- [ ] **Step 2: Footer links**

In `Footer.jsx`, add `className="footer-links"` to the `<div>` that holds the five `<a href="#...">` links. Append:

```css
@media (max-width: 767px) {
  .footer-links { flex-wrap: wrap; gap: 0 !important; }
  .footer-links a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    min-width: 44px;
    padding: 0 12px;
  }
}
```

- [ ] **Step 3: Re-run the audit**

Expected: `PASS: landing mobile audit`.

- [ ] **Step 4: Commit**

```bash
git add src/components/BannerSlider.jsx src/components/Footer.jsx src/styles/index.css
git commit -m "fix(mobile): 44px tap targets for banner dots and footer links"
```

---

### Task 10: Verify and release

- [ ] **Step 1: All checks**

```bash
npm test
npm run build && npx vite preview --port 4317 --strictPort   # terminal 1
npm run audit:mobile                                         # terminal 2
```

Expected: tests pass, `PASS: landing mobile audit`.

- [ ] **Step 2: Desktop regression by eye (1280 px and 1024 px)**

Compare with the live site: the hero logo, the fanned stat cards, the circuit topic layout, the stats table, map tooltips on hover, the news images and the banner dots all look as before.

- [ ] **Step 3: Real phones (Android Chrome + iPhone Safari)**

- [ ] First screen shows the title and both buttons; "เข้าสู่ระบบ" opens the portal in a new tab
- [ ] Banner swipes; dots are easy to tap
- [ ] Stats: 2×2 cards + total; the list shows all 17 counts
- [ ] Topics: 2 per row; a popup shows the tabs without scrolling; the chips row swipes; close works
- [ ] Venues: all 5 pins visible on load; the list matches the pins
- [ ] News, universities, sponsors, footer: nothing cut off; links easy to tap
- [ ] Rotate to landscape: nothing breaks

- [ ] **Step 4: Update the review document**

In `../data/Thailand Teaching Academy 13th - Prototype Update.md` ("ข้อจำกัด ณ ปัจจุบัน"), change the Landing Page line to say it now supports phones and tablets.

- [ ] **Step 5: Deploy**

Push to `main`; the existing workflow (`.github/workflows/deploy.yml`) builds and deploys to tta.cmm.works. Repeat the phone checklist on the live URL.
