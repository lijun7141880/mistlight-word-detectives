import './style.css';
import { endingArt, icon, portraitSvg, sceneSvg, titleArt } from './art/scenes';
import { audio, type SpeechCallbacks } from './audio';
import {
  CASE_INTRO,
  ENDING,
  FINAL_PUZZLE,
  LOCATIONS,
  SUSPECTS,
  type Hotspot,
  type Location,
  type Puzzle,
} from './data/case';
import { WORDS, word } from './data/words';
import * as state from './state';
import { esc, openSheet, toast } from './ui/dom';
import { createPuzzleSheet } from './ui/puzzle';

audio.setEnabled(state.data().settings.sound);
audio.initVoices();

const app = document.getElementById('app')!;
const TOTAL_CLUES = LOCATIONS.reduce((sum, loc) => sum + loc.hotspots.length, 0);
const EVIDENCE_INDEX = new Map<string, { hotspot: Hotspot; loc: Location }>();

for (const loc of LOCATIONS) {
  for (const hotspot of loc.hotspots) {
    EVIDENCE_INDEX.set(hotspot.evidence.id, { hotspot, loc });
  }
}

let notebookBack: () => void = () => showMap();

window.addEventListener('pointerdown', () => audio.unlock(), { once: true });

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function soundButton(): string {
  return `<button class="icon-btn js-sound" type="button" aria-label="声音开关">${icon(
    audio.soundEnabled ? 'sound' : 'mute',
  )}</button>`;
}

function updateSoundButtons() {
  document.querySelectorAll<HTMLButtonElement>('.js-sound').forEach((btn) => {
    btn.innerHTML = icon(audio.soundEnabled ? 'sound' : 'mute');
    btn.setAttribute('aria-label', audio.soundEnabled ? '关闭声音' : '打开声音');
  });
}

function setSoundEnabled(on: boolean, quiet = false) {
  if (audio.soundEnabled !== on) {
    state.setSound(on);
    audio.setEnabled(on);
    if (on) {
      audio.sfx('tap');
      if (document.querySelector('.screen:not(.title-screen)')) audio.startMusic();
    }
    updateSoundButtons();
  }
  if (!quiet) toast(on ? '声音已打开' : '声音已关闭', 'info');
}

function mountSound() {
  updateSoundButtons();
  document.querySelectorAll<HTMLButtonElement>('.js-sound').forEach((btn) => {
    btn.addEventListener('click', () => setSoundEnabled(!audio.soundEnabled));
  });
}

function setScreen(html: string) {
  app.innerHTML = html;
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  mountSound();
}

function closeIcon(): string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
}

function progressPercent(): number {
  return Math.round((state.caseStats().solvedPuzzles / TOTAL_CLUES) * 100);
}

function wordChipMarkup(id: string): string {
  const w = word(id);
  return `<button class="word-chip" type="button" data-word="${id}" aria-label="查看单词 ${esc(w.word)}">
    <span class="emoji" aria-hidden="true">${w.emoji}</span>
    <span><span class="w">${esc(w.word)}</span> <span class="zh">${esc(w.zh)}</span></span>
  </button>`;
}

function bindWordChips(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-word]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.dataset.word;
      if (id) openWordDetail(id);
    });
  });
}

/* ------------------------------------------------------------------ */
/* Title                                                               */
/* ------------------------------------------------------------------ */

function showTitle() {
  audio.startMusic();
  const save = state.data();
  const progress = state.hasProgress();
  const finished = save.finished;
  const percent = progressPercent();
  const primaryLabel = finished ? '回看结局' : progress ? '继续调查' : '开始调查';

  setScreen(`
    <section class="screen title-screen">
      <div class="title-art">${titleArt()}</div>
      <div class="title-fog"></div>
      <div class="title-content">
        <p class="title-kicker">Word Detectives · Case 01</p>
        <h1>雾灯镇谜案<span>失窃的星灯</span></h1>
        <p class="title-en">The Stolen Star Lamp</p>
        <p class="title-lede">
          灯塔上的星灯不见了，海雾正涌进港口。带上放大镜和你的英语单词，
          在四个地点寻找线索，问出真相。
        </p>
        <div class="title-actions">
          <button class="btn primary" type="button" data-act="primary">${primaryLabel}</button>
          <button class="btn ghost" type="button" data-act="notebook">${icon('book')} 单词手册</button>
          ${progress ? '<button class="btn ghost" type="button" data-act="restart">重新调查</button>' : ''}
        </div>
        ${
          progress && !finished
            ? `<div class="title-progress"><span>调查进度</span><strong>${percent}%</strong><span>·</span><span>${save.evidence.length} 条证据</span></div>`
            : `<p class="title-meta"><span>8–11 岁</span><span class="dot"></span><span>英语单词 × 悬疑解谜</span><span class="dot"></span><span>约 25 分钟</span></p>`
        }
        <p class="title-meta"><span>音效与朗读可随时关闭</span><span class="dot"></span><span>进度自动保存</span></p>
      </div>
      <div class="title-controls">${soundButton()}</div>
    </section>
  `);

  app.querySelector('[data-act="primary"]')?.addEventListener('click', () => {
    audio.unlock();
    audio.sfx('tap');
    if (finished) {
      showEnding();
    } else if (progress) {
      showMap();
    } else {
      showBriefing();
    }
  });
  app.querySelector('[data-act="notebook"]')?.addEventListener('click', () => {
    audio.sfx('tap');
    showNotebook(showTitle);
  });
  app.querySelector('[data-act="restart"]')?.addEventListener('click', () => {
    confirmReset();
  });
}

function showBriefing() {
  const el = document.createElement('div');
  el.className = 'sheet briefing';
  el.innerHTML = `
    <div class="sheet-head">
      <span class="sheet-tag">${icon('clue')} 侦探社委托</span>
      <button class="sheet-close" type="button" data-close aria-label="关闭">${closeIcon()}</button>
    </div>
    <div class="sheet-body">
      <p class="eyebrow" style="color:#8a6a3a">Case Briefing</p>
      <h2>今晚，港口需要那盏灯。</h2>
      <ul class="intro-list">
        ${CASE_INTRO.map(
          (line, i) => `<li><span class="num">${String(i + 1).padStart(2, '0')}</span><span>${esc(line)}</span></li>`,
        ).join('')}
      </ul>
      <p class="lede-small">小提示：每个调查点都藏着一个英语单词。答错不会扣分，小闪会帮你。</p>
    </div>
    <div class="sheet-foot">
      <button class="btn primary" type="button" data-accept>接受委托，出发</button>
    </div>
  `;
  const sheet = openSheet(el);
  el.querySelector('[data-close]')?.addEventListener('click', () => sheet.close());
  el.querySelector('[data-accept]')?.addEventListener('click', () => {
    audio.sfx('unlock');
    audio.startMusic();
    sheet.close();
    showMap();
  });
}

/* ------------------------------------------------------------------ */
/* Map                                                                 */
/* ------------------------------------------------------------------ */

function showMap() {
  audio.startMusic();
  const prog = state.locationProgress();
  const stats = state.caseStats();
  const percent = progressPercent();
  const allDone = state.allLocationsComplete();
  const save = state.data();

  const cards = LOCATIONS.map((loc, index) => {
    const p = prog[loc.id];
    const ring = Math.round((p.solved / p.total) * 100);
    const locked = !p.unlocked;
    const stateLabel = p.complete ? '线索已收齐' : locked ? '尚未解锁' : `调查中 ${p.solved}/${p.total}`;
    return `<button class="location-card ${p.complete ? 'complete' : ''} ${locked ? 'locked' : ''}" type="button"
        data-loc="${loc.id}" ${locked ? 'disabled' : ''} aria-label="${esc(loc.name)}，${stateLabel}">
      <span class="card-art">${sceneSvg(loc.scene)}</span>
      ${locked ? `<span class="lock-veil"><span>${icon('lock')} 先完成上一处</span></span>` : ''}
      <span class="card-body">
        <span class="card-index">0${index + 1}</span>
        <h3>${esc(loc.name)}<em>${esc(loc.en)}</em></h3>
        <p class="card-desc">${esc(loc.blurb)}</p>
        <span class="card-foot">
          <span class="card-state"><span class="progress-ring" style="--p:${ring}"></span>${stateLabel}</span>
          <span>${p.complete ? icon('check') : `${p.solved} / ${p.total}`}</span>
        </span>
      </span>
    </button>`;
  }).join('');

  const evidenceItems = save.evidence
    .map((id, index) => {
      const found = EVIDENCE_INDEX.get(id);
      if (!found) return '';
      return `<button class="evidence-chip" type="button" data-ev="${id}">
        <span class="n">${String(index + 1).padStart(2, '0')}</span>
        <span>${esc(found.hotspot.evidence.title)}</span>
      </button>`;
    })
    .join('');

  setScreen(`
    <header class="topbar">
      <button class="icon-btn" type="button" data-back aria-label="回到标题">${icon('back')}</button>
      <div class="topbar-title">
        <strong>雾灯镇谜案 · 失窃的星灯</strong>
        <small>Case 01 · Mistlight Harbor</small>
      </div>
      <div class="topbar-actions">
        <button class="icon-btn" type="button" data-notebook aria-label="单词手册">${icon('book')}</button>
        ${soundButton()}
      </div>
    </header>
    <main class="map-screen">
      <div class="case-head">
        <div>
          <p class="eyebrow">Investigation Map</p>
          <h2>从哪儿开始找？</h2>
          <p>每个地点的调查点都藏着线索和单词。三个地点的线索收齐后，码头就能结案。</p>
        </div>
        <div class="case-progress">
          <div class="case-progress-head"><span>线索收集</span><strong>${stats.solvedPuzzles}/${TOTAL_CLUES}</strong></div>
          <div class="fog-meter"><i style="--fill:${percent}%"></i></div>
          <div class="fog-meter-label">雾正在散开 · ${percent}%</div>
        </div>
      </div>
      <div class="location-grid">
        ${cards}
        <button class="finale-card" type="button" data-finale ${allDone ? '' : 'disabled'}>
          <span class="finale-inner">
            <span class="seal">${icon(allDone ? 'spark' : 'lock')}</span>
            <span class="finale-copy">
              <h3>${allDone ? '在码头结案' : '线索还不够'}</h3>
              <p>${allDone ? '带着十九条线索，指认拿走星灯的人。' : '把灯塔、旧书店和钟表工坊的线索全部收齐。'}</p>
            </span>
            ${allDone ? '<span class="btn primary small" style="pointer-events:none">开始结案</span>' : ''}
          </span>
        </button>
      </div>
      <section class="evidence-board">
        <div class="evidence-board-head">
          <h3>证据板</h3>
          <span>${save.evidence.length} / ${TOTAL_CLUES} 条</span>
        </div>
        ${
          evidenceItems
            ? `<div class="evidence-strip">${evidenceItems}</div>`
            : '<p class="evidence-empty">还没有证据。去灯塔看看吧——先从那个空灯座开始。</p>'
        }
      </section>
    </main>
  `);

  app.querySelector('[data-back]')?.addEventListener('click', showTitle);
  app.querySelector('[data-notebook]')?.addEventListener('click', () => {
    audio.sfx('tap');
    showNotebook(showMap);
  });
  app.querySelectorAll<HTMLButtonElement>('[data-loc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const loc = LOCATIONS.find((l) => l.id === btn.dataset.loc);
      if (loc) {
        audio.sfx('tap');
        showLocation(loc);
      }
    });
  });
  app.querySelector('[data-finale]')?.addEventListener('click', () => {
    audio.sfx('tap');
    showFinale();
  });
  app.querySelectorAll<HTMLElement>('[data-ev]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const found = EVIDENCE_INDEX.get(chip.dataset.ev ?? '');
      if (found) openEvidence(found.hotspot, found.loc, { readOnly: true });
    });
  });
}

/* ------------------------------------------------------------------ */
/* Location                                                            */
/* ------------------------------------------------------------------ */

function showLocation(loc: Location) {
  audio.startMusic();
  const solved = loc.hotspots.filter((h) => state.isSolved(h.id));
  const complete = solved.length === loc.hotspots.length;

  const pins = loc.hotspots
    .map((h, index) => {
      const done = state.isSolved(h.id);
      return `<button class="hotspot ${done ? 'solved' : ''}" type="button"
          style="left:${h.x}%;top:${h.y}%"
          data-hotspot="${h.id}" aria-label="${esc(h.label)}，${done ? '已调查' : '待调查'}">
        <span class="pin">${done ? icon('check') : index + 1}</span>
        <span class="pin-label">${esc(h.label)}</span>
      </button>`;
    })
    .join('');

  const chips = loc.hotspots
    .map((h, index) => {
      const done = state.isSolved(h.id);
      return `<button class="clue-chip ${done ? 'solved' : 'missing'}" type="button" data-hotspot="${h.id}">
        <span class="n">${done ? icon('check') : index + 1}</span>
        <span>${esc(h.label)}</span>
      </button>`;
    })
    .join('');

  setScreen(`
    <section class="screen location-screen">
      <header class="loc-bar">
        <button class="icon-btn" type="button" data-back aria-label="返回地图">${icon('back')}</button>
        <div class="loc-name">
          <strong>${esc(loc.name)}</strong>
          <small>${esc(loc.en)}</small>
        </div>
        <div class="loc-meta">
          <span class="loc-count">线索 ${solved.length} / ${loc.hotspots.length}</span>
          <button class="icon-btn" type="button" data-notebook aria-label="单词手册">${icon('book')}</button>
          ${soundButton()}
        </div>
      </header>
      <div class="scene-wrap">
        <div class="scene-stage">
          ${sceneSvg(loc.scene)}
          ${pins}
          <div class="scene-note">${
            complete
              ? '<b>这里的线索都找到了。</b> 回地图看看下一处。'
              : '<b>点击发光的数字</b>，检查每一件证物。'
          }</div>
        </div>
      </div>
      <div class="loc-brief">
        <p class="eyebrow">Scene Notes</p>
        <p>${esc(loc.blurb)}</p>
        <p class="loc-brief-hint">小闪：点场景里的数字，或者从下面挑一个调查点。</p>
      </div>
      <div class="clue-tray">
        <div class="clue-tray-head">
          <p><b>调查点</b> · 已检查 ${solved.length} / ${loc.hotspots.length}</p>
          ${
            complete
              ? '<button class="btn primary small" type="button" data-map>线索已收齐 · 返回地图</button>'
              : '<span class="chip">答错不扣分</span>'
          }
        </div>
        <div class="clue-chips">${chips}</div>
      </div>
    </section>
  `);

  app.querySelector('[data-back]')?.addEventListener('click', () => {
    audio.sfx('tap');
    showMap();
  });
  app.querySelector('[data-notebook]')?.addEventListener('click', () => {
    audio.sfx('tap');
    showNotebook(() => showLocation(loc));
  });
  app.querySelector('[data-map]')?.addEventListener('click', () => {
    audio.sfx('tap');
    showMap();
  });

  app.querySelectorAll<HTMLElement>('[data-hotspot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const hotspot = loc.hotspots.find((h) => h.id === btn.dataset.hotspot);
      if (!hotspot) return;
      audio.sfx('paper');
      if (state.isSolved(hotspot.id)) {
        openEvidence(hotspot, loc, { readOnly: true });
      } else {
        openNarration(hotspot, loc);
      }
    });
  });
}

function openNarration(hotspot: Hotspot, loc: Location) {
  const el = document.createElement('div');
  el.className = 'sheet narration';
  el.innerHTML = `
    <div class="sheet-head">
      <span class="sheet-tag">${icon('clue')} 调查 · ${esc(loc.name)}</span>
      <button class="sheet-close" type="button" data-close aria-label="关闭">${closeIcon()}</button>
    </div>
    <div class="sheet-body">
      <p class="narr-sub">CLUE · ${esc(hotspot.label)}</p>
      <h2>${esc(hotspot.label)}</h2>
      <p>${esc(hotspot.narration)}</p>
      <div class="hint">小闪：这一处要用英语单词才能看懂。别急，答错也没关系。</div>
    </div>
    <div class="sheet-foot">
      <button class="btn paper" type="button" data-close>先看看别处</button>
      <button class="btn primary" type="button" data-inspect>检查证物</button>
    </div>
  `;
  const sheet = openSheet(el);
  el.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', () => sheet.close()));
  el.querySelector('[data-inspect]')?.addEventListener('click', () => {
    sheet.close();
    startPuzzle(hotspot, loc);
  });
}

function startPuzzle(hotspot: Hotspot, loc: Location) {
  let handle: { close: () => void } | null = null;
  const { el, destroy } = createPuzzleSheet(hotspot.puzzle, {
    onCorrect: () => {
      state.solveHotspot(hotspot.id, hotspot.evidence.id);
      handle?.close();
      const complete = loc.hotspots.every((h) => state.isSolved(h.id));
      const nextLoc = LOCATIONS[LOCATIONS.findIndex((l) => l.id === loc.id) + 1];
      window.setTimeout(() => {
        audio.sfx(complete ? 'unlock' : 'clue');
        openEvidence(hotspot, loc, {
          readOnly: false,
          nextLabel: complete ? '返回地图' : '继续调查',
          onContinue: complete
            ? () => {
                if (nextLoc && !state.data().finished) toast(`${nextLoc.name} 已解锁`, 'ok');
                showMap();
              }
            : () => showLocation(loc),
        });
      }, 120);
    },
    onWrong: () => {
      // The puzzle sheet already explains the mistake; keep the tone quiet.
    },
    onClose: () => {
      handle?.close();
    },
  });
  handle = openSheet(el, { closeOnBackdrop: false, onClose: destroy });
}

function openEvidence(
  hotspot: Hotspot,
  loc: Location,
  opts: { readOnly?: boolean; nextLabel?: string; onContinue?: () => void } = {},
) {
  const evidence = hotspot.evidence;
  const target = word(hotspot.puzzle.wordId);
  const related = (target.related ?? []).filter((id) => WORDS.some((w) => w.id === id));
  state.seeWords([target.id, ...related]);

  const chips = [target.id, ...related].map(wordChipMarkup).join('');
  const el = document.createElement('div');
  el.className = 'sheet evidence-sheet';
  el.innerHTML = `
    <div class="sheet-head">
      <span class="sheet-tag">${icon('clue')} ${opts.readOnly ? '已归档证据' : '证据归档'}</span>
      <button class="sheet-close" type="button" data-close aria-label="关闭">${closeIcon()}</button>
    </div>
    <div class="sheet-body">
      <div class="stamp">证据</div>
      <p class="puzzle-label">${esc(loc.name)} · ${esc(hotspot.label)}</p>
      <h2>${esc(evidence.title)}</h2>
      <p class="ev-text">${esc(evidence.text)}</p>
      <div class="evidence-words">
        <div class="label">${icon('book')} 本案单词 · 点一个看看</div>
        <div class="word-chips">${chips}</div>
      </div>
    </div>
    <div class="sheet-foot">
      <button class="btn paper" type="button" data-notebook>${icon('book')} 单词手册</button>
      <button class="btn primary" type="button" data-continue>${esc(opts.nextLabel ?? '收起证据')}</button>
    </div>
  `;
  const sheet = openSheet(el);

  el.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', () => sheet.close()));
  el.querySelector('[data-notebook]')?.addEventListener('click', () => {
    sheet.close();
    showNotebook(showMap);
  });
  el.querySelector('[data-continue]')?.addEventListener('click', () => {
    sheet.close();
    opts.onContinue?.();
  });
  bindWordChips(el);
}

/* ------------------------------------------------------------------ */
/* Word detail                                                         */
/* ------------------------------------------------------------------ */

function openWordDetail(id: string) {
  const w = word(id);
  const stat = state.data().words[id];
  if (!stat || !stat.seen) {
    toast('这个单词还没有在案件里出现。', 'info');
    return;
  }
  const mastery = state.masteryOf(id);
  const pips = Array.from({ length: 4 }, (_, i) => `<i class="${i < mastery.box ? 'on' : ''}"></i>`).join('');
  const el = document.createElement('div');
  el.className = 'sheet word-detail';
  el.innerHTML = `
    <div class="sheet-head">
      <span class="sheet-tag">${icon('book')} 单词档案</span>
      <button class="sheet-close" type="button" data-close aria-label="关闭">${closeIcon()}</button>
    </div>
    <div class="sheet-body">
      <div class="wd-top">
        <span class="wd-emoji" aria-hidden="true">${w.emoji}</span>
        <div>
          <h2>${esc(w.word)}</h2>
          <div class="wd-ipa">${esc(w.ipa)}</div>
          <div class="wd-zh">${esc(w.zh)}</div>
        </div>
      </div>
      <div class="wd-sentence">
        ${esc(w.sentence)}
        <small>${esc(w.sentenceZh)}</small>
      </div>
      <div class="wd-actions">
        <button class="btn paper small" type="button" data-speak-word>${icon('sound')} 读单词</button>
        <button class="btn paper small" type="button" data-speak-sentence>${icon('sound')} 读例句</button>
      </div>
      <p class="speech-status" data-speech-status role="status" aria-live="polite"></p>
      <div class="wd-mastery">
        <span>掌握度</span>
        <span class="pips">${pips}</span>
        <span>${mastery.label}</span>
        <span style="margin-left:auto">答对 ${stat.right} · 答错 ${stat.wrong}</span>
      </div>
    </div>
    <div class="sheet-foot">
      <button class="btn primary small" type="button" data-close>知道了</button>
    </div>
  `;
  const sheet = openSheet(el, { onClose: () => audio.stopVoice() });
  el.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', () => sheet.close()));

  const wordBtn = el.querySelector<HTMLButtonElement>('[data-speak-word]')!;
  const sentenceBtn = el.querySelector<HTMLButtonElement>('[data-speak-sentence]')!;
  const speechStatus = el.querySelector<HTMLElement>('[data-speech-status]')!;

  const setBusy = (btn: HTMLButtonElement, busy: boolean) => {
    btn.classList.toggle('is-speaking', busy);
    btn.setAttribute('aria-busy', String(busy));
  };

  const speak = (kind: 'word' | 'sentence') => {
    if (!audio.soundEnabled) {
      speechStatus.className = 'speech-status warn';
      speechStatus.innerHTML = `声音已关闭。 <button class="text-btn" type="button" data-enable-sound>打开声音并朗读</button>`;
      speechStatus.querySelector('[data-enable-sound]')?.addEventListener('click', () => {
        setSoundEnabled(true, true);
        toast('声音已打开', 'ok');
        speak(kind);
      });
      return;
    }

    const btn = kind === 'word' ? wordBtn : sentenceBtn;
    setBusy(btn, true);
    speechStatus.className = 'speech-status';
    speechStatus.textContent = '正在准备朗读…';

    const callbacks: SpeechCallbacks = {
      onStart: () => {
        speechStatus.textContent = kind === 'word' ? `正在读单词 ${w.word}…` : '正在读例句…';
      },
      onEnd: () => {
        setBusy(btn, false);
        speechStatus.textContent = '';
      },
      onError: (reason) => {
        setBusy(btn, false);
        speechStatus.className = 'speech-status warn';
        if (reason === 'muted') {
          speechStatus.innerHTML = `声音已关闭。 <button class="text-btn" type="button" data-enable-sound>打开声音并朗读</button>`;
          speechStatus.querySelector('[data-enable-sound]')?.addEventListener('click', () => {
            setSoundEnabled(true, true);
            speak(kind);
          });
        } else if (reason === 'blocked') {
          speechStatus.textContent = '浏览器暂时没有播放声音，请再点一次。';
        } else {
          speechStatus.textContent = `暂时无法朗读，可以先看音标：${w.ipa}`;
        }
      },
    };

    const ok =
      kind === 'word' ? audio.speakWord(id, callbacks) : audio.speakSentence(id, callbacks);
    if (!ok && !speechStatus.textContent) {
      setBusy(btn, false);
      speechStatus.className = 'speech-status warn';
      speechStatus.textContent = `暂时无法朗读，可以先看音标：${w.ipa}`;
    }
  };

  wordBtn.addEventListener('click', () => speak('word'));
  sentenceBtn.addEventListener('click', () => speak('sentence'));
}

/* ------------------------------------------------------------------ */
/* Notebook                                                            */
/* ------------------------------------------------------------------ */

function showNotebook(back: () => void) {
  audio.startMusic();
  notebookBack = back;
  const stats = state.caseStats();
  const seen = WORDS.filter((w) => (state.data().words[w.id]?.seen ?? 0) > 0);
  let filter: 'all' | 'todo' | 'mastered' | 'locked' = 'all';

  setScreen(`
    <header class="topbar">
      <button class="icon-btn" type="button" data-back aria-label="返回">${icon('back')}</button>
      <div class="topbar-title">
        <strong>单词手册</strong>
        <small>Word Notebook · ${stats.seen} / ${WORDS.length}</small>
      </div>
      <div class="topbar-actions">${soundButton()}</div>
    </header>
    <main class="notebook-screen">
      <div class="nb-wrap">
        <div class="nb-head">
          <div>
            <p class="eyebrow">Case Vocabulary</p>
            <h2>你遇到的每一个单词</h2>
            <p>同一个单词会换着方式出现。点开卡片可以听发音、看例句；答错的词会排在复习前面。</p>
          </div>
          <div class="nb-actions">
            <button class="btn paper small" type="button" data-review ${seen.length ? '' : 'disabled'}>
              ${icon('review')} 复习 ${Math.min(8, seen.length)} 个单词
            </button>
            <button class="btn ghost small" type="button" data-reset>重新调查</button>
          </div>
        </div>
        <div class="nb-stats">
          <div class="stat"><strong>${stats.seen}/${WORDS.length}</strong><span>遇到的单词</span></div>
          <div class="stat"><strong>${stats.mastered}</strong><span>已掌握</span></div>
          <div class="stat"><strong>${stats.accuracy}%</strong><span>答题正确率</span></div>
        </div>
        <div class="nb-filters">
          <button class="filter-btn active" type="button" data-filter="all">全部</button>
          <button class="filter-btn" type="button" data-filter="todo">需复习</button>
          <button class="filter-btn" type="button" data-filter="mastered">已掌握</button>
          <button class="filter-btn" type="button" data-filter="locked">未发现</button>
        </div>
        <div class="word-grid" data-grid></div>
      </div>
    </main>
  `);

  const grid = app.querySelector<HTMLElement>('[data-grid]')!;

  const renderGrid = () => {
    const list = WORDS.filter((w) => {
      const stat = state.data().words[w.id];
      const isSeen = (stat?.seen ?? 0) > 0;
      if (filter === 'locked') return !isSeen;
      if (!isSeen) return filter === 'all';
      if (filter === 'todo') return (stat?.box ?? 0) < 2;
      if (filter === 'mastered') return (stat?.box ?? 0) >= 2;
      return true;
    });

    grid.innerHTML = list
      .map((w) => {
        const stat = state.data().words[w.id];
        const isSeen = (stat?.seen ?? 0) > 0;
        const box = stat?.box ?? 0;
        const needReview = isSeen && box < 2;
        const mastery = Array.from({ length: 4 }, (_, i) => {
          const on = i < box ? 'on' : '';
          const hot = i === 0 && needReview ? 'hot' : '';
          return `<i class="${on} ${hot}"></i>`;
        }).join('');
        if (!isSeen) {
          return `<button class="word-card locked" type="button" disabled>
            <span class="emoji">？</span>
            <span class="wc-main">
              <span class="w">???</span>
              <span class="zh">还没在案件里遇到</span>
            </span>
            <span class="badge">未发现</span>
          </button>`;
        }
        return `<button class="word-card" type="button" data-word="${w.id}">
          <span class="emoji" aria-hidden="true">${w.emoji}</span>
          <span class="wc-main">
            <span class="w">${esc(w.word)}</span>
            <span class="zh">${esc(w.zh)}</span>
            <span class="mastery">${mastery}</span>
          </span>
          <span class="badge">${box >= 2 ? '已掌握' : needReview ? '需复习' : '在练习'}</span>
        </button>`;
      })
      .join('');

    if (!list.length) {
      grid.innerHTML = '<p class="evidence-empty">这里还空着。继续调查，单词就会自己找上门。</p>';
    }
    bindWordChips(grid);
  };

  renderGrid();

  app.querySelector('[data-back]')?.addEventListener('click', () => {
    audio.sfx('tap');
    notebookBack();
  });
  app.querySelector('[data-review]')?.addEventListener('click', () => {
    audio.sfx('tap');
    startReview();
  });
  app.querySelector('[data-reset]')?.addEventListener('click', () => {
    confirmReset();
  });
  app.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      filter = (btn.dataset.filter as typeof filter) ?? 'all';
      app.querySelectorAll('[data-filter]').forEach((b) => b.classList.toggle('active', b === btn));
      renderGrid();
    });
  });
}

/* ------------------------------------------------------------------ */
/* Review                                                              */
/* ------------------------------------------------------------------ */

function randomPuzzleFor(wordId: string): Puzzle {
  const w = word(wordId);
  const others = shuffle(WORDS.filter((x) => x.id !== wordId))
    .slice(0, 3)
    .map((x) => x.id);
  const options = shuffle([wordId, ...others]);
  const kinds: Array<Puzzle['kind']> = ['meaning', 'listen', 'cloze', 'spell'];
  let kind = kinds[Math.floor(Math.random() * kinds.length)];
  if (kind === 'cloze' && !new RegExp(`\\b${w.word}\\b`, 'i').test(w.sentence)) kind = 'meaning';

  if (kind === 'spell') {
    const alphabet = 'abcdefghijklmnopqrstuvwxyz'.split('');
    return {
      kind: 'spell',
      wordId,
      prompt: `把字母排好，拼出「${w.zh}」。`,
      sentence: w.sentence,
      extraLetters: shuffle(alphabet.filter((c) => !w.word.includes(c))).slice(0, 2),
    };
  }
  if (kind === 'listen') {
    return { kind: 'listen', wordId, prompt: '听一听，选出你听到的单词。', options };
  }
  if (kind === 'cloze') {
    return {
      kind: 'cloze',
      wordId,
      prompt: '把句子补完整。',
      sentence: w.sentence.replace(new RegExp(`\\b${w.word}\\b`, 'i'), '______'),
      options,
    };
  }
  return { kind: 'meaning', wordId, prompt: `「${w.zh}」的英文是哪个？`, options };
}

function shuffle<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function startReview() {
  const includeUnseen = state.data().finished || state.allLocationsComplete();
  const queue = state.reviewQueue(8, includeUnseen);
  if (!queue.length) {
    toast('再多调查几个线索，就能复习了。', 'info');
    return;
  }
  const results: Array<{ id: string; ok: boolean }> = [];
  let index = 0;

  const next = () => {
    if (index >= queue.length) {
      openReviewResult(results);
      return;
    }
    const id = queue[index];
    let missed = false;
    let handle: { close: () => void } | null = null;
    const puzzle = randomPuzzleFor(id);
    const { el, destroy } = createPuzzleSheet(
      puzzle,
      {
        onCorrect: () => {
          results.push({ id, ok: !missed });
          handle?.close();
          index += 1;
          window.setTimeout(next, 120);
        },
        onWrong: () => {
          missed = true;
        },
        onClose: () => {
          handle?.close();
        },
      },
      { label: `复习 · ${index + 1} / ${queue.length}` },
    );
    handle = openSheet(el, { closeOnBackdrop: false, onClose: destroy });
  };

  next();
}

function openReviewResult(results: Array<{ id: string; ok: boolean }>) {
  const solid = results.filter((r) => r.ok).length;
  const el = document.createElement('div');
  el.className = 'sheet review-sheet';
  el.innerHTML = `
    <div class="sheet-head">
      <span class="sheet-tag">${icon('review')} 复习完成</span>
      <button class="sheet-close" type="button" data-close aria-label="关闭">${closeIcon()}</button>
    </div>
    <div class="sheet-body">
      <div class="review-result">
        <div class="big">${solid}/${results.length}</div>
        <h2>${solid === results.length ? '一次就答对，真稳！' : '有进步，再看一眼错的词。'}</h2>
        <p>答错的词会回到复习队列的最前面。</p>
      </div>
      <div class="review-words">
        ${results
          .map((r) => {
            const w = word(r.id);
            return `<div class="review-word"><span class="w">${w.emoji} ${esc(w.word)}</span><span class="${r.ok ? 'ok' : 'no'}">${r.ok ? '✓ 一次答对' : '再复习'}</span></div>`;
          })
          .join('')}
      </div>
    </div>
    <div class="sheet-foot">
      <button class="btn paper" type="button" data-again>再来一组</button>
      <button class="btn primary" type="button" data-close>回到手册</button>
    </div>
  `;
  const sheet = openSheet(el);
  el.querySelectorAll('[data-close]').forEach((btn) =>
    btn.addEventListener('click', () => {
      sheet.close();
      if (document.querySelector('.notebook-screen')) showNotebook(notebookBack);
    }),
  );
  el.querySelector('[data-again]')?.addEventListener('click', () => {
    sheet.close();
    window.setTimeout(startReview, 160);
  });
}

/* ------------------------------------------------------------------ */
/* Finale                                                              */
/* ------------------------------------------------------------------ */

function showFinale(force = false) {
  if (!force && !state.allLocationsComplete()) {
    toast('四个地点的线索还没收齐。', 'info');
    showMap();
    return;
  }
  audio.startMusic();
  audio.sfx('unlock');
  let selected: string | null = state.data().suspect;

  setScreen(`
    <section class="screen finale-screen">
      <div class="finale-bg">${sceneSvg('harbor')}</div>
      <div class="finale-wrap">
        <header class="finale-head">
          <p class="eyebrow">Case Closed · 结案陈词</p>
          <h1>是谁拿走了星灯？</h1>
          <p>齿轮油、黄铜钥匙、钟楼上的光……证据指向同一个人。选出你指认的人，再用一句英文写下你的结案陈词。</p>
        </header>
        <div class="suspects" role="group" aria-label="嫌疑人">
          ${SUSPECTS.map(
            (s) => `<button class="suspect" type="button" data-suspect="${s.id}" aria-pressed="${selected === s.id}">
              <span class="s-art">${portraitSvg(s.art)}</span>
              <span class="s-body">
                <h3>${esc(s.name)}<small>${esc(s.en)}</small></h3>
                <div class="role">${esc(s.role)} · ${esc(s.alibi)}</div>
                <p class="quote">“${esc(s.quote)}”</p>
              </span>
            </button>`,
          ).join('')}
        </div>
        <div class="finale-foot">
          <button class="btn primary" type="button" data-accuse ${selected ? '' : 'disabled'}>指认他 / 她</button>
          <button class="btn ghost" type="button" data-back>再看看线索</button>
          <p class="note">已收集 ${state.data().evidence.length} 条证据 · 答错不会结束调查</p>
        </div>
      </div>
    </section>
  `);

  const accuseBtn = app.querySelector<HTMLButtonElement>('[data-accuse]')!;
  app.querySelectorAll<HTMLButtonElement>('[data-suspect]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selected = btn.dataset.suspect ?? null;
      app.querySelectorAll<HTMLButtonElement>('[data-suspect]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      accuseBtn.disabled = false;
      audio.sfx('tap');
    });
  });
  app.querySelector('[data-back]')?.addEventListener('click', () => {
    audio.sfx('tap');
    showMap();
  });
  accuseBtn.addEventListener('click', () => {
    if (!selected) return;
    const suspect = SUSPECTS.find((s) => s.id === selected);
    if (!suspect) return;
    if (suspect.id !== 'rusty') {
      openWrongAccusation(suspect.wrongHint);
      return;
    }
    state.setSuspect('rusty');
    openFinalPuzzle();
  });
}

function openWrongAccusation(hint: string) {
  audio.sfx('wrong');
  const el = document.createElement('div');
  el.className = 'sheet narration';
  el.innerHTML = `
    <div class="sheet-head">
      <span class="sheet-tag">${icon('clue')} 推理还差一步</span>
      <button class="sheet-close" type="button" data-close aria-label="关闭">${closeIcon()}</button>
    </div>
    <div class="sheet-body">
      <p class="narr-sub">Hold on · 再想想</p>
      <h2>证据对不上。</h2>
      <p>${esc(hint)}</p>
      <div class="hint">回到地图，看看「证据板」里的齿轮油、钥匙和钟楼的暖光。</div>
    </div>
    <div class="sheet-foot">
      <button class="btn paper" type="button" data-close>继续推理</button>
    </div>
  `;
  const sheet = openSheet(el);
  el.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', () => sheet.close()));
}

function openFinalPuzzle() {
  let handle: { close: () => void } | null = null;
  const { el, destroy } = createPuzzleSheet(
    FINAL_PUZZLE,
    {
      onCorrect: () => {
        state.finishCase();
        audio.sfx('win');
        handle?.close();
        window.setTimeout(() => showEnding(), 380);
      },
      onWrong: () => {
        // Keep the tone gentle; the puzzle explains the ordering problem.
      },
      onClose: () => {
        handle?.close();
      },
    },
    { label: '结案 · 最终陈词' },
  );
  handle = openSheet(el, { closeOnBackdrop: false, onClose: destroy });
}

/* ------------------------------------------------------------------ */
/* Ending                                                              */
/* ------------------------------------------------------------------ */

function showEnding() {
  audio.startMusic();
  const stats = state.caseStats();
  const sparks = Array.from({ length: 9 }, (_, i) => {
    const left = 8 + Math.random() * 84;
    const top = 12 + Math.random() * 70;
    return `<i class="spark" style="left:${left.toFixed(1)}%;top:${top.toFixed(1)}%;animation-delay:-${(
      i * 0.9
    ).toFixed(1)}s"></i>`;
  }).join('');

  setScreen(`
    <section class="screen ending-screen">
      <div class="ending-bg">${endingArt()}</div>
      ${sparks}
      <div class="ending-card">
        <p class="end-kicker">Case Closed</p>
        <h1>${esc(ENDING.title)}</h1>
        <p class="end-en">The Star Lamp Comes Home</p>
        ${ENDING.lines.map((line) => `<p>${esc(line)}</p>`).join('')}
        <div class="ending-moral">${esc(ENDING.moralEn)}<small>${esc(ENDING.moralZh)}</small></div>
        <div class="end-stats">
          <div class="end-stat"><strong>${stats.seen}/${stats.totalWords}</strong><span>遇到的单词</span></div>
          <div class="end-stat"><strong>${stats.accuracy}%</strong><span>答题正确率</span></div>
          <div class="end-stat"><strong>${stats.right}</strong><span>答对次数</span></div>
        </div>
        <div class="end-actions">
          <button class="btn primary" type="button" data-notebook>打开单词手册</button>
          <button class="btn paper" type="button" data-review>复习需复习的词</button>
          <button class="btn ghost" type="button" data-restart>重新调查</button>
        </div>
      </div>
    </section>
  `);

  app.querySelector('[data-notebook]')?.addEventListener('click', () => showNotebook(showEnding));
  app.querySelector('[data-review]')?.addEventListener('click', () => startReview());
  app.querySelector('[data-restart]')?.addEventListener('click', () => {
    confirmReset();
  });
}

/* ------------------------------------------------------------------ */
/* Reset                                                               */
/* ------------------------------------------------------------------ */

function confirmReset() {
  const el = document.createElement('div');
  el.className = 'sheet narration';
  el.innerHTML = `
    <div class="sheet-head">
      <span class="sheet-tag">${icon('clue')} 重新调查</span>
      <button class="sheet-close" type="button" data-close aria-label="关闭">${closeIcon()}</button>
    </div>
    <div class="sheet-body">
      <h2>要让雾重新回来吗？</h2>
      <p>案件进度、证据、<b>单词手册里的所有单词和掌握度</b>都会被清空，然后回到首页。</p>
    </div>
    <div class="sheet-foot">
      <button class="btn paper" type="button" data-close>取消</button>
      <button class="btn primary" type="button" data-confirm>清空并回到首页</button>
    </div>
  `;
  const sheet = openSheet(el);
  el.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', () => sheet.close()));
  el.querySelector('[data-confirm]')?.addEventListener('click', () => {
    audio.stopVoice();
    state.resetAll();
    audio.setEnabled(true);
    setSoundEnabled(true, true);
    updateSoundButtons();
    audio.sfx('unlock');
    sheet.close();
    showTitle();
  });
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

function handleDevRoute(): boolean {
  if (!import.meta.env.DEV) return false;
  const dev = new URLSearchParams(location.search).get('dev');
  if (!dev) return false;
  if (dev === 'map') {
    showMap();
    return true;
  }
  if (dev === 'notebook') {
    showNotebook(showMap);
    return true;
  }
  if (dev === 'finale') {
    showFinale(true);
    return true;
  }
  if (dev === 'ending') {
    showEnding();
    return true;
  }
  if (dev === 'briefing') {
    showTitle();
    showBriefing();
    return true;
  }
  const scene = dev.replace(/^location-/, '');
  const loc = LOCATIONS.find((l) => l.id === scene || l.scene === scene);
  if (loc) {
    showLocation(loc);
    return true;
  }
  return false;
}

if (!handleDevRoute()) showTitle();
