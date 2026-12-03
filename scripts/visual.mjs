import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = process.env.PLAYTEST_URL || 'http://127.0.0.1:5173/';
const SHOTS = 'playtest-shots';
fs.mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const HOTSPOTS = [
  'lh-pedestal', 'lh-window', 'lh-chest', 'lh-rope', 'lh-map',
  'bs-ledger', 'bs-owl', 'bs-paper', 'bs-shelf',
  'ws-clock', 'ws-gear', 'ws-toolbox', 'ws-covered', 'ws-note',
  'hb-boat', 'hb-moon', 'hb-net', 'hb-bell', 'hb-poppy',
];
const EVIDENCE = [
  'ev-scratches', 'ev-window-light', 'ev-key', 'ev-oil', 'ev-map',
  'ev-ledger', 'ev-owl', 'ev-paper', 'ev-oldbook',
  'ev-clock', 'ev-salt', 'ev-toolbox', 'ev-foundlamp', 'ev-note',
  'ev-boat', 'ev-moon', 'ev-glass', 'ev-fur', 'ev-poppy',
];
const WORDS = [
  'lamp', 'light', 'dark', 'tower', 'window', 'key', 'rope', 'map', 'book', 'page',
  'word', 'story', 'clock', 'gear', 'tool', 'bell', 'boat', 'net', 'moon', 'night',
  'sea', 'help', 'friend', 'home', 'find', 'fix', 'star', 'fog',
];

function seed({ solvedAll = true, finished = true, leaveUnsolved = null } = {}) {
  const words = {};
  WORDS.forEach((id, i) => {
    words[id] = { seen: 1, right: (i % 3) + 1, wrong: i % 4 === 0 ? 2 : 0, box: i % 5, last: Date.now() };
  });
  const solved = {};
  HOTSPOTS.forEach((id) => {
    if (id !== leaveUnsolved) solved[id] = true;
  });
  return {
    version: 1,
    solved: solvedAll ? solved : {},
    evidence: EVIDENCE.filter((id, i) => HOTSPOTS[i] !== leaveUnsolved),
    words,
    suspect: finished ? 'rusty' : null,
    finished,
    startedAt: Date.now(),
    settings: { sound: false },
  };
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--no-sandbox', '--mute-audio', '--font-render-hinting=none'],
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`);
});

async function shot(name) {
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
  console.log('shot', name);
}

async function open(path, save, viewport = { width: 1280, height: 800 }) {
  await page.setViewport({ ...viewport, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument((data) => {
    localStorage.setItem('mistlight-case-v1', JSON.stringify(data));
  }, save);
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle0' });
  await sleep(900);
}

async function solveCurrent() {
  const label = await page.$eval('.puzzle-label', (el) => el.textContent ?? '');
  const target = label.split('·').pop().trim().toLowerCase();
  if (await page.$('.letters')) {
    for (const ch of target) {
      await page.evaluate((letter) => {
        const tile = [...document.querySelectorAll('.letter:not(.used)')].find((t) => t.textContent.trim() === letter);
        tile?.click();
      }, ch);
      await sleep(80);
    }
  } else if (await page.$('.order-tray')) {
    const answers = {
      night: 'He went to the clock tower at night.',
      friend: 'A good friend brings the light home.',
    };
    for (const token of (answers[target] ?? '').split(' ')) {
      await page.evaluate((text) => {
        [...document.querySelectorAll('.order-tray .word-tile')].find((t) => t.textContent === text)?.click();
      }, token);
      await sleep(60);
    }
    await page.click('[data-check]');
  } else {
    await page.click(`.option[data-option-id="${target}"]`);
  }
  await sleep(1350);
}

// 1. settled evidence + notebook + review
await open('/?dev=location-lighthouse', seed());
await sleep(300);
await page.$$eval('.hotspot', (els) => els[0].click());
await sleep(900);
await shot('20-evidence-settled');

await open('/?dev=notebook', seed());
await shot('21-notebook');
await page.click('[data-review]');
await sleep(700);
await shot('22-review-puzzle');
for (let i = 0; i < 8; i++) {
  if (!(await page.$('.puzzle-sheet'))) break;
  await solveCurrent();
  await sleep(400);
}
await sleep(700);
await shot('23-review-result');

// 2. wrong option + hint
const partial = seed({ solvedAll: true, finished: false, leaveUnsolved: 'lh-window' });
await open('/?dev=location-lighthouse', partial);
await page.$$eval('.hotspot', (els) => {
  const pin = els.find((el) => el.dataset.hotspot === 'lh-window');
  pin?.click();
});
await sleep(400);
await page.click('[data-inspect]');
await sleep(400);
await page.click('.option:not([data-option-id="window"])');
await sleep(500);
await shot('24-wrong-feedback');
await page.click('[data-hint]');
await sleep(300);
await shot('25-hint');

// 3. finale wrong accusation
await open('/?dev=finale', seed({ finished: false }));
await page.click('[data-suspect="ollie"]');
await sleep(200);
await page.click('[data-accuse]');
await sleep(700);
await shot('26-wrong-suspect');

// 4. finalized ending
await open('/?dev=ending', seed());
await sleep(500);
await shot('27-ending');

// 5. mobile title / location / notebook / finale
const fresh = await browser.newPage();
await fresh.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await fresh.goto(BASE, { waitUntil: 'networkidle0' });
await fresh.evaluate(() => localStorage.clear());
await fresh.reload({ waitUntil: 'networkidle0' });
await sleep(700);
await fresh.screenshot({ path: `${SHOTS}/30-mobile-title.png` });
console.log('shot 30-mobile-title');
await fresh.close();

await open('/?dev=location-lighthouse', seed({ solvedAll: false, finished: false }), { width: 390, height: 844 });
await shot('31-mobile-location');

await open('/?dev=notebook', seed(), { width: 390, height: 844 });
await shot('32-mobile-notebook');

await open('/?dev=finale', seed({ finished: false }), { width: 390, height: 844 });
await shot('33-mobile-finale');

console.log('ERRORS', JSON.stringify(errors, null, 2));
await browser.close();
