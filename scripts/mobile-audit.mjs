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
    const scroller = document.querySelector('.venue-map-scroller');
    if (!scroller) return -1;
    const box = scroller.getBoundingClientRect();
    return [...document.querySelectorAll('.venue-pin')].filter(p => {
      const r = p.getBoundingClientRect();
      return r.left < box.left || r.right > box.right;
    }).length;
  });
  if (pinsHidden === -1) fail(at('venues'), 'map scroller missing');
  else if (pinsHidden) fail(at('venues'), `${pinsHidden} building pin(s) outside the visible map`);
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
