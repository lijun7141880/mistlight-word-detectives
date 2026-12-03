import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = process.env.PLAYTEST_URL || 'http://127.0.0.1:5173/';
const SHOTS = 'playtest-shots';
fs.mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const ORDER = {
  night: 'He went to the clock tower at night.',
  friend: 'A good friend brings the light home.',
};

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--no-sandbox', '--mute-audio', '--font-render-hinting=none'],
});

const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });

const errors = [];
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
});

async function shot(name) {
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
  console.log('shot', name);
}

async function click(selector) {
  await page.waitForSelector(selector, { visible: true, timeout: 6000 });
  await page.click(selector);
  await sleep(240);
}

async function solveCurrent() {
  const label = await page.$eval('.puzzle-label', (el) => el.textContent ?? '');
  const target = label.split('·').pop().trim().toLowerCase();
  if (await page.$('.letters')) {
    for (const ch of target) {
      const clicked = await page.evaluate((letter) => {
        const tiles = [...document.querySelectorAll('.letter:not(.used)')];
        const tile = tiles.find((t) => t.textContent.trim() === letter);
        if (tile) {
          tile.click();
          return true;
        }
        return false;
      }, ch);
      if (!clicked) throw new Error(`no letter tile for ${ch} in ${target}`);
      await sleep(90);
    }
  } else if (await page.$('.order-tray')) {
    const answer = ORDER[target];
    if (!answer) throw new Error(`no order answer for ${target}`);
    for (const token of answer.split(' ')) {
      const ok = await page.evaluate((text) => {
        const tiles = [...document.querySelectorAll('.order-tray .word-tile')];
        const tile = tiles.find((t) => t.textContent === text);
        if (tile) {
          tile.click();
          return true;
        }
        return false;
      }, token);
      if (!ok) throw new Error(`no order tile ${token}`);
      await sleep(70);
    }
    await click('[data-check]');
  } else {
    await click(`.option[data-option-id="${target}"]`);
  }
  await sleep(1350);
}

async function solveRemainingLocation() {
  for (let guard = 0; guard < 12; guard++) {
    if (await page.$('.map-screen')) return true;
    const pins = await page.$$('.hotspot:not(.solved)');
    if (!pins.length) break;
    await pins[0].click();
    await sleep(260);
    await click('[data-inspect]');
    await sleep(200);
    await solveCurrent();
    await click('[data-continue]');
    await sleep(560);
  }
  return Boolean(await page.$('.map-screen'));
}

async function playLocation(id) {
  await click(`[data-loc="${id}"]`);
  await sleep(420);
  await solveRemainingLocation();
  await page.waitForSelector('.map-screen', { timeout: 6000 });
}

async function play() {
  await page.goto(BASE, { waitUntil: 'networkidle0' });
  await sleep(900);
  await shot('00-title');

  await click('[data-act="primary"]');
  await sleep(400);
  await shot('01-briefing');

  await click('[data-accept]');
  await sleep(600);
  await shot('02-map');

  await click('[data-loc="lighthouse"]');
  await sleep(500);
  await shot('03-lighthouse');

  const pins = await page.$$('.hotspot');
  await pins[0].click();
  await sleep(300);
  await shot('04-narration');

  await click('[data-inspect]');
  await sleep(350);
  await shot('05-puzzle-spell');

  await solveCurrent();
  await shot('06-evidence');
  await click('[data-continue]');
  await sleep(500);

  await solveRemainingLocation();
  await page.waitForSelector('.map-screen', { timeout: 6000 });
  await shot('07-map-progress');

  await click('[data-loc="bookshop"]');
  await sleep(420);
  await shot('08-bookshop');
  await solveRemainingLocation();
  await page.waitForSelector('.map-screen', { timeout: 6000 });

  await playLocation('workshop');
  await shot('10-map-three');

  await playLocation('harbor');
  await shot('11-map-all');

  await click('[data-finale]');
  await sleep(600);
  await shot('12-finale');

  await click('[data-suspect="rusty"]');
  await click('[data-accuse]');
  await sleep(500);
  await shot('13-final-puzzle');
  await solveCurrent();
  await sleep(900);
  await page.waitForSelector('.ending-screen', { timeout: 6000 });
  await sleep(700);
  await shot('14-ending');

  const stats = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('mistlight-case-v1') || '{}');
    return {
      title: document.title,
      heading: document.querySelector('.ending-card h1')?.textContent,
      moral: document.querySelector('.ending-moral')?.textContent,
      stats: [...document.querySelectorAll('.end-stat')].map((s) => s.textContent?.trim()),
      evidence: saved.evidence?.length,
      solved: Object.keys(saved.solved || {}).length,
      finished: saved.finished,
    };
  });
  console.log('RESULT', JSON.stringify(stats));

  // Mobile pass with a fresh save.
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE, { waitUntil: 'networkidle0' });
  await sleep(700);
  await shot('15-mobile-title');
  await click('[data-act="primary"]');
  await sleep(400);
  await click('[data-accept]');
  await sleep(500);
  await shot('16-mobile-map');
  await click('[data-loc="lighthouse"]');
  await sleep(500);
  await shot('17-mobile-location');
  await page.$$eval('.hotspot', (els) => els[0].click());
  await sleep(300);
  await click('[data-inspect]');
  await sleep(350);
  await shot('18-mobile-puzzle');

  console.log('ERRORS', JSON.stringify(errors, null, 2));
  await browser.close();
}

play().catch(async (error) => {
  console.error('PLAYTEST FAILED', error);
  await shot('99-failure');
  console.log('ERRORS', JSON.stringify(errors, null, 2));
  await browser.close();
  process.exit(1);
});
