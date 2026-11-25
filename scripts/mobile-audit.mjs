// Landing page mobile acceptance test. Needs a running build:
//   npm run build && npx vite preview --port 4317 --strictPort
//   npm run audit:mobile            (LANDING_URL overrides http://localhost:4317)
// CHROME_PATH overrides the Chromium in %LOCALAPPDATA%\ms-playwright.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { venueBuildings } from '../src/data/venuesData.js';
import { showSections } from '../src/data/sectionsData.js';
import { bannersData } from '../src/data/bannersData.js';

// Dots only show when the slider has more than one slide
const bannerSlides = bannersData.filter((b) => !b.hidden).length;

const BASE = process.env.LANDING_URL || 'http://localhost:4317';
const VH = 800;
const findChrome = () => {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const root = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  const num = d => parseInt(d.split('-')[1], 10);
  const dir = fs.existsSync(root) && fs.readdirSync(root).filter(d => /^chromium-\d+$/.test(d)).sort((a, b) => num(a) - num(b)).pop();
  if (!dir) throw new Error('No Chromium found; set CHROME_PATH');
  return path.join(root, dir, 'chrome-win64', 'chrome.exe');
};

const failures = [];
const fail = (where, msg) => failures.push(`${where}: ${msg}`);

async function openPage(browser, width) {
  const phone = width < 768;
  // reducedMotion: the app turns animations off for it, so measurements are stable
  const ctx = await browser.newContext({ viewport: { width, height: VH }, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce' });
  try {
    await ctx.addInitScript(() => sessionStorage.setItem('tta-splash-seen', '1')); // skip the intro
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: 'networkidle' });
    // Scroll through once so every .reveal block has played
    const h = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < h; y += 600) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(80); }
    await page.evaluate(() => scrollTo(0, 0));
    return { ctx, page };
  } catch (err) {
    await ctx.close();
    throw err;
  }
}

// Absence is detected explicitly; other errors are not swallowed.
const shown = async (page, sel) => {
  const el = await page.$(sel);
  if (!el) return false;
  return el.evaluate(e => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0);
};
const height = async (page, sel) => {
  const el = await page.$(sel);
  if (!el) return -1;
  return el.evaluate(e => Math.round(e.getBoundingClientRect().height));
};

const browser = await chromium.launch({ executablePath: findChrome() });
try {
  for (const w of [360, 390]) {
    const at = s => `${s}@${w}`;
    let opened;
    try {
      opened = await openPage(browser, w);
    } catch (err) {
      fail(at('run'), err.message.split('\n')[0]);
      continue;
    }
    const { ctx, page } = opened;
    try {
      const over = await page.evaluate(vw => document.documentElement.scrollWidth - vw, w);
      if (over > 0) fail(at('page'), `scrolls sideways by ${over}px`);

      // 1 Hero fits one screen; the big logo is hidden (navbar has it)
      if (await shown(page, '.hero-visual')) fail(at('hero'), 'big logo still shown');
      const heroH = await height(page, '#home');
      if (heroH === -1) fail(at('hero'), '#home missing');
      else if (heroH > VH) fail(at('hero'), `hero is ${heroH}px tall (max ${VH})`);

      // Hidden sections must not render at all
      for (const [key, sel] of [['stats', '.stat-card'], ['statsTable', '.stats-list'], ['news', '#news'], ['sponsors', '#sponsors']]) {
        if (!showSections[key] && (await page.$(sel))) fail(at(key), `${sel} is on the page but the section is hidden`);
      }

      // 2 Stats cards: two per row
      if (showSections.stats) {
      const statCols = await page.$$eval('.stat-card', els => new Set(els.slice(0, 4).map(e => Math.round(e.getBoundingClientRect().left))).size);
      if (statCols !== 2) fail(at('stats'), `stat cards use ${statCols} column(s), want 2`);
      }

      // 3 Stats table: phone list instead of the wide table, all 17 counts
      if (showSections.statsTable) {
      if (await shown(page, '.stats-table-desktop')) fail(at('stats-table'), 'wide table still shown');
      if (!(await shown(page, '.stats-list'))) fail(at('stats-table'), 'phone list not shown');
      const statRows = await page.$$eval('.stats-list [data-count]', els => els.length);
      if (statRows !== 17) fail(at('stats-table'), `phone list has ${statRows} counts, want 17`);
      }

      // 4 Topics: two per row
      const topicCols = await page.$$eval('.topics-mobile-grid [role=button]', els => new Set(els.map(e => Math.round(e.getBoundingClientRect().left))).size);
      if (topicCols !== 2) fail(at('topics'), `topic cards use ${topicCols} column(s), want 2`);

      // 6 Venues: every pin visible inside the map box on load, and a building list
      const pins = await page.evaluate(() => {
        const scroller = document.querySelector('.venue-map-scroller');
        const all = [...document.querySelectorAll('.venue-pin')];
        if (!scroller) return { missing: true, count: all.length, outside: 0 };
        const box = scroller.getBoundingClientRect();
        const outside = all.filter(p => {
          const r = p.getBoundingClientRect();
          return r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom;
        }).length;
        return { missing: false, count: all.length, outside };
      });
      if (pins.missing) fail(at('venues'), 'map scroller missing');
      if (pins.count !== venueBuildings.length) fail(at('venues'), `found ${pins.count} building pin(s), want ${venueBuildings.length}`);
      if (!pins.missing && pins.outside) fail(at('venues'), `${pins.outside} building pin(s) outside the visible map`);
      if (!(await shown(page, '.venue-list'))) fail(at('venues'), 'building list not shown');
      const venueItems = await page.$$eval('.venue-list > li', els => els.length);
      if (venueItems !== venueBuildings.length) fail(at('venues'), `building list has ${venueItems} items, want ${venueBuildings.length}`);

      // 7 News: compact cards
      if (showSections.news) {
      const newsH = await height(page, '#news');
      if (newsH === -1) fail(at('news'), '#news missing');
      // 6 cards with full descriptions; was ~2950px before
      else if (newsH > 1750) fail(at('news'), `news section is ${newsH}px tall (max 1750)`);
      }

      // 8 Tap targets >= 44 px (visual size may stay small; the hit area must not)
      const tapTargets = [...(bannerSlides > 1 ? ['.banner-dot'] : []), '.venue-pin', ...(showSections.news ? ['.news-open-btn'] : []), '.footer-links a'];
      for (const sel of tapTargets) {
        const found = await page.$$eval(sel, els => els
          .map(e => ({ e, r: e.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 0 && r.height > 0)
          .map(({ e, r }) => ({ name: (e.getAttribute('class') || '').split(' ')[0] || e.tagName, w: Math.round(r.width), h: Math.round(r.height) })));
        if (!found.length) { fail(at('tap'), `no visible ${sel}`); continue; }
        const bad = new Set(found.filter(f => f.w < 44 || f.h < 44).map(f => `${f.name} ${f.w}x${f.h}`));
        bad.forEach(b => fail(at('tap'), b));
      }

      // 9 No body text under 12px
      const tiny = await page.$$eval('body *', els => els.filter(e => {
        if (!e.offsetWidth) return false;
        const hasText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
        return hasText && parseFloat(getComputedStyle(e).fontSize) < 12;
      }).map(e => e.textContent.trim().slice(0, 15)));
      [...new Set(tiny)].forEach(t => fail(at('text'), `under 12px: "${t}"`));

      // 5 Topic modal: tabs visible on the first screen
      await page.locator('.topics-mobile-grid [role=button]').first().click({ timeout: 5000 });
      await page.waitForSelector('[role=dialog] [role=tablist]', { timeout: 5000 });
      const tabsBottom = await page.$eval('[role=dialog] [role=tablist]', e => e.getBoundingClientRect().bottom);
      if (tabsBottom > VH) fail(at('modal'), `tabs end at ${Math.round(tabsBottom)}px, below the first screen`);
      await page.keyboard.press('Escape');
    } catch (err) {
      fail(at('run'), err.message.split('\n')[0]);
    } finally {
      await ctx.close();
    }
  }

  // Desktop unchanged: desktop views shown, phone views hidden
  try {
    const { ctx, page } = await openPage(browser, 1280);
    try {
      for (const sel of ['.hero-visual', ...(showSections.statsTable ? ['.stats-table-desktop'] : []), '.topics-desktop-circuit']) {
        if (!(await shown(page, sel))) fail(`${sel}@1280`, 'missing on desktop');
      }
      for (const sel of ['.stats-list', '.venue-list']) {
        if (await shown(page, sel)) fail(`${sel}@1280`, 'phone view visible on desktop');
      }
    } finally {
      await ctx.close();
    }
  } catch (err) {
    fail('run@1280', err.message.split('\n')[0]);
  }
} finally {
  await browser.close();
}

if (failures.length) {
  console.log(`FAIL (${failures.length})`);
  failures.forEach(f => console.log('  - ' + f));
  process.exit(1);
}
console.log('PASS: landing mobile audit');
