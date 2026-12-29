/** Some browsers stop speaking part-way through a long text, so each piece stays short. */
const MAX_PIECE = 200;

/** Splits text into pieces of up to `max` characters, at sentence ends where possible, then at spaces. */
export function splitForSpeech(text: string, max = MAX_PIECE): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.replace(/([.?!।]) /g, '$1\n').split('\n');
  const parts = sentences.flatMap((s) => (s.length <= max ? [s] : s.split(' ')));
  return parts.reduce<string[]>((pieces, part) => {
    const last = pieces.at(-1);
    return last !== undefined && last.length + 1 + part.length <= max ? [...pieces.slice(0, -1), `${last} ${part}`] : [...pieces, part];
  }, []);
}

type VoiceLike = Pick<SpeechSynthesisVoice, 'lang' | 'localService'>;

const languageOf = (tag: string): string => tag.toLowerCase().split(/[-_]/)[0];

/** The best voice for a language: the Indian one, then one on the device, then any. Undefined when there is none. */
export function pickVoice<T extends VoiceLike>(voices: readonly T[], language: 'en' | 'hi'): T | undefined {
  const matches = voices.filter((v) => languageOf(v.lang) === language);
  const score = (v: T) => (/[-_]in$/i.test(v.lang) ? 2 : 0) + (v.localService ? 1 : 0);
  return [...matches].sort((a, b) => score(b) - score(a))[0];
}
