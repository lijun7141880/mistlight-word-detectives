import { LOCATIONS } from './data/case';
import { WORDS } from './data/words';

const STORAGE_KEY = 'mistlight-case-v1';

export type WordStat = {
  seen: number;
  right: number;
  wrong: number;
  box: number;
  last: number;
};

export type Settings = {
  sound: boolean;
};

export type SaveData = {
  version: 1;
  solved: Record<string, true>;
  evidence: string[];
  words: Record<string, WordStat>;
  suspect: string | null;
  finished: boolean;
  startedAt: number;
  settings: Settings;
};

function freshWords(): Record<string, WordStat> {
  return {};
}

function freshSave(): SaveData {
  return {
    version: 1,
    solved: {},
    evidence: [],
    words: freshWords(),
    suspect: null,
    finished: false,
    startedAt: Date.now(),
    settings: { sound: true },
  };
}

function normalize(raw: unknown): SaveData {
  const fresh = freshSave();
  if (!raw || typeof raw !== 'object') return fresh;
  const data = raw as Partial<SaveData>;
  return {
    version: 1,
    solved: typeof data.solved === 'object' && data.solved ? { ...data.solved } : {},
    evidence: Array.isArray(data.evidence) ? [...new Set(data.evidence.filter((e) => typeof e === 'string'))] : [],
    words: typeof data.words === 'object' && data.words ? { ...fresh.words, ...data.words } : fresh.words,
    suspect: typeof data.suspect === 'string' ? data.suspect : null,
    finished: data.finished === true,
    startedAt: typeof data.startedAt === 'number' ? data.startedAt : Date.now(),
    settings: {
      sound: data.settings?.sound !== false,
    },
  };
}

let save: SaveData = (() => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalize(JSON.parse(raw)) : freshSave();
  } catch {
    return freshSave();
  }
})();

const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Private mode or full storage: keep playing in memory.
  }
  listeners.forEach((fn) => fn());
}

export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function data(): SaveData {
  return save;
}

export function hasProgress(): boolean {
  return save.evidence.length > 0 || Object.keys(save.solved).length > 0;
}

export function setSound(on: boolean) {
  save.settings.sound = on;
  persist();
}

export function isSolved(hotspotId: string): boolean {
  return save.solved[hotspotId] === true;
}

export function markSeen(wordId: string) {
  const stat = save.words[wordId];
  if (!stat) {
    save.words[wordId] = { seen: 1, right: 0, wrong: 0, box: 0, last: Date.now() };
    persist();
    return;
  }
  if (stat.seen === 0) {
    stat.seen = 1;
    stat.last = Date.now();
    persist();
  }
}

export function seeWords(wordIds: string[]) {
  let changed = false;
  for (const id of wordIds) {
    if (!save.words[id]) {
      save.words[id] = { seen: 1, right: 0, wrong: 0, box: 0, last: Date.now() };
      changed = true;
    } else if (save.words[id].seen === 0) {
      save.words[id].seen = 1;
      save.words[id].last = Date.now();
      changed = true;
    }
  }
  if (changed) persist();
}

export function recordAnswer(wordId: string, correct: boolean) {
  const stat: WordStat = save.words[wordId] ?? {
    seen: 1,
    right: 0,
    wrong: 0,
    box: 0,
    last: 0,
  };
  stat.seen = Math.max(1, stat.seen);
  stat.last = Date.now();
  if (correct) {
    stat.right += 1;
    stat.box = Math.min(4, stat.box + 1);
  } else {
    stat.wrong += 1;
    stat.box = 0;
  }
  save.words[wordId] = stat;
  persist();
}

export function solveHotspot(hotspotId: string, evidenceId: string) {
  save.solved[hotspotId] = true;
  if (!save.evidence.includes(evidenceId)) save.evidence.push(evidenceId);
  persist();
}

export function setSuspect(id: string) {
  save.suspect = id;
  persist();
}

export function finishCase() {
  save.finished = true;
  for (const w of WORDS) {
    const stat = save.words[w.id];
    if (!stat) {
      save.words[w.id] = { seen: 1, right: 0, wrong: 0, box: 0, last: Date.now() };
    }
  }
  persist();
}

export function resetAll() {
  save = freshSave();
  persist();
}

export type LocationProgress = {
  solved: number;
  total: number;
  complete: boolean;
  unlocked: boolean;
};

export function locationProgress(): Record<string, LocationProgress> {
  const result: Record<string, LocationProgress> = {};
  let previousComplete = true;
  for (const loc of LOCATIONS) {
    const solved = loc.hotspots.filter((h) => isSolved(h.id)).length;
    const complete = solved === loc.hotspots.length;
    result[loc.id] = { solved, total: loc.hotspots.length, complete, unlocked: previousComplete };
    previousComplete = complete;
  }
  return result;
}

export function allLocationsComplete(): boolean {
  return LOCATIONS.every((loc) => loc.hotspots.every((h) => isSolved(h.id)));
}

export function caseStats() {
  const solvedPuzzles = Object.keys(save.solved).length;
  const seen = WORDS.filter((w) => (save.words[w.id]?.seen ?? 0) > 0);
  const attempted = WORDS.filter((w) => {
    const s = save.words[w.id];
    return s && s.right + s.wrong > 0;
  });
  const right = WORDS.reduce((sum, w) => sum + (save.words[w.id]?.right ?? 0), 0);
  const wrong = WORDS.reduce((sum, w) => sum + (save.words[w.id]?.wrong ?? 0), 0);
  const mastered = WORDS.filter((w) => (save.words[w.id]?.box ?? 0) >= 2);
  return {
    solvedPuzzles,
    seen: seen.length,
    attempted: attempted.length,
    right,
    wrong,
    mastered: mastered.length,
    totalWords: WORDS.length,
    accuracy: right + wrong === 0 ? 0 : Math.round((right / (right + wrong)) * 100),
  };
}

export function masteryOf(wordId: string): { box: number; label: string } {
  const box = save.words[wordId]?.box ?? 0;
  if (box >= 4) return { box, label: '很熟练' };
  if (box >= 2) return { box, label: '已掌握' };
  if (box >= 1) return { box, label: '在练习' };
  return { box, label: '需复习' };
}

/** Words most worth practising: low boxes and past mistakes first. */
export function reviewQueue(count: number, includeUnseen: boolean): string[] {
  const pool = WORDS.filter((w) => includeUnseen || (save.words[w.id]?.seen ?? 0) > 0);
  const weighted = pool
    .map((w) => {
      const s = save.words[w.id];
      const weight = 1 + (4 - (s?.box ?? 0)) + Math.min(3, s?.wrong ?? 0) * 0.8;
      return { id: w.id, weight: Math.random() * weight };
    })
    .sort((a, b) => b.weight - a.weight)
    .slice(0, count)
    .map((w) => w.id);
  return weighted;
}
