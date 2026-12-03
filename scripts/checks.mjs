import puppeteer from 'puppeteer-core';

const BASE = process.env.PLAYTEST_URL || 'http://127.0.0.1:5173/';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--no-sandbox', '--mute-audio'],
});
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 1 });
await page.evaluateOnNewDocument(() => {
  window.__plays = [];
  class FakeAudio {
    constructor(src) { this._src = src; this._listeners = {}; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
    set preload(v) {}
    set volume(v) {}
    set currentTime(v) {}
    addEventListener(ev, fn) { (this._listeners[ev] ||= []).push(fn); }
    removeEventListener(ev, fn) { this._listeners[ev] = (this._listeners[ev] || []).filter((f) => f !== fn); }
    removeAttribute() { this._src = ''; }
    load() {}
    pause() {}
    play() {
      window.__plays.push(this._src);
      setTimeout(() => {
        (this._listeners.playing || []).forEach((f) => f({}));
        setTimeout(() => (this._listeners.ended || []).forEach((f) => f({})), 30);
      }, 20);
      return Promise.resolve();
    }
  }
  window.Audio = FakeAudio;
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});

async function overflow() {
  return page.evaluate(() => ({
    doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    body: document.body.scrollWidth - document.body.clientWidth,
  }));
}

async function noOverflow(label) {
  const over = await overflow();
  check(`no horizontal overflow: ${label}`, over.doc <= 1 && over.body <= 1, JSON.stringify(over));
}

async function tapTargets(label) {
  const small = await page.evaluate(() => {
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    return [...document.querySelectorAll('button, [role="button"]')]
      .filter(visible)
      .map((el) => ({
        t: (el.textContent || el.getAttribute('aria-label') || '?').trim().slice(0, 18),
        w: Math.round(el.getBoundingClientRect().width),
        h: Math.round(el.getBoundingClientRect().height),
      }))
      .filter((b) => b.w < 32 || b.h < 32);
  });
  check(`tap targets >= 32px: ${label}`, small.length === 0, JSON.stringify(small).slice(0, 400));
}

async function click(sel) {
  await page.waitForSelector(sel, { visible: true, timeout: 5000 });
  await page.click(sel);
  await sleep(250);
}

async function spell(word, letters) {
  for (const ch of letters) {
    await page.evaluate((c) => {
      const tile = [...document.querySelectorAll('.letter:not(.used)')].find((t) => t.textContent.trim() === c);
      tile?.click();
    }, ch);
    await sleep(100);
  }
  await sleep(1400);
}

try {
  await page.goto(BASE, { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(700);

  await noOverflow('title 360');
  check('title has start button', Boolean(await page.$('[data-act="primary"]')));

  await click('[data-act="primary"]');
  await sleep(400);
  check('briefing opened', Boolean(await page.$('.briefing')));
  await click('[data-accept]');
  await sleep(500);
  await noOverflow('map 360');
  check('4 location cards', (await page.$$('[data-loc]')).length === 4);
  check('finale locked initially', await page.$eval('[data-finale]', (el) => el.disabled));
  await tapTargets('map 360');

  await click('[data-loc="lighthouse"]');
  await sleep(450);
  await noOverflow('location 360');
  await tapTargets('location 360');

  // Wrong spelling, then recover with hint.
  await page.$$eval('.hotspot', (els) => els.find((el) => el.dataset.hotspot === 'lh-pedestal')?.click());
  await sleep(350);
  await click('[data-inspect]');
  await sleep(350);
  check('spell puzzle opened', Boolean(await page.$('.puzzle-sheet .letters')));
  await spell('lamp', 'mapp');
  const wrongText = await page.$eval('.feedback', (el) => el.textContent ?? '');
  check('wrong spelling gives feedback', /还差一点|再试/.test(wrongText), wrongText.trim());
  await sleep(1400);
  const slotsAfter = await page.$$eval('.slots .slot', (els) => els.filter((e) => e.textContent?.trim()).length);
  check('wrong spelling clears slots', slotsAfter === 0, `filled=${slotsAfter}`);
  await click('[data-hint]');
  const filledAfterHint = await page.$$eval('.slots .slot', (els) => els.filter((e) => e.textContent?.trim()).length);
  check('hint fills a letter', filledAfterHint >= 1, `filled=${filledAfterHint}`);
  // Complete the word using the hint placement, then solve from scratch if needed.
  const remaining = await page.evaluate(() => [...document.querySelectorAll('.slot')].map((s) => s.textContent?.trim() ?? ''));
  const target = 'lamp';
  const start = remaining.filter(Boolean).length;
  for (const ch of target.slice(start)) {
    await page.evaluate((c) => {
      const tile = [...document.querySelectorAll('.letter:not(.used)')].find((t) => t.textContent.trim() === c);
      tile?.click();
    }, ch);
    await sleep(110);
  }
  await sleep(1500);

  await page.waitForSelector('.evidence-sheet', { visible: true, timeout: 5000 });
  check('evidence sheet after correct answer', Boolean(await page.$('.evidence-sheet')));
  check('evidence has word chips', (await page.$$('.evidence-sheet .word-chip')).length >= 2);
  await noOverflow('evidence 360');

  await page.click('.evidence-sheet [data-word="lamp"]');
  await sleep(600);
  check('word detail opens', Boolean(await page.$('.word-detail')));
  check('word detail shows IPA', (await page.$eval('.word-detail', (el) => el.textContent ?? '')).includes('/læmp/'));
  await page.click('[data-speak-word]');
  await sleep(350);
  const wordClip = await page.evaluate(() => window.__plays.at(-1) || '');
  check('read word plays bundled clip', wordClip.includes('words/lamp'), wordClip);
  await page.click('[data-speak-sentence]');
  await sleep(350);
  const sentenceClip = await page.evaluate(() => window.__plays.at(-1) || '');
  check('read sentence plays bundled clip', sentenceClip.includes('sentences/lamp'), sentenceClip);
  check('speech status clears after playback', (await page.$eval('[data-speech-status]', (el) => el.textContent?.trim() ?? '')) === '');
  await page.keyboard.press('Escape');
  await sleep(300);
  check('escape closes word detail only', Boolean(await page.$('.evidence-sheet')));

  await click('.evidence-sheet [data-continue]');
  await sleep(600);
  const solvedNow = await page.$$eval('.hotspot.solved', (els) => els.length);
  check('hotspot marked solved', solvedNow === 1, `solved=${solvedNow}`);

  // Persistence after reload.
  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(700);
  check('progress persists to title', Boolean(await page.$('.title-progress')));
  await click('[data-act="primary"]');
  await sleep(600);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mistlight-case-v1') || '{}'));
  check('saved evidence after reload', saved.evidence?.length === 1, JSON.stringify(saved.evidence));

  // Notebook + reset.
  await click('[data-notebook]');
  await sleep(500);
  await noOverflow('notebook 360');
  await tapTargets('notebook 360');
  const seenCards = await page.$$eval('.word-card:not(.locked)', (els) => els.length);
  check('notebook lists seen words', seenCards >= 3, `cards=${seenCards}`);
  await page.click('[data-filter="todo"]');
  await sleep(300);
  check('todo filter works', (await page.$$('.word-card')).length >= 1);

  await page.click('[data-reset]');
  await sleep(500);
  await page.click('[data-confirm]');
  await sleep(700);
  const afterReset = await page.evaluate(() => JSON.parse(localStorage.getItem('mistlight-case-v1') || '{}'));
  check('reset clears case progress', Object.keys(afterReset.solved || {}).length === 0 && (afterReset.evidence || []).length === 0);
  check('reset clears the wordbook', Object.keys(afterReset.words || {}).length === 0, String(Object.keys(afterReset.words || {}).length));
  check('reset returns to home', Boolean(await page.$('.title-screen')));
  await click('[data-act="notebook"]');
  await sleep(500);
  const lockedCards = await page.$$eval('.word-card', (els) => els.length);
  const lockedOnly = await page.$$eval('.word-card.locked', (els) => els.length);
  check('reset makes every word a question mark', lockedCards === 28 && lockedOnly === 28, `${lockedOnly}/${lockedCards}`);

  // Forced screens for layout checks.
  await page.goto(`${BASE}?dev=finale`, { waitUntil: 'networkidle0' });
  await sleep(800);
  await noOverflow('finale 360');
  await tapTargets('finale 360');

  await page.goto(`${BASE}?dev=ending`, { waitUntil: 'networkidle0' });
  await sleep(800);
  await noOverflow('ending 360');
  await tapTargets('ending 360');

  await page.goto(`${BASE}?dev=location-workshop`, { waitUntil: 'networkidle0' });
  await sleep(600);
  await noOverflow('workshop 360');
  await page.goto(`${BASE}?dev=location-bookshop`, { waitUntil: 'networkidle0' });
  await sleep(600);
  await noOverflow('bookshop 360');
  await page.goto(`${BASE}?dev=location-harbor`, { waitUntil: 'networkidle0' });
  await sleep(600);
  await noOverflow('harbor 360');

  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
} catch (error) {
  check('flow completed without exception', false, String(error));
  await page.screenshot({ path: 'playtest-shots/98-checks-failure.png' });
}

const failed = results.filter((r) => !r.ok);
console.log(`\nSUMMARY ${results.length - failed.length}/${results.length} passed`);
if (failed.length) console.log(JSON.stringify(failed, null, 2));
await browser.close();
process.exit(failed.length ? 1 : 0);
