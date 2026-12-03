/**
 * Pronunciation clips rendered at build time (see scripts/generate-audio.mjs).
 * Vite fingerprints and emits these files; no runtime speech service is needed.
 */
import { AUDIO_VERSION } from './audioVersion';

const wordFiles = import.meta.glob<string>('../assets/audio/words/*.wav', {
  eager: true,
  query: '?url',
  import: 'default',
});
const sentenceFiles = import.meta.glob<string>('../assets/audio/sentences/*.wav', {
  eager: true,
  query: '?url',
  import: 'default',
});

function byBasename(files: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [file, url] of Object.entries(files)) {
    const name = file.split('/').pop() ?? '';
    out[name.replace(/\.wav$/, '')] = `${url}?v=${AUDIO_VERSION}`;
  }
  return out;
}

export const WORD_AUDIO = byBasename(wordFiles);
export const SENTENCE_AUDIO = byBasename(sentenceFiles);
