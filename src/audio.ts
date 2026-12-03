import { SENTENCE_AUDIO, WORD_AUDIO } from './data/audioAssets';
import { WORD_BY_ID } from './data/words';

type Sfx = 'clue' | 'wrong' | 'paper' | 'unlock' | 'win' | 'tap';

export type SpeechFailure = 'muted' | 'unsupported' | 'blocked' | 'missing' | 'failed';
export type SpeechCallbacks = {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (reason: SpeechFailure) => void;
};

/**
 * Music and sound effects are synthesized with Web Audio. Word and sentence
 * pronunciation uses clips rendered at build time, with browser speech
 * synthesis only as a fallback for sentences without a clip.
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicTimer: number | null = null;
  private nextBar = 0;
  private bar = 0;
  private enabled = true;
  private musicWanted = false;
  private voices: SpeechSynthesisVoice[] = [];
  private clip: HTMLAudioElement | null = null;
  private clipCallbacks: SpeechCallbacks | null = null;
  private clipToken = 0;
  private speechToken = 0;
  private utterance: SpeechSynthesisUtterance | null = null;

  get soundEnabled(): boolean {
    return this.enabled;
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (!on) {
      this.stopMusic();
      this.stopClip();
      this.stopSpeech();
    } else if (this.musicWanted) {
      this.startMusic();
    }
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.08);
    }
  }

  /** Must be called from a user gesture at least once. */
  unlock() {
    this.ensure();
    if (this.ctx?.state === 'suspended') void this.ctx.resume();
    if (this.musicWanted && !this.musicTimer) this.startMusic();
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.enabled ? 0.9 : 0;
      this.master.connect(ctx.destination);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.5;
      const delay = ctx.createDelay(1);
      delay.delayTime.value = 0.32;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.24;
      const wet = ctx.createGain();
      wet.gain.value = 0.35;
      this.musicBus.connect(this.master);
      this.musicBus.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(this.master);
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.65;
      this.sfxBus.connect(this.master);
      return ctx;
    } catch {
      return null;
    }
  }

  private note(
    bus: GainNode,
    freq: number,
    at: number,
    dur: number,
    opts: { type?: OscillatorType; gain?: number; harmonic?: number; attack?: number } = {},
  ) {
    const ctx = this.ctx;
    if (!ctx) return;
    const gain = ctx.createGain();
    const peak = opts.gain ?? 0.12;
    const attack = opts.attack ?? 0.012;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    gain.connect(bus);
    const osc = ctx.createOscillator();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, at);
    osc.connect(gain);
    osc.start(at);
    osc.stop(at + dur + 0.05);
    if (opts.harmonic) {
      const h = ctx.createOscillator();
      const hg = ctx.createGain();
      h.type = 'triangle';
      h.frequency.setValueAtTime(freq * opts.harmonic, at);
      hg.gain.setValueAtTime(0.0001, at);
      hg.gain.linearRampToValueAtTime(peak * 0.25, at + attack);
      hg.gain.exponentialRampToValueAtTime(0.0001, at + dur * 0.7);
      h.connect(hg);
      hg.connect(bus);
      h.start(at);
      h.stop(at + dur + 0.05);
    }
  }

  private noise(at: number, dur: number, gainValue: number, freq: number, q = 1) {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus) return;
    const length = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    src.start(at);
  }

  sfx(kind: Sfx) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx || !this.sfxBus) return;
    const t = ctx.currentTime + 0.01;
    switch (kind) {
      case 'clue': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => this.note(this.sfxBus!, f, t + i * 0.075, 0.9, { type: 'sine', gain: 0.16, harmonic: 2 }));
        this.noise(t + 0.18, 0.5, 0.025, 5200, 0.8);
        break;
      }
      case 'wrong': {
        this.note(this.sfxBus, 196, t, 0.36, { type: 'triangle', gain: 0.13, harmonic: 2 });
        this.note(this.sfxBus, 164.81, t + 0.12, 0.34, { type: 'sine', gain: 0.1 });
        this.noise(t, 0.1, 0.05, 480, 1.4);
        break;
      }
      case 'paper': {
        this.noise(t, 0.3, 0.08, 2400, 0.7);
        this.noise(t + 0.05, 0.24, 0.05, 3600, 0.9);
        break;
      }
      case 'unlock': {
        [392, 523.25, 659.25].forEach((f, i) => this.note(this.sfxBus!, f, t + i * 0.1, 0.7, { type: 'sine', gain: 0.12, harmonic: 2 }));
        break;
      }
      case 'win': {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
          this.note(this.sfxBus!, f, t + i * 0.14, 1.4, { type: 'sine', gain: 0.15, harmonic: 2 }),
        );
        break;
      }
      case 'tap': {
        this.note(this.sfxBus, 880, t, 0.07, { type: 'sine', gain: 0.05 });
        break;
      }
    }
  }

  startMusic() {
    this.musicWanted = true;
    const ctx = this.ensure();
    if (!ctx || !this.musicBus || !this.enabled) return;
    if (this.ctx?.state === 'suspended') void this.ctx.resume();
    if (this.musicTimer !== null) return;
    this.nextBar = ctx.currentTime + 0.1;
    this.bar = 0;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 900);
    this.scheduleMusic();
  }

  stopMusic() {
    this.musicWanted = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private scheduleMusic() {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus || !this.enabled) return;
    const beat = 60 / 72;
    const barLen = beat * 4;
    while (this.nextBar < ctx.currentTime + 3) {
      this.playBar(this.nextBar, barLen, bus);
      this.nextBar += barLen;
      this.bar = (this.bar + 1) % 8;
    }
  }

  private playBar(at: number, barLen: number, bus: GainNode) {
    const chords = [
      { root: 110, notes: [220, 261.63, 329.63] },
      { root: 87.31, notes: [174.61, 220, 261.63] },
      { root: 130.81, notes: [261.63, 329.63, 392] },
      { root: 98, notes: [196, 246.94, 293.66] },
    ];
    const barIndex = this.bar % 4;
    const chord = chords[barIndex];
    const beat = barLen / 4;

    this.note(bus, chord.root / 2, at, barLen * 0.95, { type: 'sine', gain: 0.1, attack: 0.4 });
    chord.notes.forEach((f, i) => {
      this.note(bus, f, at + 0.02, barLen * 0.9, { type: 'triangle', gain: 0.028, attack: 0.5 });
      if (i === 0) this.note(bus, f * 2, at + 0.5, barLen * 0.5, { type: 'sine', gain: 0.012, attack: 0.6 });
    });

    const melody: Record<number, number[]> = {
      0: [659.25, 0, 783.99, 0],
      1: [587.33, 0, 523.25, 0],
      2: [659.25, 783.99, 880, 0],
      3: [523.25, 0, 493.88, 440],
      4: [659.25, 0, 880, 0],
      5: [783.99, 0, 659.25, 587.33],
      6: [523.25, 587.33, 659.25, 0],
      7: [440, 0, 493.88, 523.25],
    };
    (melody[this.bar] ?? []).forEach((f, i) => {
      if (f > 0) this.note(bus, f, at + i * beat + 0.02, beat * 1.8, { type: 'sine', gain: 0.035, harmonic: 3 });
    });

    for (let i = 0; i < 4; i++) {
      if (i % 2 === 0) this.note(bus, 1760, at + i * beat, 0.05, { type: 'square', gain: 0.003 });
    }
  }

  /* ------------------------------- speech ------------------------------- */

  initVoices() {
    if (typeof speechSynthesis === 'undefined') return;
    const load = () => {
      this.voices = speechSynthesis.getVoices();
    };
    load();
    try {
      speechSynthesis.addEventListener('voiceschanged', load);
    } catch {
      speechSynthesis.onvoiceschanged = load;
    }
    window.setTimeout(load, 400);
    window.setTimeout(load, 1500);
  }

  canSpeak(): boolean {
    return typeof speechSynthesis !== 'undefined';
  }

  hasVoices(): boolean {
    if (typeof speechSynthesis === 'undefined') return false;
    if (!this.voices.length) this.voices = speechSynthesis.getVoices();
    return this.voices.length > 0;
  }

  private pickVoice(): SpeechSynthesisVoice | null {
    if (!this.voices.length) this.voices = speechSynthesis.getVoices();
    const en = this.voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
    if (!en.length) return null;
    const preferred = en.find((v) => /google us english|samantha|aria|jenny|natural/i.test(v.name));
    return preferred ?? en.find((v) => v.lang.toLowerCase() === 'en-us') ?? en[0];
  }

  private duckMusic(on: boolean) {
    if (!this.ctx || !this.musicBus) return;
    this.musicBus.gain.setTargetAtTime(on ? 0.16 : 0.5, this.ctx.currentTime, 0.12);
  }

  private stopClip() {
    const el = this.clip;
    const cb = this.clipCallbacks;
    this.clipToken += 1;
    this.clip = null;
    this.clipCallbacks = null;
    if (el) {
      try {
        el.pause();
        el.removeAttribute('src');
        el.load();
      } catch {
        // The element may already be detached; nothing else to release.
      }
    }
    this.duckMusic(false);
    cb?.onEnd?.();
  }

  private playClip(url: string, cb: SpeechCallbacks = {}): boolean {
    if (!this.enabled) {
      cb.onError?.('muted');
      return false;
    }
    try {
      this.stopClip();
      this.clipToken += 1;
      const token = this.clipToken;
      const el = new Audio(url);
      el.preload = 'auto';
      el.volume = 1;
      this.clip = el;
      this.clipCallbacks = cb;
      let started = false;
      let finished = false;
      let watchdog = 0;

      const clear = () => {
        window.clearTimeout(watchdog);
        watchdog = 0;
      };
      const fail = (reason: SpeechFailure) => {
        if (finished) return;
        finished = true;
        clear();
        if (this.clip === el) {
          this.clip = null;
          this.clipCallbacks = null;
        }
        this.duckMusic(false);
        cb.onError?.(reason);
      };

      watchdog = window.setTimeout(() => {
        if (!started && token === this.clipToken) {
          try {
            el.pause();
          } catch {
            // Ignore pause failures on timeouts.
          }
          fail('blocked');
        }
      }, 3000);

      el.addEventListener('playing', () => {
        if (token !== this.clipToken || finished) return;
        started = true;
        clear();
        this.duckMusic(true);
        cb.onStart?.();
      });
      el.addEventListener('ended', () => {
        if (token !== this.clipToken || finished) return;
        finished = true;
        clear();
        if (this.clip === el) {
          this.clip = null;
          this.clipCallbacks = null;
        }
        this.duckMusic(false);
        cb.onEnd?.();
      });
      el.addEventListener('error', () => {
        if (token !== this.clipToken || finished) return;
        fail('missing');
      });

      const attempt = () => {
        if (finished || token !== this.clipToken) return;
        try {
          const promise = el.play();
          if (promise && typeof promise.catch === 'function') {
            promise.catch(() => {
              if (finished || token !== this.clipToken) return;
              window.setTimeout(() => {
                if (finished || token !== this.clipToken) return;
                try {
                  const retry = el.play();
                  if (retry && typeof retry.catch === 'function') retry.catch(() => fail('blocked'));
                } catch {
                  fail('blocked');
                }
              }, 140);
            });
          }
        } catch {
          fail('blocked');
        }
      };
      attempt();
      return true;
    } catch {
      cb.onError?.('failed');
      return false;
    }
  }

  /** Words always use the bundled clip when it exists. */
  speakWord(wordId: string, cb: SpeechCallbacks = {}): boolean {
    if (!this.enabled) {
      cb.onError?.('muted');
      return false;
    }
    const wordEntry = WORD_BY_ID[wordId];
    if (!wordEntry) {
      cb.onError?.('missing');
      return false;
    }
    const url = WORD_AUDIO[wordId];
    if (url) return this.playClip(url, cb);
    return this.speak(wordEntry.word, cb);
  }

  /** Example sentences always use the bundled clip when it exists. */
  speakSentence(wordId: string, cb: SpeechCallbacks = {}): boolean {
    if (!this.enabled) {
      cb.onError?.('muted');
      return false;
    }
    const wordEntry = WORD_BY_ID[wordId];
    if (!wordEntry) {
      cb.onError?.('missing');
      return false;
    }
    const url = SENTENCE_AUDIO[wordId];
    if (url) return this.playClip(url, cb);
    return this.speak(wordEntry.sentence, cb);
  }

  speak(text: string, cb: SpeechCallbacks = {}): boolean {
    if (!this.enabled) {
      cb.onError?.('muted');
      return false;
    }
    if (typeof speechSynthesis === 'undefined') {
      cb.onError?.('unsupported');
      return false;
    }
    this.stopClip();
    try {
      speechSynthesis.cancel();
      if (speechSynthesis.paused) speechSynthesis.resume();
    } catch {
      // Cancel is best effort; a fresh utterance still follows.
    }

    const token = ++this.speechToken;
    let utter: SpeechSynthesisUtterance;
    try {
      utter = new SpeechSynthesisUtterance(text);
    } catch {
      cb.onError?.('failed');
      return false;
    }
    this.voices = speechSynthesis.getVoices();
    const voice = this.pickVoice();
    if (voice) utter.voice = voice;
    utter.lang = voice?.lang ?? 'en-US';
    utter.rate = 0.82;
    utter.pitch = 1.02;
    this.utterance = utter;

    let started = false;
    let done = false;
    const watchdog = window.setTimeout(() => {
      if (!started && !done && token === this.speechToken) {
        done = true;
        this.duckMusic(false);
        cb.onError?.('failed');
      }
    }, 2600);

    utter.onstart = () => {
      if (token !== this.speechToken || done) return;
      started = true;
      window.clearTimeout(watchdog);
      this.duckMusic(true);
      cb.onStart?.();
    };
    utter.onend = () => {
      if (token !== this.speechToken || done) return;
      done = true;
      window.clearTimeout(watchdog);
      this.utterance = null;
      this.duckMusic(false);
      cb.onEnd?.();
    };
    utter.onerror = (event) => {
      if (token !== this.speechToken || done) return;
      done = true;
      window.clearTimeout(watchdog);
      this.utterance = null;
      this.duckMusic(false);
      cb.onError?.(event.error === 'not-allowed' ? 'blocked' : 'failed');
    };

    window.setTimeout(() => {
      if (token !== this.speechToken || done) return;
      try {
        speechSynthesis.resume();
        speechSynthesis.speak(utter);
      } catch {
        cb.onError?.('failed');
      }
    }, 60);
    return true;
  }

  /** Stop any clip or speech that is currently playing. */
  stopVoice() {
    this.stopClip();
    this.stopSpeech();
  }

  stopSpeech() {
    this.speechToken += 1;
    if (this.utterance) {
      this.utterance = null;
    }
    if (typeof speechSynthesis !== 'undefined') {
      try {
        speechSynthesis.cancel();
      } catch {
        // Ignore browsers that reject cancel before speech starts.
      }
    }
    this.duckMusic(false);
  }
}

export const audio = new AudioEngine();
