/**
 * Pronunciation + input regression suite.
 * Requires a running dev server: npm run dev, then npm run verify:audio.
 * Uses a fake HTMLAudioElement to assert which clip is requested; real playback
 * is covered by the manual build check described in README.
 */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

fs.mkdirSync('playtest-shots', { recursive: true });

const BASE = process.env.PLAYTEST_URL || 'http://127.0.0.1:5173/';
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
};

/* ---------------- audio asset integrity ---------------- */
const audioRoot = 'src/assets/audio';
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)],
  );

if (!fs.existsSync(audioRoot)) {
  check('audio assets exist', false, 'run node scripts/generate-audio.mjs');
} else {
  const files = walk(audioRoot).filter((file) => file.endsWith('.wav'));
  let invalid = 0;
  let quiet = 0;
  for (const file of files) {
    const buf = fs.readFileSync(file);
    if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
      invalid += 1;
      continue;
    }
    let offset = 12;
    let data = null;
    while (offset + 8 <= buf.length) {
      const id = buf.toString('ascii', offset, offset + 4);
      const size = buf.readUInt32LE(offset + 4);
      if (id === 'data') data = { size, offset: offset + 8 };
      offset += 8 + size + (size % 2);
    }
    if (!data || data.size < 1000) {
      quiet += 1;
      continue;
    }
    let peak = 0;
    for (let i = data.offset; i < data.offset + data.size; i += 40) {
      peak = Math.max(peak, Math.abs(buf.readInt16LE(i)));
    }
    if (peak < 100) quiet += 1;
  }
  check('all 56 pronunciation clips exist', files.length === 56, `${files.length} files`);
  check('all clips are valid non-silent WAVs', invalid === 0 && quiet === 0, `invalid=${invalid} quiet=${quiet}`);
}

/* ---------------- browser behaviour ---------------- */
const WORDS = [
  'lamp', 'light', 'dark', 'tower', 'window', 'key', 'rope', 'map', 'book', 'page',
  'word', 'story', 'clock', 'gear', 'tool', 'bell', 'boat', 'net', 'moon', 'night',
  'sea', 'help', 'friend', 'home', 'find', 'fix', 'star', 'fog',
];
const words = {};
WORDS.forEach((id) => {
  words[id] = { seen: 1, right: 2, wrong: 0, box: 2, last: Date.now() };
});
const save = {
  version: 1,
  solved: {},
  evidence: [],
  words,
  suspect: null,
  finished: false,
  startedAt: Date.now(),
  settings: { sound: true },
};

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--mute-audio'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
});

await page.evaluateOnNewDocument((saved) => {
  localStorage.setItem('mistlight-case-v1', JSON.stringify(saved));
  window.__plays = [];
  class FakeAudio {
    constructor(src) {
      this._src = src;
      this._listeners = {};
    }
    set src(value) {
      this._src = value;
    }
    get src() {
      return this._src;
    }
    set preload(v) {}
    set volume(v) {}
    set currentTime(v) {}
    addEventListener(event, fn) {
      (this._listeners[event] ||= []).push(fn);
    }
    removeEventListener(event, fn) {
      this._listeners[event] = (this._listeners[event] || []).filter((item) => item !== fn);
    }
    removeAttribute() {
      this._src = '';
    }
    load() {}
    pause() {}
    play() {
      window.__plays.push(this._src);
      setTimeout(() => {
        (this._listeners.playing || []).forEach((fn) => fn({ type: 'playing' }));
        setTimeout(() => (this._listeners.ended || []).forEach((fn) => fn({ type: 'ended' })), 30);
      }, 20);
      return Promise.resolve();
    }
  }
  window.Audio = FakeAudio;
}, save);

const click = async (selector) => {
  await page.waitForSelector(selector, { visible: true, timeout: 6000 });
  await page.click(selector);
  await sleep(260);
};
const plays = () => page.evaluate(() => window.__plays.slice());
const lastPlay = async () => {
  const list = await plays();
  return list[list.length - 1] || '';
};

try {
  await page.goto(`${BASE}?dev=notebook`, { waitUntil: 'networkidle0' });
  await sleep(700);
  await page.click('.word-card');
  await sleep(400);
  check('word detail opens', Boolean(await page.$('.word-detail')));
  await click('[data-speak-word]');
  check('read word plays bundled clip', (await lastPlay()).includes('words/lamp'), await lastPlay());
  check('read word clears busy state', !(await page.$eval('[data-speak-word]', (el) => el.classList.contains('is-speaking'))));
  const before = (await plays()).length;
  await click('[data-speak-sentence]');
  check('read sentence plays bundled clip', (await lastPlay()).includes('sentences/lamp'), await lastPlay());
  check('word and sentence use different clips', (await plays()).length === before + 1);
  check(
    'speech status clears after playback',
    (await page.$eval('[data-speech-status]', (el) => el.textContent.trim())) === '',
    await page.$eval('[data-speech-status]', (el) => el.textContent),
  );
  await page.keyboard.press('Escape');
  await sleep(300);

  const clozeIssues = await page.evaluate(async () => {
    const { LOCATIONS } = await import('/src/data/case.ts');
    const { WORD_BY_ID } = await import('/src/data/words.ts');
    const issues = [];
    for (const location of LOCATIONS) {
      for (const hotspot of location.hotspots) {
        if (hotspot.puzzle.kind !== 'cloze') continue;
        const entry = WORD_BY_ID[hotspot.puzzle.wordId];
        const expected = entry.sentence.split(entry.word).join('______');
        if (expected !== hotspot.puzzle.sentence) {
          issues.push({ id: hotspot.id, expected, actual: hotspot.puzzle.sentence });
        }
      }
    }
    return issues;
  });
  check('every cloze matches its word-card sentence', clozeIssues.length === 0, JSON.stringify(clozeIssues));

  await page.click('[data-review]');
  await sleep(650);
  check('review opens from notebook', Boolean(await page.$('.puzzle-sheet')));
  await page.click('.puzzle-sheet .sheet-close');
  await sleep(450);
  check('review X closes', !(await page.$('.puzzle-sheet')));
  check('notebook visible after closing review', Boolean(await page.$('.notebook-screen')));
  await page.click('[data-review]');
  await sleep(650);
  await page.click('.puzzle-sheet .ghost-paper');
  await sleep(450);
  check('review leave link closes', !(await page.$('.puzzle-sheet')));

  await page.click('.js-sound');
  await sleep(300);
  check(
    'sound toggle persists mute',
    (await page.evaluate(() => JSON.parse(localStorage.getItem('mistlight-case-v1')).settings.sound)) === false,
  );
  await page.click('.word-card');
  await sleep(350);
  const beforeMute = (await plays()).length;
  await click('[data-speak-word]');
  check('muted read does not play', (await plays()).length === beforeMute);
  check('muted read shows enable prompt', await page.$eval('[data-speech-status]', (el) => /声音已关闭/.test(el.textContent)));
  await click('[data-enable-sound]');
  await sleep(350);
  check(
    'enable prompt turns sound on',
    (await page.evaluate(() => JSON.parse(localStorage.getItem('mistlight-case-v1')).settings.sound)) === true,
  );
  check('enable prompt then plays', (await lastPlay()).includes('words/lamp'), await lastPlay());
  await page.keyboard.press('Escape');
  await sleep(250);

  await page.goto(`${BASE}?dev=location-lighthouse`, { waitUntil: 'networkidle0' });
  await sleep(650);
  await page.$$eval('.hotspot', (els) => els.find((el) => el.dataset.hotspot === 'lh-rope')?.click());
  await sleep(350);
  await click('[data-inspect]');
  await sleep(900);
  check('listen puzzle auto-plays word clip', (await lastPlay()).includes('words/rope'), await lastPlay());
  await click('[data-listen]');
  await sleep(300);
  check('listen replay plays again', (await lastPlay()).includes('words/rope'));
  check(
    'listen hint stays hidden when audio works',
    (await page.$eval('[data-meaning-hint]', (el) => !el.hidden)) === false,
  );
  await page.click('.puzzle-sheet .sheet-close');
  await sleep(400);
  check('puzzle X closes and returns to the scene', !(await page.$('.puzzle-sheet')) && Boolean(await page.$('.location-screen')));

  await page.goto(`${BASE}?dev=location-lighthouse`, { waitUntil: 'networkidle0' });
  await sleep(600);
  await page.$$eval('.hotspot', (els) => els.find((el) => el.dataset.hotspot === 'lh-pedestal')?.click());
  await sleep(300);
  await click('[data-inspect]');
  await sleep(350);
  await click('.puzzle-stage [data-speak]');
  check('spell listen plays word clip', (await lastPlay()).includes('words/lamp'), await lastPlay());
  for (const ch of 'lamp') {
    await page.evaluate((letter) => {
      [...document.querySelectorAll('.letter:not(.used)')].find((tile) => tile.textContent.trim() === letter)?.click();
    }, ch);
    await sleep(90);
  }
  await sleep(650);
  check('success auto-plays word clip', (await lastPlay()).includes('words/lamp'), await lastPlay());
  await click('[data-continue]');
  await sleep(400);

  await page.goto(`${BASE}?dev=location-lighthouse`, { waitUntil: 'networkidle0' });
  await sleep(600);
  await page.$$eval('.hotspot', (els) => els.find((el) => el.dataset.hotspot === 'lh-map')?.click());
  await sleep(300);
  await click('[data-inspect]');
  await sleep(350);
  await click('[data-speak-sentence]');
  check('cloze sentence plays the full example sentence', (await lastPlay()).includes('sentences/map'), await lastPlay());

  await page.goto(`${BASE}?dev=location-lighthouse`, { waitUntil: 'networkidle0' });
  await sleep(600);
  await page.$$eval('.hotspot', (els) => els.find((el) => el.dataset.hotspot === 'lh-window')?.click());
  await sleep(300);
  await click('[data-inspect]');
  await sleep(350);
  await click('.opt-spk[data-speak="tower"]');
  check('option speaker plays its word', (await lastPlay()).includes('words/tower'), await lastPlay());
  check('option speaker does not answer', (await page.$$eval('.option', (els) => els.filter((el) => !el.disabled).length)) === 4);
  await page.keyboard.press('a');
  await sleep(500);
  check('keyboard A selects the first option', Boolean(await page.$('.option.correct')));
  await sleep(750);
  check('keyboard answer reaches evidence', Boolean(await page.$('.evidence-sheet')));
  await click('[data-continue]');
  await sleep(400);

  // Keyboard spelling + Backspace.
  await page.goto(`${BASE}?dev=location-lighthouse`, { waitUntil: 'networkidle0' });
  await sleep(600);
  await page.$$eval('.hotspot', (els) => els.find((el) => el.dataset.hotspot === 'lh-chest')?.click());
  await sleep(300);
  await click('[data-inspect]');
  await sleep(350);
  await page.keyboard.type('ke');
  await sleep(250);
  check('keyboard letters fill slots', (await page.$$eval('.slot', (els) => els.filter((el) => el.textContent.trim()).length)) === 2);
  await page.keyboard.press('Backspace');
  await sleep(250);
  check('Backspace removes a letter', (await page.$$eval('.slot', (els) => els.filter((el) => el.textContent.trim()).length)) === 1);
  await page.keyboard.type('ey');
  await sleep(1900);
  check('keyboard spelling solves the word', Boolean(await page.$('.evidence-sheet')));
  await click('[data-continue]');
  await sleep(400);

  await page.click('.js-sound');
  await sleep(250);
  await page.$$eval('.hotspot', (els) => els.find((el) => el.dataset.hotspot === 'lh-rope')?.click());
  await sleep(300);
  await click('[data-inspect]');
  await sleep(700);
  await click('[data-listen]');
  await sleep(300);
  check('muted listen reveals Chinese hint', await page.$eval('[data-meaning-hint]', (el) => !el.hidden));

  // Wrong accusation must not end the case.
  await page.goto(`${BASE}?dev=finale`, { waitUntil: 'networkidle0' });
  await sleep(600);
  await page.click('[data-suspect="ollie"]');
  await sleep(200);
  await page.click('[data-accuse]');
  await sleep(500);
  check('wrong suspect shows reasoning hint', Boolean(await page.$('.narration')));
  await page.keyboard.press('Escape');
  await sleep(300);
  check('wrong suspect keeps the finale open', Boolean(await page.$('.finale-screen')));

  check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
} catch (error) {
  check('suite completed', false, String(error));
  await page.screenshot({ path: 'playtest-shots/audio-failure.png' });
}

const failed = results.filter((result) => !result.ok);
console.log(`\nSUMMARY ${results.length - failed.length}/${results.length} passed`);
if (failed.length) console.log(JSON.stringify(failed, null, 2));
await browser.close();
process.exit(failed.length ? 1 : 0);
