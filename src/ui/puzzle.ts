import { icon } from '../art/scenes';
import { audio } from '../audio';
import type { Puzzle } from '../data/case';
import { word } from '../data/words';
import { markSeen, recordAnswer } from '../state';
import { esc, toast } from './dom';

export type PuzzleCallbacks = {
  onCorrect: () => void;
  onWrong: () => void;
  onHint?: () => void;
  onClose: () => void;
};

const KIND_LABEL: Record<Puzzle['kind'], string> = {
  spell: '拼写',
  meaning: '词义',
  listen: '听音',
  cloze: '填空',
  order: '组句',
};

const KIND_TIP: Record<Puzzle['kind'], string> = {
  spell: '点字母拼出单词；点已填写的格子可以取回字母。',
  meaning: '读一读中文，选出正确的英文单词。',
  listen: '点喇叭可以反复听。',
  cloze: '读一读句子，选出合适的单词补全它。',
  order: '按顺序点击词语，把它们排成一句通顺的英文。',
};

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createPuzzleSheet(
  puzzle: Puzzle,
  cb: PuzzleCallbacks,
  meta: { label?: string } = {},
): { el: HTMLElement; destroy: () => void } {
  const target = word(puzzle.wordId);
  const timers: number[] = [];
  const cleanupFns: Array<() => void> = [];
  let done = false;
  markSeen(puzzle.wordId);

  const el = document.createElement('div');
  el.className = 'sheet puzzle-sheet';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', '证物检查');

  el.innerHTML = `
    <div class="puzzle-head">
      <span class="step">${meta.label ?? `证物检查 · ${KIND_LABEL[puzzle.kind]}`}</span>
      <div class="puzzle-tools">
        <button class="hint-btn" type="button" data-hint>${icon('spark')}<span>小闪提示</span></button>
        <button class="sheet-close" type="button" data-close aria-label="关闭">${closeIcon()}</button>
      </div>
    </div>
    <div class="puzzle-body">
      <p class="puzzle-label">CASE FILE · ${target.word.toUpperCase()}</p>
      <h3 class="puzzle-prompt">${esc(puzzle.prompt)}<small>${KIND_TIP[puzzle.kind]}</small></h3>
      <div class="puzzle-stage"></div>
      <div class="feedback" role="status" aria-live="polite"></div>
    </div>
    <div class="puzzle-foot">
      <button class="ghost-paper" type="button" data-close>先离开，等会儿再来</button>
      <span class="chip">答错也没关系，线索不会消失</span>
    </div>
  `;

  const stage = el.querySelector<HTMLElement>('.puzzle-stage')!;
  const feedback = el.querySelector<HTMLElement>('.feedback')!;

  function setFeedback(message: string, kind: 'ok' | 'err' | 'info' = 'info', iconName: 'check' | 'spark' = 'spark') {
    feedback.className = `feedback ${kind}`;
    feedback.innerHTML = `${icon(iconName)}<span>${esc(message)}</span>`;
  }

  function shake(node: HTMLElement) {
    node.classList.remove('shake');
    void node.offsetWidth;
    node.classList.add('shake');
  }

  function success(message?: string) {
    if (done) return;
    done = true;
    setFeedback(message ?? `找到了！${target.word} 就是「${target.zh}」。`, 'ok', 'check');
    audio.sfx('clue');
    audio.speakWord(puzzle.wordId);
    timers.push(
      window.setTimeout(() => {
        cb.onCorrect();
      }, 950),
    );
  }

  function wrong(message: string) {
    recordAnswer(puzzle.wordId, false);
    audio.sfx('wrong');
    setFeedback(message, 'err');
    cb.onWrong();
  }

  el.querySelectorAll<HTMLButtonElement>('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => cb.onClose());
  });

  const hintBtn = el.querySelector<HTMLButtonElement>('[data-hint]')!;

  const keydown = (event: KeyboardEvent) => {
    if (done) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      cb.onClose();
    }
  };
  document.addEventListener('keydown', keydown);

  if (puzzle.kind === 'spell') {
    setupSpell();
  } else if (puzzle.kind === 'order') {
    setupOrder();
  } else {
    setupChoice();
  }

  /* ------------------------------------------------------------------ */
  function setupChoice() {
    const options = 'options' in puzzle ? puzzle.options : [];
    const isListen = puzzle.kind === 'listen';
    const isCloze = puzzle.kind === 'cloze';

    const meaning = `<div class="meaning-row">
      <span class="big-emoji" aria-hidden="true">${target.emoji}</span>
      <div>
        <div class="zh">${esc(target.zh)}</div>
        <div class="ipa">${esc(target.ipa)}</div>
      </div>
    </div>`;

    let listenMarkup = '';
    if (isListen) {
      listenMarkup = `
        <div class="listen-box">
          <button class="listen-btn" type="button" data-listen aria-label="播放单词">
            ${soundIcon()}
          </button>
          <div class="listen-note" data-listen-note>点一下，听小闪念单词</div>
          <div class="listen-note" data-meaning-hint hidden>小闪：${esc(target.emoji)} ${esc(target.zh)}</div>
        </div>`;
    }

    let clozeMarkup = '';
    if (isCloze) {
      const raw = 'sentence' in puzzle ? puzzle.sentence : '';
      const parts = raw.split('______');
      clozeMarkup = `<p class="sentence" data-sentence>${esc(parts[0])}<span class="blank" data-blank>?</span>${esc(parts[1] ?? '')}</p>
        <div class="sentence-actions">
          <button class="text-btn" type="button" data-speak-sentence>${soundIcon()} 听句子</button>
        </div>`;
    }

    stage.innerHTML = `
      ${isListen ? listenMarkup : ''}
      ${!isListen && !isCloze ? meaning : ''}
      ${clozeMarkup}
      <div class="options" data-options></div>
    `;

    const optionsHost = stage.querySelector<HTMLElement>('[data-options]')!;
    const keys = ['A', 'B', 'C', 'D'];
    options.forEach((id, index) => {
      const w = word(id);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'option';
      button.dataset.optionId = id;
      button.innerHTML = `<span class="key">${keys[index] ?? index + 1}</span><span>${esc(w.word)}</span>${
        isListen ? '' : `<span class="opt-spk" data-speak="${id}" role="button" tabindex="-1" aria-label="听 ${esc(w.word)}">${soundIcon()}</span>`
      }`;
      button.addEventListener('click', (event) => {
        if (done) return;
        const speakTarget = (event.target as HTMLElement).closest('[data-speak]');
        if (speakTarget && !isListen) {
          event.stopPropagation();
          if (!audio.soundEnabled) {
            toast('声音已关闭，点右上角的喇叭打开', 'info');
            return;
          }
          audio.speakWord(id);
          return;
        }
        choose(button, id);
      });
      optionsHost.appendChild(button);
    });

    const onChoiceKey = (event: KeyboardEvent) => {
      if (done || event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      const index = /^[1-4]$/.test(key)
        ? Number(key) - 1
        : /^[a-d]$/.test(key)
          ? key.charCodeAt(0) - 97
          : -1;
      if (index < 0 || index >= options.length) return;
      const optionButton = optionsHost.children[index] as HTMLButtonElement | undefined;
      if (optionButton && !optionButton.disabled) {
        event.preventDefault();
        optionButton.click();
      }
    };
    document.addEventListener('keydown', onChoiceKey);
    cleanupFns.push(() => document.removeEventListener('keydown', onChoiceKey));

    function choose(button: HTMLButtonElement, id: string) {
      if (button.disabled) return;
      if (id === puzzle.wordId) {
        button.classList.add('correct');
        optionsHost.querySelectorAll<HTMLButtonElement>('.option').forEach((b) => {
          b.disabled = true;
        });
        if (isCloze) {
          const blank = stage.querySelector<HTMLElement>('[data-blank]');
          if (blank) {
            blank.textContent = target.word;
            blank.className = 'blank filled';
          }
        }
        recordAnswer(puzzle.wordId, true);
        success(
          isCloze
            ? `补对了：${target.word} 是「${target.zh}」。`
            : `找到了！${target.word} 就是「${target.zh}」。`,
        );
      } else {
        button.classList.add('wrong');
        button.disabled = true;
        wrong(`再想想。${word(id).word} 是「${word(id).zh}」，不是这里要的词。`);
      }
    }

    if (isListen) {
      const listenBtn = stage.querySelector<HTMLButtonElement>('[data-listen]');
      const note = stage.querySelector<HTMLElement>('[data-listen-note]');
      const meaningHint = stage.querySelector<HTMLElement>('[data-meaning-hint]');
      const play = (announce = true) => {
        if (!audio.soundEnabled) {
          if (note) note.textContent = '声音已关闭，先看含义提示。';
          meaningHint?.removeAttribute('hidden');
          if (announce) toast('声音已关闭，点右上角的喇叭打开', 'info');
          return;
        }
        listenBtn?.classList.add('is-speaking');
        const ok = audio.speakWord(target.word, {
          onStart: () => {
            if (note) note.textContent = '正在读单词…';
          },
          onEnd: () => {
            listenBtn?.classList.remove('is-speaking');
            if (note) note.textContent = '再听一次也可以';
          },
          onError: (reason) => {
            listenBtn?.classList.remove('is-speaking');
            meaningHint?.removeAttribute('hidden');
            if (note) {
              note.textContent =
                reason === 'muted' ? '声音已关闭，先看含义提示。' : '暂时不能播放语音，先看含义提示。';
            }
          },
        });
        if (!ok) {
          listenBtn?.classList.remove('is-speaking');
          meaningHint?.removeAttribute('hidden');
        }
      };
      listenBtn?.addEventListener('click', () => play());
      timers.push(window.setTimeout(() => play(false), 420));
    }

    const speakSentence = stage.querySelector<HTMLButtonElement>('[data-speak-sentence]');
    speakSentence?.addEventListener('click', () => {
      if (!audio.soundEnabled) {
        toast('声音已关闭，点右上角的喇叭打开', 'info');
        return;
      }
      audio.speakSentence(puzzle.wordId, {
        onError: () => setFeedback('暂时不能朗读句子，可以读一读屏幕上的句子。', 'info'),
      });
    });

    hintBtn.addEventListener('click', () => {
      if (done) return;
      if (isListen) {
        const hint = stage.querySelector<HTMLElement>('[data-meaning-hint]');
        if (hint) hint.removeAttribute('hidden');
        setFeedback(`小闪提示：这个词是「${target.zh}」。`, 'info');
        cb.onHint?.();
        return;
      }
      const candidates = [...optionsHost.querySelectorAll<HTMLButtonElement>('.option')].filter(
        (b) => !b.disabled && b.dataset.optionId !== puzzle.wordId,
      );
      if (candidates.length) {
        const victim = candidates[0];
        victim.disabled = true;
        victim.style.textDecoration = 'line-through';
        victim.style.opacity = '0.35';
        setFeedback('小闪帮你排除了一个错误的选项。', 'info');
        cb.onHint?.();
      }
    });
  }

  /* ------------------------------------------------------------------ */
  function setupSpell() {
    const answer = target.word.toLowerCase();
    const letters = answer.split('');
    const extra = puzzle.kind === 'spell' ? puzzle.extraLetters : [];
    const tiles = shuffle([...letters, ...extra]).map((ch, id) => ({ ch, id, used: false }));
    let slots: number[] = [];
    let bad = false;

    stage.innerHTML = `
      <div class="slots" data-slots role="group" aria-label="拼好的单词"></div>
      <div class="letters" data-tiles role="group" aria-label="可用的字母"></div>
      <div class="sentence-actions">
        <button class="text-btn" type="button" data-speak>${soundIcon()} 听一听</button>
        <button class="text-btn" type="button" data-clear>重新排列</button>
      </div>
    `;

    const slotsHost = stage.querySelector<HTMLElement>('[data-slots]')!;
    const tilesHost = stage.querySelector<HTMLElement>('[data-tiles]')!;

    function render() {
      slotsHost.innerHTML = '';
      for (let i = 0; i < letters.length; i++) {
        const tileId = slots[i] ?? -1;
        const slot = document.createElement('button');
        slot.type = 'button';
        slot.className = `slot${tileId >= 0 ? ' filled' : ''}${bad ? ' bad' : ''}`;
        slot.textContent = tileId >= 0 ? tiles[tileId].ch : '';
        slot.setAttribute('aria-label', tileId >= 0 ? `第 ${i + 1} 个字母 ${tiles[tileId].ch}` : `第 ${i + 1} 个空位`);
        if (tileId >= 0 && !done) {
          slot.addEventListener('click', () => {
            slots = slots.filter((id) => id !== tileId);
            tiles[tileId].used = false;
            bad = false;
            render();
          });
        }
        slotsHost.appendChild(slot);
      }

      tilesHost.innerHTML = '';
      tiles.forEach((tile) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `letter${tile.used ? ' used' : ''}`;
        btn.textContent = tile.ch;
        btn.disabled = tile.used || done;
        btn.setAttribute('aria-label', `字母 ${tile.ch}`);
        btn.addEventListener('click', () => place(tile.id));
        tilesHost.appendChild(btn);
      });
    }

    function place(tileId: number) {
      if (done || tiles[tileId].used || slots.length >= letters.length) return;
      tiles[tileId].used = true;
      slots.push(tileId);
      bad = false;
      render();
      if (slots.length === letters.length) {
        timers.push(window.setTimeout(check, 220));
      }
    }

    function clearSlots() {
      slots.forEach((id) => {
        tiles[id].used = false;
      });
      slots = [];
      bad = false;
      render();
    }

    function check() {
      if (done) return;
      const attempt = slots.map((id) => tiles[id].ch).join('');
      if (attempt === answer) {
        slots.forEach((id, i) => {
          const slot = slotsHost.children[i] as HTMLElement | undefined;
          slot?.classList.add('ok');
          slot?.classList.remove('bad');
        });
        recordAnswer(puzzle.wordId, true);
        success(`拼对了！${target.word} 是「${target.zh}」。`);
      } else {
        bad = true;
        render();
        shake(stage);
        wrong(`还差一点。${target.word} 有 ${letters.length} 个字母，再试一次。`);
        timers.push(
          window.setTimeout(() => {
            clearSlots();
          }, 1200),
        );
      }
    }

    stage.querySelector('[data-speak]')?.addEventListener('click', () => {
      if (!audio.soundEnabled) {
        toast('声音已关闭，点右上角的喇叭打开', 'info');
        return;
      }
      audio.speakWord(target.word);
    });
    stage.querySelector('[data-clear]')?.addEventListener('click', () => {
      if (!done) clearSlots();
    });

    hintBtn.addEventListener('click', () => {
      if (done) return;
      bad = false;
      let index = 0;
      while (index < slots.length && tiles[slots[index]].ch === letters[index]) index++;
      if (index >= letters.length) {
        check();
        return;
      }
      const need = letters[index];
      const tile = tiles.find((t) => !t.used && t.ch === need);
      if (tile) {
        slots = slots.slice(0, index);
        for (const t of tiles) t.used = slots.includes(t.id);
        slots.push(tile.id);
        tile.used = true;
        render();
        setFeedback(`小闪提示：第 ${index + 1} 个字母是「${need}」。`, 'info');
        cb.onHint?.();
        if (slots.length === letters.length) timers.push(window.setTimeout(check, 320));
      }
    });

    const typed = (event: KeyboardEvent) => {
      if (done) return;
      if (/^[a-zA-Z]$/.test(event.key)) {
        const ch = event.key.toLowerCase();
        const tile = tiles.find((t) => !t.used && t.ch === ch);
        if (tile) place(tile.id);
      } else if (event.key === 'Backspace' && slots.length) {
        event.preventDefault();
        const id = slots[slots.length - 1];
        slots.pop();
        tiles[id].used = false;
        render();
      } else if (event.key === 'Enter' && slots.length === letters.length) {
        check();
      }
    };
    document.addEventListener('keydown', typed);
    cleanupFns.push(() => document.removeEventListener('keydown', typed));

    render();
  }

  /* ------------------------------------------------------------------ */
  function setupOrder() {
    const fullAnswer = puzzle.kind === 'order' ? puzzle.answer : '';
    const tokens = fullAnswer.split(' ');
    const order = shuffle(tokens).map((text, id) => ({ text, id }));
    let answer: number[] = [];
    let solved = false;

    stage.innerHTML = `
      <div class="order-answer" data-answer aria-label="你的句子"></div>
      <div class="order-tray" data-tray aria-label="词语"></div>
      <div class="sentence-actions">
        <button class="btn paper small" type="button" data-check>检查语序</button>
      </div>
    `;

    const answerHost = stage.querySelector<HTMLElement>('[data-answer]')!;
    const trayHost = stage.querySelector<HTMLElement>('[data-tray]')!;

    function render() {
      answerHost.innerHTML = answer.length
        ? ''
        : '<span class="placeholder">点击下面的词语，按顺序放进来</span>';
      answer.forEach((id, pos) => {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'word-tile';
        tile.textContent = order[id].text;
        tile.setAttribute('aria-label', `第 ${pos + 1} 个词 ${order[id].text}，点击移回`);
        tile.addEventListener('click', () => {
          if (solved) return;
          answer = answer.filter((x) => x !== id);
          render();
        });
        answerHost.appendChild(tile);
      });

      trayHost.innerHTML = '';
      order.forEach((token) => {
        if (answer.includes(token.id)) return;
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'word-tile';
        tile.textContent = token.text;
        tile.disabled = solved;
        tile.addEventListener('click', () => {
          if (solved) return;
          answer.push(token.id);
          render();
        });
        trayHost.appendChild(tile);
      });
    }

    function check() {
      if (solved || done) return;
      if (answer.length < tokens.length) {
        setFeedback(`还差 ${tokens.length - answer.length} 个词。`, 'info');
        return;
      }
      const attempt = answer.map((id) => order[id].text).join(' ');
      if (attempt === fullAnswer) {
        solved = true;
        recordAnswer(puzzle.wordId, true);
        success(`句子通了：${fullAnswer}`);
      } else {
        recordAnswer(puzzle.wordId, false);
        audio.sfx('wrong');
        shake(answerHost);
        setFeedback('语序还不太对。先找到句子的主角，再想它做了什么。', 'err');
        cb.onWrong();
      }
    }

    stage.querySelector<HTMLButtonElement>('[data-check]')?.addEventListener('click', check);

    hintBtn.addEventListener('click', () => {
      if (solved || done) return;
      let pos = 0;
      while (
        pos < answer.length &&
        answer[pos] !== undefined &&
        order[answer[pos]].text === tokens[pos]
      ) {
        pos++;
      }
      answer = answer.slice(0, pos);
      if (pos < tokens.length) {
        const next = tokens[pos];
        const token = order.find((t) => t.text === next && !answer.includes(t.id));
        if (token) answer.push(token.id);
        setFeedback(`小闪提示：第 ${pos + 1} 个词是「${next}」。`, 'info');
        cb.onHint?.();
      }
      render();
    });

    const keys = (event: KeyboardEvent) => {
      if (event.key === 'Enter') check();
      if (event.key === 'Backspace' && answer.length && !solved) {
        event.preventDefault();
        answer.pop();
        render();
      }
    };
    document.addEventListener('keydown', keys);
    cleanupFns.push(() => document.removeEventListener('keydown', keys));

    render();
  }

  function destroy() {
    audio.stopVoice();
    document.removeEventListener('keydown', keydown);
    cleanupFns.forEach((fn) => fn());
    timers.forEach((t) => window.clearTimeout(t));
  }

  return { el, destroy };
}

function closeIcon(): string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
}

function soundIcon(): string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4Z" fill="currentColor"/><path d="M16 8.5q2.5 3.5 0 7M19 6q4 6 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
}
