import type { Language } from './locales';

// Explicit letter names keep the phonemizer from treating letters as words or acronyms.
const names: Record<Language, Record<string, string>> = {
  en: {
    A: 'ay', B: 'bee', C: 'see', D: 'dee', E: 'ee', F: 'eff', G: 'gee', H: 'aitch',
    I: 'eye', J: 'jay', K: 'kay', L: 'ell', M: 'em', N: 'en', O: 'oh', P: 'pee',
    Q: 'cue', R: 'are', S: 'ess', T: 'tee', U: 'you', V: 'vee', W: 'double you',
    X: 'ex', Y: 'why', Z: 'zee', Ä: 'A umlaut', Ö: 'O umlaut', Ü: 'U umlaut',
    ẞ: 'sharp S', ' ': 'space', '-': 'hyphen', "'": 'apostrophe', '’': 'apostrophe',
  },
  de: {
    A: 'Ah', B: 'Beh', C: 'Zeh', D: 'Deh', E: 'Eh', F: 'Eff', G: 'Geh', H: 'Hah',
    I: 'Ih', J: 'Jott', K: 'Kah', L: 'Ell', M: 'Emm', N: 'Enn', O: 'Oh', P: 'Peh',
    Q: 'Kuh', R: 'Err', S: 'Ess', T: 'Teh', U: 'Uh', V: 'Vau', W: 'Weh',
    X: 'Iks', Y: 'Ypsilon', Z: 'Zett', Ä: 'Äh', Ö: 'Öh', Ü: 'Üh', ẞ: 'Eszett',
    ' ': 'Leertaste', '-': 'Bindestrich', "'": 'Apostroph', '’': 'Apostroph',
  },
};

export function letterName(key: string, language: Language): string {
  const letter = key.replaceAll('ß', 'ẞ').toLocaleUpperCase(language);
  return names[language][letter] ?? key;
}

export function wordPrompt(word: string, language: Language) {
  const letters = Array.from(new Intl.Segmenter(language, { granularity: 'grapheme' }).segment(word), ({ segment }) => segment);
  const spokenWord = letters.length === 1 ? letterName(word, language) : word.toLocaleLowerCase(language);
  // Separate clips allow deliberate pauses around the spelling.
  return [`${spokenWord}.`, `${letters.map((letter) => letterName(letter, language)).join(', ')}.`, `${spokenWord}.`] as const;
}
