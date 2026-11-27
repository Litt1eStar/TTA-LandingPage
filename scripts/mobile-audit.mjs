// Landing page responsive acceptance test across the full device matrix.
// Needs a running build:
//   npm run build && npx vite preview --port 4317 --strictPort
//   npm run audit:responsive        (LANDING_URL overrides http://localhost:4317)
//   node scripts/mobile-audit.mjs --baseline   (captures audit-shots/baseline/ if needed)
// CHROME_PATH overrides the Chromium in %LOCALAPPDATA%\ms-playwright.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { venueBuildings } from '../src/data/venuesData.js';
import { showSections } from '../src/data/sectionsData.js';

const BASE = process.env.LANDING_URL || 'http://localhost:4317';
const CAPTURE_BASELINE = process.argv.includes('--baseline') || process.env.AUDIT_BASELINE === '1';
const BASELINE_ONLY = process.argv.includes('--baseline-only');

const MATRIX = [
  // Small phone
  [320, 640],
  [360, 780],
  // Phone
  [390, 844],
  [430, 932],
  // Landscape phone
  [667, 375],
  [844, 390],
  // Small tablet / foldable
  [600, 960],
  // Tablet portrait
  [768, 1024],
  [820, 1180],
  // Tablet landscape / small laptop
  [1024, 768],
  [1180, 820],
  // Laptop
  [1280, 800],
  [1366, 768],
  // Desktop
  [1440, 900],
  [1920, 1080]
];

// ONLY=320x640,1024x768 runs a subset of the matrix
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
if (ONLY.length) MATRIX.splice(0, MATRIX.length, ...MATRIX.filter(([w, h]) => ONLY.includes(`${w}x${h}`)));

const MOTIONS = ['reduce', 'no-preference'];

const findChrome = () => {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const root = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  const num = (d) => parseInt(d.split('-')[1], 10);
  const dir =
    fs.existsSync(root) &&
    fs
      .readdirSync(root)
      .filter((d) => /^chromium-\d+$/.test(d))
      .sort((a, b) => num(a) - num(b))
      .pop();
  if (!dir) throw new Error('No Chromium found; set CHROME_PATH');
  return path.join(root, dir, 'chrome-win64', 'chrome.exe');
};

const BASELINE_DIR = path.resolve('audit-shots', 'baseline');
const AFTER_DIR = path.resolve('audit-shots', 'after');
fs.mkdirSync(BASELINE_DIR, { recursive: true });
fs.mkdirSync(AFTER_DIR, { recursive: true });

const failures = [];
const fail = (where, msg) => failures.push(`${where}: ${msg}`);

async function openPage(browser, width, height, reducedMotion) {
  const isTouchDevice = width < 1024;
  const ctx = await browser.newContext({
    viewport: { width, height },
    isMobile: isTouchDevice,
    hasTouch: isTouchDevice,
    reducedMotion
  });
  try {
    await ctx.addInitScript(() => sessionStorage.setItem('tta-splash-seen', '1'));
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000); // full-page screenshots of the long page can take several seconds
    await page.goto(BASE, { waitUntil: 'networkidle' });
    // Scroll through once so every .reveal block and lazy image has played
    const h = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < h; y += 800) {
      await page.evaluate((v) => scrollTo(0, v), y);
      await page.waitForTimeout(30);
    }
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(80);
    return { ctx, page };
  } catch (err) {
    await ctx.close();
    throw err;
  }
}

const shown = async (page, sel) => {
  const el = await page.$(sel);
  if (!el) return false;
  return el.evaluate((e) => {
    const cs = getComputedStyle(e);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0 && e.getBoundingClientRect().height > 0;
  });
};

const height = async (page, sel) => {
  const el = await page.$(sel);
  if (!el) return -1;
  return el.evaluate((e) => Math.round(e.getBoundingClientRect().height));
};

// Runs rules 1–4 inside a root selector ('body', '#mobile-menu', '[role=dialog]')
async function runGenericRules(page, width, height, rootSelector, wherePrefix, checkAllRules = true) {
  const results = await page.evaluate(
    ({ vw, rootSel }) => {
      const issues = {
        pageOver: 0,
        elemOver: [],
        textClip: [],
        tinyText: [],
        smallBodyText: [],
        smallTap: []
      };

      const root = document.querySelector(rootSel);
      if (!root) return issues;

      if (rootSel === 'body') {
        const diff = document.documentElement.scrollWidth - vw;
        if (diff > 0) issues.pageOver = diff;
      }

      const isVisible = (el) => {
        if (!el || !(el instanceof HTMLElement)) return false;
        if (el.closest('.sr-only, .skip-link')) return false;
        if (el.getAttribute('aria-hidden') === 'true') {
          if (el.matches('button, a, [role="group"], [role="button"]') || el.closest('[aria-hidden="true"]')) return false;
        }
        let cur = el;
        while (cur && cur !== document.documentElement) {
          const cs = getComputedStyle(cur);
          if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
          if (cs.pointerEvents === 'none' && cur.matches('header, button')) return false;
          if (cur.getAttribute('aria-hidden') === 'true' && cur.matches('[role="group"], button')) return false;
          cur = cur.parentElement;
        }
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };

      const inHorizontalScroller = (el) => {
        let cur = el.parentElement;
        while (cur && cur !== document.body && cur !== document.documentElement) {
          const cs = getComputedStyle(cur);
          if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') return true;
          if ((cs.overflowX === 'hidden' || cs.overflow === 'hidden') && cur.closest('[aria-roledescription="carousel"]')) {
            return true;
          }
          cur = cur.parentElement;
        }
        return false;
      };

      const describe = (el) => {
        const cls = (el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean)[0];
        const txt = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 22);
        const tag = el.tagName.toLowerCase();
        return `${tag}${cls ? '.' + cls : ''}${txt ? `("${txt}")` : ''}`;
      };

      const all = [root, ...root.querySelectorAll('*')];

      for (const el of all) {
        if (el.classList?.contains('sr-only')) continue;
        if (!isVisible(el)) continue;

        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);

        // Rule 1: Element past right edge (unless inside horizontal scroller or decorative pointer-events:none)
        if (cs.pointerEvents !== 'none' && !inHorizontalScroller(el)) {
          if (Math.round(r.right) > vw + 1 || Math.round(r.left) < -1) {
            const hasDirectText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
            if (hasDirectText || el.matches('button, a, [role=button], img, input')) {
              issues.elemOver.push(`${describe(el)} [${Math.round(r.left)}..${Math.round(r.right)} vs ${vw}]`);
            }
          }
        }

        // Direct text check for Rules 2 & 3
        const hasDirectText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        const isIcon = el.classList.contains('icon') || el.classList.contains('material-symbols-outlined');

        if (hasDirectText && !isIcon) {
          const textSample = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 24);

          // Rule 2: No element with text overflows its box (scrollWidth > clientWidth with overflow: hidden/clip or ellipsis)
          const ox = cs.overflowX;
          const hasEllipsis = cs.textOverflow === 'ellipsis';
          if ((ox === 'hidden' || ox === 'clip' || hasEllipsis) && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1) {
            issues.textClip.push(`"${textSample}" (${el.scrollWidth}>${el.clientWidth})`);
          }

          // Rule 3: Every visible text >= 12px; body & paragraph text >= 14px below 768px
          const fs = parseFloat(cs.fontSize);
          if (fs < 12) {
            issues.tinyText.push(`"${textSample}" (${fs.toFixed(1)}px)`);
          } else if (vw < 768 && el.matches('p, .section-subtitle, .topic-modal-desc, .venue-list-empty') && fs < 14) {
            issues.smallBodyText.push(`"${textSample}" (${fs.toFixed(1)}px)`);
          }
        }

        // Rule 4: Every interactive element (a, button, [role=button]) >= 44x44px below 1024px
        if (vw < 1024 && el.matches('a, button, [role="button"]')) {
          if (el.parentElement?.closest('a, button, [role="button"]')) continue;
          const w = Math.round(r.width);
          const h = Math.round(r.height);
          if (w < 44 || h < 44) {
            issues.smallTap.push(`${describe(el)} ${w}x${h}`);
          }
        }
      }

      return issues;
    },
    { vw: width, rootSel: rootSelector }
  );

  if (results.pageOver > 0) {
    fail(`${wherePrefix}/page`, `scrolls sideways by ${results.pageOver}px`);
  }
  if (checkAllRules) {
    [...new Set(results.elemOver)].slice(0, 5).forEach((m) => fail(`${wherePrefix}/overflow`, m));
    [...new Set(results.textClip)].forEach((m) => fail(`${wherePrefix}/clip`, m));
    [...new Set(results.tinyText)].forEach((m) => fail(`${wherePrefix}/text<12`, m));
    [...new Set(results.smallBodyText)].forEach((m) => fail(`${wherePrefix}/body<14`, m));
    [...new Set(results.smallTap)].forEach((m) => fail(`${wherePrefix}/tap<44`, m));
  }
}

const browser = await chromium.launch({ executablePath: findChrome() });
try {
  for (const [w, h] of MATRIX) {
    const vpName = `${w}x${h}`;

    for (const motion of MOTIONS) {
      if (BASELINE_ONLY && motion !== 'reduce') continue;

      const isReduce = motion === 'reduce';
      const at = (s) => `${s}@${vpName}${isReduce ? '' : '(motion)'}`;
      let opened;
      try {
        opened = await openPage(browser, w, h, motion);
      } catch (err) {
        fail(at('run'), err.message.split('\n')[0]);
        continue;
      }

      const { ctx, page } = opened;
      try {
        // Capture screenshots on reducedMotion pass (and motion pass into after/)
        if (isReduce) {
          const baseShot = path.join(BASELINE_DIR, `${vpName}.png`);
          if (CAPTURE_BASELINE || !fs.existsSync(baseShot)) {
            await page.screenshot({ path: baseShot, fullPage: true });
          }
          if (!BASELINE_ONLY) {
            const afterShot = path.join(AFTER_DIR, `${vpName}.png`);
            await page.screenshot({ path: afterShot, fullPage: true });
          }
        } else if (!BASELINE_ONLY) {
          const motionShot = path.join(AFTER_DIR, `${vpName}-motion.png`);
          await page.screenshot({ path: motionShot, fullPage: true });
        }

        if (BASELINE_ONLY) continue;

        // Generic rules 1–4 across the page
        await runGenericRules(page, w, h, 'body', at('body'), isReduce);

        // Only run structural, state, and anchor checks once per viewport (on reducedMotion)
        if (!isReduce) continue;

        // Hidden sections must not render at all
        for (const [key, sel] of [
          ['stats', '.stat-card'],
          ['statsTable', '.stats-list'],
          ['news', '#news'],
          ['sponsors', '#sponsors']
        ]) {
          if (!showSections[key] && (await page.$(sel))) {
            fail(at(key), `${sel} is on the page but the section is hidden`);
          }
        }

        // Hero checks: on phones (< 768) or landscape phones (h <= 430), hero fits one screen & big logo is hidden
        if (w < 768 || h <= 430) {
          if (await shown(page, '.hero-visual')) fail(at('hero'), 'big logo still shown on phone/landscape phone');
          const heroH = await height(page, '#home');
          if (heroH === -1) fail(at('hero'), '#home missing');
          else if (heroH > h) fail(at('hero'), `hero is ${heroH}px tall (max ${h})`);
        } else if (w === 1024 && h === 768) {
          const heroH = await height(page, '#home');
          if (heroH > h) fail(at('hero'), `hero is ${heroH}px tall (max ${h})`);
        }

        // Venues check on phone portrait (< 768)
        if (w < 768) {
          const pins = await page.evaluate(() => {
            const scroller = document.querySelector('.venue-map-scroller');
            const all = [...document.querySelectorAll('.venue-pin')];
            if (!scroller) return { missing: true, count: all.length, outside: 0 };
            const box = scroller.getBoundingClientRect();
            const outside = all.filter((p) => {
              const r = p.getBoundingClientRect();
              return r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom;
            }).length;
            return { missing: false, count: all.length, outside };
          });
          if (pins.missing) fail(at('venues'), 'map scroller missing');
          if (pins.count !== venueBuildings.length) {
            fail(at('venues'), `found ${pins.count} building pin(s), want ${venueBuildings.length}`);
          }
          if (!pins.missing && pins.outside) {
            fail(at('venues'), `${pins.outside} building pin(s) outside the visible map`);
          }
          if (!(await shown(page, '.venue-list'))) fail(at('venues'), 'building list not shown');
          const venueItems = await page.$$eval('.venue-list > li', (els) => els.length);
          if (venueItems !== venueBuildings.length) {
            fail(at('venues'), `building list has ${venueItems} items, want ${venueBuildings.length}`);
          }
        }

        // Desktop views check (>= 1280)
        if (w >= 1280) {
          for (const sel of ['.hero-visual', ...(showSections.statsTable ? ['.stats-table-desktop'] : []), '.topics-desktop-circuit']) {
            if (!(await shown(page, sel))) fail(at(sel), 'missing on desktop');
          }
          for (const sel of ['.stats-list', '.venue-list']) {
            if (await shown(page, sel)) fail(at(sel), 'phone view visible on desktop');
          }
        }

        // Topics section check:
        // - < 600px: mobile grid with 2 columns
        // - 600..1023px: tablet grid with 3 columns (3x3 = 9 cards, no orphan)
        // - >= 1024px: desktop circuit map, and every "ดูเพิ่มเติม" CTA >= 13px
        if (w < 1024) {
          if (!(await shown(page, '.topics-mobile-grid'))) {
            fail(at('topics'), '.topics-mobile-grid not shown below 1024px');
          } else {
            const topicGrid = await page.evaluate(() => {
              const grid = document.querySelector('.topics-grid');
              if (!grid) return null;
              const cards = [...grid.children].filter((el) => el.getBoundingClientRect().height > 0);
              const tops = [...new Set(cards.map((el) => Math.round(el.getBoundingClientRect().top)))];
              const firstRowCount = cards.filter((el) => Math.abs(Math.round(el.getBoundingClientRect().top) - tops[0]) <= 2).length;
              const lastRowCount = cards.filter((el) => Math.abs(Math.round(el.getBoundingClientRect().top) - tops[tops.length - 1]) <= 2).length;
              return { total: cards.length, cols: firstRowCount, rows: tops.length, lastRowCount };
            });
            const expectedCols = w >= 600 ? 3 : 2;
            if (!topicGrid) {
              fail(at('topics'), '.topics-grid missing');
            } else if (topicGrid.cols !== expectedCols) {
              fail(at('topics'), `topics grid has ${topicGrid.cols} columns, want ${expectedCols}`);
            } else if (w >= 600 && topicGrid.lastRowCount === 1) {
              fail(at('topics'), `topics grid leaves 1 orphan card on the last row`);
            }
          }
        } else {
          if (!(await shown(page, '.topics-desktop-circuit'))) {
            fail(at('topics'), '.topics-desktop-circuit not shown at >= 1024px');
          }
          const minTopicCtaFs = await page.evaluate(() => {
            const ctas = [...document.querySelectorAll('.topics-desktop-circuit [role="button"] div')].filter(
              (el) => el.childNodes.length === 1 && el.textContent.trim() === 'ดูเพิ่มเติม'
            );
            if (!ctas.length) return 0;
            return Math.min(...ctas.map((el) => parseFloat(getComputedStyle(el).fontSize)));
          });
          if (minTopicCtaFs < 13) {
            fail(at('topics'), `"ดูเพิ่มเติม" font-size is ${minTopicCtaFs.toFixed(1)}px, want >= 13px`);
          }
        }

        // Rule 5: Navbar anchor check — click each nav link (via desktop nav or mobile drawer) and assert target h2 top >= navbar bottom edge
        await page.evaluate(() => scrollTo(0, 0));
        await page.waitForTimeout(60);
        const navTargets = ['topics', 'schedule', 'venues', ...(showSections.news ? ['news'] : [])];
        for (const targetId of navTargets) {
          const clickedDesktop = await page.evaluate((id) => {
            const links = [...document.querySelectorAll(`header .desktop-nav a[href="#${id}"]`)];
            const vis = links.find((a) => {
              const hdr = a.closest('header');
              const hcs = hdr && getComputedStyle(hdr);
              const acs = getComputedStyle(a.parentElement);
              return hcs && hcs.pointerEvents !== 'none' && parseFloat(hcs.opacity) > 0.1 && acs.display !== 'none';
            });
            if (vis) {
              vis.click();
              return true;
            }
            return false;
          }, targetId);

          if (!clickedDesktop) {
            const openedMenu = await page.evaluate(() => {
              const btns = [...document.querySelectorAll('header .mobile-toggle')];
              const vis = btns.find((b) => {
                const hdr = b.closest('header');
                const hcs = hdr && getComputedStyle(hdr);
                const bcs = getComputedStyle(b);
                return hcs && hcs.pointerEvents !== 'none' && parseFloat(hcs.opacity) > 0.1 && bcs.display !== 'none';
              });
              if (vis) {
                vis.click();
                return true;
              }
              return false;
            });
            if (openedMenu) {
              await page.waitForSelector('#mobile-menu', { timeout: 3000 });
              await page.evaluate((id) => {
                document.querySelector(`#mobile-menu a[href="#${id}"]`)?.click();
              }, targetId);
            }
          }
          await page.waitForTimeout(120);

          const navOverlap = await page.evaluate((id) => {
            const sec = document.getElementById(id);
            const h2 = sec?.querySelector('h2');
            if (!h2) return { missing: true };
            const h2Top = Math.round(h2.getBoundingClientRect().top);
            const headers = [...document.querySelectorAll('header')].filter((hdr) => {
              const cs = getComputedStyle(hdr);
              return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.1 && cs.pointerEvents !== 'none';
            });
            const navBottom = headers.reduce((max, hdr) => Math.max(max, Math.round(hdr.getBoundingClientRect().bottom)), 0);
            return { missing: false, h2Top, navBottom };
          }, targetId);

          if (navOverlap.missing) {
            fail(at(`nav#${targetId}`), 'target h2 missing');
          } else if (navOverlap.h2Top < navOverlap.navBottom - 1) {
            fail(at(`nav#${targetId}`), `h2 top (${navOverlap.h2Top}px) covered by navbar bottom (${navOverlap.navBottom}px)`);
          }
        }

        // Check BackToTop button does not cover any heading or button when visible at the bottom of the page
        await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(80);
        const bttCover = await page.evaluate(() => {
          const btt = document.querySelector('button[aria-label="กลับขึ้นด้านบน"]');
          if (!btt) return null;
          const cs = getComputedStyle(btt);
          if (parseFloat(cs.opacity) === 0 || cs.pointerEvents === 'none') return null;
          const br = btt.getBoundingClientRect();
          const targets = [...document.querySelectorAll('h1, h2, h3, a, button')].filter((el) => {
            if (el === btt || btt.contains(el)) return false;
            const ecs = getComputedStyle(el);
            if (ecs.display === 'none' || ecs.visibility === 'hidden' || parseFloat(ecs.opacity) === 0) return false;
            if (el.closest('header')) return false;
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && !(r.right <= br.left || r.left >= br.right || r.bottom <= br.top || r.top >= br.bottom);
          });
          return targets.length ? targets[0].tagName.toLowerCase() : null;
        });
        if (bttCover) {
          fail(at('back-to-top'), `covers ${bttCover}`);
        }

        // Return to top for state pass
        await page.evaluate(() => scrollTo(0, 0));
        await page.waitForTimeout(80);

        // State Pass A: Mobile menu (below the navbar breakpoint where .mobile-toggle is visible)
        const openedDrawer = await page.evaluate(() => {
          const btns = [...document.querySelectorAll('header .mobile-toggle')];
          const vis = btns.find((b) => {
            const hdr = b.closest('header');
            const hcs = hdr && getComputedStyle(hdr);
            const bcs = getComputedStyle(b);
            return hcs && hcs.pointerEvents !== 'none' && parseFloat(hcs.opacity) > 0.1 && bcs.display !== 'none';
          });
          if (vis) {
            vis.click();
            return true;
          }
          return false;
        });
        if (openedDrawer) {
          await page.waitForSelector('#mobile-menu', { timeout: 3000 });
          await page.waitForTimeout(80);
          await runGenericRules(page, w, h, '#mobile-menu', at('menu'), true);
          await page.keyboard.press('Escape');
          await page.waitForTimeout(80);
        }

        // State Pass B: Topic modal
        await page.evaluate(() => {
          const cards = [...document.querySelectorAll('.topics-mobile-grid [role="button"], .topics-desktop-circuit [role="button"]')];
          const vis = cards.find((c) => c.getBoundingClientRect().height > 0);
          if (vis) {
            vis.scrollIntoView({ block: 'center' });
            vis.click();
          }
        });
        await page.waitForSelector('[role="dialog"] [role="tablist"]', { timeout: 5000 });
        await page.waitForTimeout(80);

        await runGenericRules(page, w, h, '[role="dialog"]', at('modal'), true);

        const modalMetrics = await page.evaluate(() => {
          const tablist = document.querySelector('[role="dialog"] [role="tablist"]');
          const tabpanel = document.querySelector('[role="dialog"] #topic-tabpanel');
          const firstRule = tabpanel?.querySelector('div > div');
          return {
            tabsBottom: tablist ? Math.round(tablist.getBoundingClientRect().bottom) : -1,
            // The rules list's first entry: its top line must be on screen (the list itself is long)
            firstRuleTop: firstRule ? Math.round(firstRule.getBoundingClientRect().top) : -1
          };
        });

        if (modalMetrics.tabsBottom === -1 || modalMetrics.tabsBottom > h) {
          fail(at('modal'), `tabs end at ${modalMetrics.tabsBottom}px, below viewport (${h}px)`);
        }
        // Assert that the first rule line is visible at 375 px height (and on short landscape screens <= 390px)
        if (h <= 390) {
          if (modalMetrics.firstRuleTop === -1 || modalMetrics.firstRuleTop + 24 > h) {
            fail(at('modal'), `first rule line starts at ${modalMetrics.firstRuleTop}px, not on screen (${h}px)`);
          }
        }

        await page.keyboard.press('Escape');
      } catch (err) {
        fail(at('run'), err.message.split('\n')[0]);
      } finally {
        await ctx.close();
      }
    }
  }
} finally {
  await browser.close();
}

if (BASELINE_ONLY) {
  console.log('Captured baseline screenshots in audit-shots/baseline/');
  process.exit(0);
}

if (failures.length) {
  console.log(`FAIL (${failures.length})`);
  failures.forEach((f) => console.log('  - ' + f));
  process.exit(1);
}
console.log('PASS: landing responsive audit');
