import '@fontsource-variable/outfit';
import '@fontsource-variable/fredoka';
import './style.css';
import bird from './pip.svg?url';
import pip from './pip.svg?raw';
import { builtins, type Dictionary } from './dictionaries';
import { icon } from './icons';
import { mountKeyboard } from './keyboard';
import { mountPip } from './pip';
import { locales, type Language } from './locales';
import { GameAudio } from './audio';

const safe = (value: string) => value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const read = <T,>(name: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem('typebird:' + name) ?? 'null') ?? fallback; }
  catch { return fallback; }
};
const save = (name: string, value: unknown) => {
  try { localStorage.setItem('typebird:' + name, JSON.stringify(value)); } catch { /* Play still works without storage. */ }
};
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const lettersOf = (text: string) => Array.from(segmenter.segment(text), ({ segment }) => segment);
const normalize = (text: string) => text.normalize('NFC').replaceAll('ß', 'ẞ').toUpperCase();

// German is the starting language, with explicit language choices remembered.
let language: Language = read<string>('language', 'de') === 'en' ? 'en' : 'de';
let custom = read<Dictionary[]>('dictionaries', []);
let selected = builtins[language][0];
let mode: 'menu' | 'practice' | 'free' = 'menu';
let wordIndex = 0;
let position = 0;
let completed = false;
let wrong = '';
let wordVersion = 0;
let soundEnabled = read('sound', true);
let nextTimer: ReturnType<typeof setTimeout> | undefined;
let errorTimer: ReturnType<typeof setTimeout> | undefined;
let editing: string | undefined;
let opener: HTMLButtonElement | null = null;

const dictionaries = () => [...builtins[language], ...custom];
const copy = () => locales[language];
const word = () => selected.words[wordIndex];
const celebrationTime = 2200;

$('#app').innerHTML = `
  <main>
    <section class="menu" id="menu" aria-labelledby="menu-title">
      <div class="menu-actions">
        <div class="language-toggle" id="language-toggle" role="group">
          <button type="button" data-language="en" lang="en" aria-label="English">EN</button>
          <button type="button" data-language="de" lang="de" aria-label="Deutsch">DE</button>
        </div>
        <button class="icon-button" data-sound type="button"></button>
        <button class="icon-button" id="settings" type="button">${icon('gear-six')}</button>
      </div>
      <div class="picker">
        <img class="picker-bird" src="${bird}" alt="">
        <h1 id="menu-title" tabindex="-1"></h1>
        <div class="dictionary-list" id="dictionary-list"></div>
      </div>
    </section>
    <section id="session" class="session" hidden>
      <button type="button" id="back" class="icon-button back">${icon('arrow-left')}</button>
      <div class="session-audio">
        <span id="voice-status" hidden></span>
        <button class="icon-button session-sound" data-sound type="button"></button>
      </div>
      <section id="practice" class="stage" tabindex="-1">
        <span class="spark spark-one" aria-hidden="true">✦</span><span class="spark spark-two" aria-hidden="true">✧</span><span class="spark spark-three" aria-hidden="true">✦</span>
        <div class="word-area" id="word-area">
          <span class="word-emoji" id="word-emoji" aria-hidden="true"></span>
          <div id="word" class="word"></div>
        </div>
        <div class="pip" aria-hidden="true"><div class="pip-ground"></div><div class="pip-facing"><div class="pip-flight">${pip}</div></div></div>
        <span class="sr-only" id="announcement" role="status"></span>
        <input id="touch-input" class="sr-only" type="text" tabindex="-1" enterkeyhint="next" autocomplete="off" autocapitalize="off" spellcheck="false">
        <div id="keyboard" class="keyboard" hidden></div>
      </section>
      <section class="notepad" id="free" hidden aria-label="FreeType">
        <textarea id="pad" spellcheck="false"></textarea>
      </section>
    </section>
  </main>
  <dialog id="settings-dialog" aria-labelledby="settings-title">
    <div class="dialog-head"><h2 id="settings-title"></h2><button type="button" class="icon-button" id="close-settings">${icon('x')}</button></div>
    <div id="manage-list"></div>
    <form id="dictionary-form">
      <h3 id="form-title"></h3>
      <label for="dict-name" id="name-label"></label><input required maxlength="36" id="dict-name">
      <label for="dict-words"><span id="words-label"></span> <small id="word-instructions"></small></label>
      <textarea required id="dict-words" rows="5" maxlength="6000"></textarea>
      <p class="error" id="form-error" role="alert"></p>
      <div class="form-actions"><button class="secondary" id="new-dict" type="button" hidden></button><button class="primary" id="save-dict" type="submit"></button></div>
    </form>
  </dialog>
`;

const settings = $<HTMLDialogElement>('#settings-dialog');
const touch = $<HTMLInputElement>('#touch-input');
const pad = $<HTMLTextAreaElement>('#pad');
const birdMotion = mountPip($('#practice'), $('.pip'));
// Kept hidden for now so the physical keyboard is the focus of the game.
const keyboard = mountKeyboard($('#keyboard'), typeKey);
const audio = new GameAudio(renderAudio);
audio.setEnabled(soundEnabled);

function renderAudio() {
  const t = copy();
  document.querySelectorAll<HTMLButtonElement>('[data-sound]').forEach((button) => {
    button.innerHTML = icon(soundEnabled ? 'speaker-high' : 'speaker-slash');
    button.setAttribute('aria-label', t.sound);
    button.setAttribute('aria-pressed', String(soundEnabled));
    button.title = t.sound;
  });
  const status = $('#voice-status');
  status.textContent = audio.status === 'loading' ? t.voiceLoading : audio.status === 'fallback' ? (audio.hasSystemVoice ? t.voiceFallback : t.voiceUnavailable) : '';
  status.hidden = !soundEnabled || !status.textContent;
}

document.querySelectorAll('[data-sound]').forEach((button) => button.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  save('sound', soundEnabled);
  audio.setEnabled(soundEnabled);
  if (soundEnabled && mode !== 'menu') {
    audio.begin(language);
    if (mode === 'practice' && !completed) audio.prompt(word().text);
  }
  renderAudio();
}));

function renderLanguage() {
  const t = copy();
  document.documentElement.lang = language;
  document.title = t.title;
  $('#menu-title').textContent = t.choose;
  $('#language-toggle').setAttribute('aria-label', t.language);
  $('#language-toggle').querySelectorAll<HTMLButtonElement>('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  });
  for (const [id, label] of Object.entries({
    settings: t.settings, back: t.back, session: t.typing, practice: t.currentWord,
    'touch-input': t.wordInput, pad: t.notepad, 'close-settings': t.close,
  })) $('#' + id).setAttribute('aria-label', label);
  $('#settings').title = t.settings;
  $('#back').title = t.back;
  $('#settings-title').textContent = t.dictionaries;
  $('#name-label').textContent = t.name;
  $('#words-label').textContent = t.words;
  $('#word-instructions').textContent = t.instructions;
  $<HTMLTextAreaElement>('#dict-words').placeholder = t.examples;
  $('#new-dict').textContent = t.cancel;
  $('#save-dict').textContent = t.save;
  renderAudio();
  renderDictionaryList();
}

$('#language-toggle').addEventListener('click', (event) => {
  const next = (event.target as HTMLElement).closest('button')?.dataset.language;
  if ((next !== 'en' && next !== 'de') || next === language) return;
  language = next;
  save('language', language);
  renderLanguage();
});

function renderDictionaryList() {
  $('#dictionary-list').innerHTML = dictionaries().map((dict, i) => `
    <button type="button" class="dictionary-item shade-${i % 5}" data-dictionary="${safe(dict.id)}">
      <span class="dictionary-icon" aria-hidden="true">${safe(dict.emoji)}</span><span>${safe(dict.name)}</span>
    </button>`).join('') + `
    <button type="button" class="dictionary-item free-choice" data-free>
      <span class="dictionary-icon" aria-hidden="true">${icon('note-pencil')}</span><span>FreeType</span>
    </button>`;
}

function renderWord() {
  const entry = word();
  const chars = lettersOf(entry.text);
  const wordElement = $('#word');
  wordElement.style.setProperty('--length', String(chars.length));
  wordElement.setAttribute('aria-label', entry.text);
  wordElement.innerHTML = chars.map((char, index) => `<span aria-hidden="true" class="letter ${index < position ? 'solid' : ''} ${index === position ? 'current' : ''} ${char === ' ' ? 'space-letter' : ''} ${index === position && wrong ? 'wrong' : ''}">${safe(char === ' ' ? '␣' : char)}</span>`).join('');
  $('#word-emoji').textContent = entry.emoji ?? '';
  $('#word-emoji').hidden = !entry.emoji;
  $('#practice').classList.toggle('celebrate', completed);
  keyboard.update(chars[position] ?? '', wrong);
}

function resetWord() {
  wordVersion++;
  clearTimeout(nextTimer);
  clearTimeout(errorTimer);
  completed = false;
  wrong = '';
  position = 0;
  birdMotion.stopCheer();
  renderWord();
  $('#announcement').textContent = copy().type(word().text);
  audio.prompt(word().text);
}

function nextWord(skip = false) {
  wordIndex = (wordIndex + 1) % selected.words.length;
  resetWord();
  if (skip) birdMotion.fly(false);
}

function eraseLetter() {
  wordVersion++;
  audio.stop();
  clearTimeout(nextTimer);
  clearTimeout(errorTimer);
  if (position) position--;
  completed = false;
  wrong = '';
  birdMotion.stopCheer();
  renderWord();
  const expected = lettersOf(word().text)[position];
  $('#announcement').textContent = copy().try(expected);
}

function typeKey(raw: string) {
  if (completed || mode !== 'practice') return;
  const key = normalize(raw);
  const chars = lettersOf(word().text);
  clearTimeout(errorTimer);
  audio.key(key, key === chars[position]);
  if (key !== chars[position]) {
    wrong = key;
    renderWord();
    $('#announcement').textContent = copy().try(chars[position]);
    errorTimer = setTimeout(() => { wrong = ''; renderWord(); }, 450);
    return;
  }
  wrong = '';
  completed = ++position === chars.length;
  renderWord();
  if (completed) {
    birdMotion.fly(true);
    $('#announcement').textContent = copy().done(word().text);
    // Keep the celebration visible until its spoken word and spelling have finished.
    const version = wordVersion;
    const speech = audio.complete(word().text);
    nextTimer = setTimeout(() => {
      void speech.then(() => {
        if (completed && mode === 'practice' && version === wordVersion) nextWord();
      });
    }, celebrationTime);
  }
}

function start(dict?: Dictionary) {
  mode = dict ? 'practice' : 'free';
  $('#menu').hidden = true;
  $('#session').hidden = false;
  $('#practice').hidden = !dict;
  $('#free').hidden = !!dict;
  audio.begin(language);

  // Request fullscreen from the original click or key activation. A browser
  // that disallows fullscreen still gets the same edge-to-edge session layout.
  if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => {});
  if (dict) {
    selected = dict;
    wordIndex = 0;
    birdMotion.reset();
    resetWord();
    $('#practice').focus({ preventScroll: true });
  } else {
    pad.focus({ preventScroll: true });
  }
}

// Both the picker and the practice sessions share the fullscreen document.
function backToMenu() {
  if (mode === 'menu') return;
  mode = 'menu';
  wordVersion++;
  audio.stop();
  clearTimeout(nextTimer);
  clearTimeout(errorTimer);
  touch.value = '';
  $('#session').hidden = true;
  $('#menu').hidden = false;
  (opener?.isConnected ? opener : $('#menu-title')).focus({ preventScroll: true });
}

$('#dictionary-list').addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (!button) return;
  opener = button;
  if (button.hasAttribute('data-free')) start();
  else {
    const dictionary = dictionaries().find(({ id }) => id === button.dataset.dictionary);
    if (dictionary) start(dictionary);
  }
});
$('#back').addEventListener('click', () => backToMenu());
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) backToMenu();
});
document.addEventListener('keydown', (event) => {
  if (mode !== 'menu' && event.key === 'Escape') {
    event.preventDefault();
    backToMenu();
    return;
  }
  if (mode !== 'practice' || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  if (event.key === 'Backspace') {
    event.preventDefault();
    eraseLetter();
    return;
  }
  if (event.key === 'Enter' && !(event.target as HTMLElement | null)?.closest('button')) {
    event.preventDefault();
    if (!event.repeat) nextWord(true);
    return;
  }
  if (event.target === touch || event.repeat) return;
  if (event.key === ' ' && (event.target as HTMLElement | null)?.closest('button')) return;
  if (lettersOf(event.key).length !== 1) return;
  event.preventDefault();
  typeKey(event.key);
});

// A tap on the word can use the device's own keyboard without an onscreen key grid.
$('#word-area').addEventListener('pointerup', (event) => {
  if (event.pointerType === 'touch' || event.pointerType === 'pen') touch.focus({ preventScroll: true });
});
const readTouch = () => {
  lettersOf(touch.value).forEach(typeKey);
  touch.value = '';
};
touch.addEventListener('input', (event) => { if (!(event as InputEvent).isComposing) readTouch(); });
touch.addEventListener('compositionend', readTouch);
touch.addEventListener('beforeinput', (event) => {
  if (event.isComposing || mode !== 'practice') return;
  if (event.inputType === 'deleteContentBackward' || event.inputType === 'insertLineBreak' || event.inputType === 'insertParagraph') {
    event.preventDefault();
    if (event.inputType === 'deleteContentBackward') eraseLetter();
    else nextWord(true);
  }
});

pad.value = read('notepad', '');
pad.addEventListener('input', (event) => {
  save('notepad', pad.value);
  const input = event as InputEvent;
  if (mode === 'free' && input.inputType === 'insertText' && input.data && !input.isComposing) {
    lettersOf(input.data).forEach((letter) => audio.key(normalize(letter)));
  }
});

// Settings stay out of the game and only manage the custom dictionaries.
function renderManage() {
  $('#manage-list').innerHTML = custom.map((dict) => `<div class="manage-item">
    <span>${safe(dict.name)}</span>
    <button type="button" class="icon-button" data-edit="${safe(dict.id)}" aria-label="${safe(copy().edit(dict.name))}">${icon('pencil-simple')}</button>
    <button type="button" class="icon-button" data-remove="${safe(dict.id)}" aria-label="${safe(copy().delete(dict.name))}">${icon('trash')}</button>
  </div>`).join('');
}

function resetForm(dict?: Dictionary) {
  editing = dict?.id;
  $('#form-title').textContent = dict ? copy().editDictionary : copy().newDictionary;
  $<HTMLInputElement>('#dict-name').value = dict?.name ?? '';
  $<HTMLTextAreaElement>('#dict-words').value = dict?.words.map(({text, emoji}) => emoji ? `${text}, ${emoji}` : text).join('\n') ?? '';
  $('#new-dict').hidden = !dict;
  $('#form-error').textContent = '';
}

$('#settings').addEventListener('click', () => {
  resetForm();
  renderManage();
  settings.showModal();
});
$('#close-settings').addEventListener('click', () => settings.close());
$('#new-dict').addEventListener('click', () => resetForm());
$('#manage-list').addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
  const dict = custom.find(({ id }) => id === (button?.dataset.edit ?? button?.dataset.remove));
  if (!dict) return;
  if (button?.dataset.edit) { resetForm(dict); $('#dict-name').focus(); }
  else if (window.confirm(copy().confirm(dict.name))) {
    custom = custom.filter(({ id }) => id !== dict.id);
    save('dictionaries', custom);
    if (editing === dict.id) resetForm();
    renderManage();
    renderDictionaryList();
  }
});

$('#dictionary-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = $<HTMLInputElement>('#dict-name').value.trim();
  const lines = $<HTMLTextAreaElement>('#dict-words').value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const entries = lines.map((line) => {
    const [text, ...emoji] = line.split(',');
    return { text: normalize(text.trim().replace(/\s+/g, ' ')), emoji: emoji.join(',').trim() || undefined };
  });
  const error = $('#form-error');
  if (!name || !entries.length) { error.textContent = copy().missing; return; }
  const bad = entries.findIndex(({text, emoji}) => !/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} '\u2019-]*$/u.test(text) || lettersOf(text).length > 20 || (emoji && (lettersOf(emoji).length > 3 || !/[\p{Extended_Pictographic}\p{Regional_Indicator}\u20E3]/u.test(emoji))));
  if (bad >= 0) { error.textContent = copy().invalid(bad + 1); return; }
  const id = editing ?? crypto.randomUUID();
  const dict = { id, name, emoji: '📚', words: entries };
  custom = editing ? custom.map((item) => item.id === id ? dict : item) : [...custom, dict];
  save('dictionaries', custom);
  renderDictionaryList();
  settings.close();
});

renderLanguage();
