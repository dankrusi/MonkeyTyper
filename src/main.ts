import '@fontsource-variable/outfit';
import '@fontsource-variable/fredoka';
import './style.css';
import bird from '/bird.svg?url';
import { builtins, type Dictionary } from './dictionaries';

import { icon } from './icons';
const safe = (value: string) => value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const read = <T,>(name: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem('typebird:' + name) ?? 'null') ?? fallback; }
  catch { return fallback; }
};
const save = (name: string, value: unknown) => {
  try { localStorage.setItem('typebird:' + name, JSON.stringify(value)); } catch { /* The game still works without storage. */ }
};
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const lettersOf = (text: string) => Array.from(segmenter.segment(text), ({ segment }) => segment);
const app = $('#app');

let custom = read<Dictionary[]>('dictionaries', []);
let selected = read('selected', 'animals');
let showKeys = read('keyboard', true);
let showEmoji = read('emoji', true);
let mode: 'practice' | 'free' = 'practice';
let wordIndex = 0;
let position = 0;
let score = 0;
let wrong = '';
let completed = false;
let nextTimer: ReturnType<typeof setTimeout> | undefined;
let errorTimer: ReturnType<typeof setTimeout> | undefined;
let editing: string | undefined;
let focused = false;

const dictionaries = () => [...builtins, ...custom];
const current = () => dictionaries().find((dict) => dict.id === selected) ?? builtins[0];
const word = () => current().words[wordIndex % current().words.length];
const normalize = (text: string) => text.normalize('NFC').toUpperCase();
const rowNames = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

app.innerHTML = `
  <header class="top"><div class="top-inner">
    <a class="brand" href="./" aria-label="Typebird home"><span class="brand-mark">${icon('bird')}</span><span>typebird<span class="brand-dot">.</span></span></a>
    <nav class="mode-nav" aria-label="Typing modes">
      <button type="button" data-mode="practice" aria-pressed="true">${icon('keyboard')}<span>Practice</span></button>
      <button type="button" data-mode="free" aria-pressed="false">${icon('note-pencil')}<span>Free type</span></button>
    </nav>
    <div class="top-actions">
      <button class="icon-button" id="settings" type="button" aria-label="Settings" title="Settings">${icon('gear-six')}</button>
      <button class="icon-button fullscreen" id="fullscreen" type="button" aria-label="Enter fullscreen" title="Enter fullscreen">${icon('corners-out')}</button>
    </div>
  </div></header>
  <main class="layout">
    <section class="intro" aria-labelledby="title">
      <div><div class="eyebrow"><span></span><span id="eyebrow-text">THE LITTLE TYPING CLUB</span></div>
      <h1 id="title">Ready, set, <em>type!</em></h1>
      <p id="subtitle">Find the letters on your keyboard and help Pip learn new words.</p></div>
      <div class="score"><span class="score-icon">${icon('star')}</span><div><strong id="score-count">0 words</strong><span>typed today</span></div></div>
    </section>
    <section id="practice" class="workspace" aria-label="Typing practice">
      <div class="game-column">
        <section id="stage" class="stage" aria-label="Current word">
          <div class="stage-top"><span id="stage-label" class="stage-tag"></span><span id="stage-count" class="stage-count"></span></div>
          <span class="spark spark-one" aria-hidden="true">✦</span><span class="spark spark-two" aria-hidden="true">✧</span><span class="spark spark-three" aria-hidden="true">✦</span>
          <div class="word-area">
            <span class="word-emoji" id="word-emoji" aria-hidden="true"></span>
            <div id="word" class="word"></div>
            <p id="prompt" class="prompt"></p>
          </div>
          <div class="pip" aria-hidden="true"><span class="pip-bubble" id="pip-bubble">You got this!</span><div class="pip-ground"></div><img alt="" src="${bird}"><span class="clap">👏</span></div>
          <button type="button" id="skip" class="skip" aria-label="Skip word" title="Skip word">${icon('arrow-right')}</button>
          <span class="sr-only" id="announcement" role="status"></span>
        </section>
        <section class="keyboard-card" id="keyboard-card" aria-labelledby="keyboard-label">
          <div class="keyboard-head"><h2 id="keyboard-label">${icon('keyboard')} Keyboard</h2><span><b></b> Next key</span></div>
          <div class="keyboard" id="keyboard"></div>
        </section>
      </div>
      <aside class="sidebar">
        <section class="dictionary-card" aria-labelledby="dictionary-label">
          <div class="card-kicker">${icon('books')} WORD COLLECTIONS</div>
          <h2 id="dictionary-label">Pick a dictionary</h2>
          <p>What should we type today?</p>
          <div class="dictionary-list" id="dictionary-list"></div>
          <button class="add-dictionary" type="button" id="add-dictionary">${icon('plus-circle')} Add your own</button>
        </section>
        <section class="tip"><span class="tip-icon">${icon('lightbulb')}</span><div><h2>Pip’s tip</h2><p>Look for the highlighted key below. Take your time, there’s no timer!</p></div></section>
      </aside>
    </section>
    <section class="notepad" id="free" hidden aria-labelledby="pad-title">
      <div class="pad-head"><div><h2 id="pad-title">${icon('note-pencil')} My notepad</h2><p>Try letters, make a list, or write a little story.</p></div><button type="button" class="secondary" id="clear-pad">${icon('trash')} Clear</button></div>
      <textarea id="pad" spellcheck="false" aria-label="My notepad" placeholder="Once upon a time…"></textarea>
      <div class="pad-footer"><span id="pad-count">0 characters</span><span>${icon('cloud-check')} Saved on this device</span></div>
    </section>
    <footer><span>${icon('heart')} Made for little fingers and big ideas.</span><button type="button" id="touch-button">${icon('hand-tap')} Open device keyboard</button></footer>
    <input id="touch-input" class="sr-only" type="text" tabindex="-1" aria-label="Type the practice word" autocomplete="off" autocapitalize="off" spellcheck="false">
  </main>
  <dialog id="settings-dialog" aria-labelledby="settings-title">
    <div class="dialog-head"><div><div class="card-kicker">${icon('sliders-horizontal')} GROWN-UP CORNER</div><h2 id="settings-title">Settings</h2></div><button type="button" class="icon-button" id="close-settings" aria-label="Close settings">${icon('x')}</button></div>
    <div class="options"><label>Show the practice keyboard <input type="checkbox" id="show-keys"></label><label>Show word emojis <input type="checkbox" id="show-emoji"></label></div>
    <h3>Custom dictionaries</h3>
    <div id="manage-list"></div>
    <form id="dictionary-form">
      <h3 id="form-title">New dictionary</h3>
      <label for="dict-name">Dictionary name</label><input required maxlength="36" id="dict-name" placeholder="e.g. Our Family">
      <label for="dict-words">Words <small>One per line. Add an optional emoji after a comma.</small></label>
      <textarea required id="dict-words" rows="5" maxlength="6000" placeholder="DOG, 🐶&#10;PARK, 🌳&#10;HOME, 🏠"></textarea>
      <p class="error" id="form-error" role="alert"></p>
      <div class="form-actions"><button class="secondary" id="new-dict" type="button" hidden>Cancel edit</button><button class="primary" type="submit">${icon('check')} Save dictionary</button></div>
    </form>
  </dialog>
`;

const settings = $<HTMLDialogElement>('#settings-dialog');
const touch = $<HTMLInputElement>('#touch-input');
const pad = $<HTMLTextAreaElement>('#pad');
const day = () => new Date().toDateString();
let daily = read('daily', { date: day(), count: 0 });
if (daily.date === day()) score = daily.count;

function updateScore() { $('#score-count').textContent = `${score} ${score === 1 ? 'word' : 'words'}`; }

function renderDictionaryList() {
  const list = $('#dictionary-list');
  const active = document.activeElement?.getAttribute('data-dictionary');
  list.innerHTML = dictionaries().map((dict, i) => `
    <button type="button" class="dictionary-item shade-${i % 5}" data-dictionary="${safe(dict.id)}" aria-pressed="${dict.id === current().id}">
      <span class="dictionary-icon" aria-hidden="true">${safe(dict.emoji)}</span>
      <span class="dictionary-name"><strong>${safe(dict.name)}</strong><small>${dict.words.length} ${dict.words.length === 1 ? 'word' : (dict.id === 'alphabet' ? 'letters' : 'words')}</small></span>
      <span class="dictionary-status">${icon(dict.id === current().id ? 'check-circle' : 'caret-right')}</span>
    </button>`).join('');
  if (active) Array.from(list.querySelectorAll<HTMLButtonElement>('button')).find((button) => button.dataset.dictionary === active)?.focus();
}

function renderWord() {
  const dict = current();
  const entry = word();
  const chars = lettersOf(entry.text);
  $('#stage-label').innerHTML = `<span aria-hidden="true">${safe(dict.emoji)}</span> ${safe(dict.name)}`;
  $('#stage-count').textContent = `Word ${wordIndex + 1} of ${dict.words.length}`;
  const wordElement = $('#word');
  wordElement.dataset.length = String(chars.length);
  wordElement.classList.toggle('long-word', chars.length > 8);
  wordElement.classList.toggle('extra-long-word', chars.length > 13);
  wordElement.setAttribute('aria-label', entry.text);
  wordElement.innerHTML = chars.map((char, index) => `<span aria-hidden="true" class="letter ${index < position ? 'solid' : ''} ${index === position ? 'current' : ''} ${char === ' ' ? 'space-letter' : ''} ${index === position && wrong ? 'wrong' : ''}">${safe(char === ' ' ? '␣' : char)}</span>`).join('');
  $('#word-emoji').textContent = showEmoji && entry.emoji ? entry.emoji : '';
  $('#word-emoji').hidden = !showEmoji || !entry.emoji;
  $('#stage').classList.toggle('celebrate', completed);
  $('#pip-bubble').textContent = completed ? 'High wing!' : 'You got this!';
  $('#prompt').innerHTML = completed ? `${icon('confetti')} <strong>Way to go!</strong>` : `Press <kbd>${safe(chars[position] === ' ' ? 'Space' : chars[position] ?? '')}</kbd> on your keyboard`;
  $<HTMLButtonElement>('#skip').setAttribute('aria-label', completed ? 'Next word' : 'Skip word');
  const next = chars[position];
  const extra = next && next !== ' ' && !rowNames.join('').includes(next) ? next : '';
  if ($('#extra-key').textContent !== extra) $('#extra-key').textContent = extra;
  $<HTMLButtonElement>('#extra-key').hidden = !extra;
  $<HTMLButtonElement>('#extra-key').dataset.key = extra;
  for (const key of document.querySelectorAll<HTMLButtonElement>('[data-key]')) {
    key.classList.toggle('highlight', key.dataset.key === next);
    key.classList.toggle('mistake', !!wrong && key.dataset.key === wrong);
  }
  $('#keyboard-card').hidden = !showKeys;
}

function announceWord() { $('#announcement').textContent = `Type ${word().text}. First key: ${lettersOf(word().text)[0]}.`; }

function resetWord() {
  clearTimeout(nextTimer);
  clearTimeout(errorTimer);
  completed = false;
  wrong = '';
  position = 0;
  renderWord();
  announceWord();
}

function select(id: string) {
  selected = id;
  save('selected', selected);
  wordIndex = 0;
  renderDictionaryList();
  resetWord();
}

function advance() {
  wordIndex = (wordIndex + 1) % current().words.length;
  resetWord();
}

function finishWord() {
  completed = true;
  if (daily.date !== day()) score = 0;
  daily = { date: day(), count: ++score };
  save('daily', daily);
  updateScore();
  renderWord();
  $('#announcement').textContent = `Well done! You typed ${word().text}.`;
  if (!settings.open && mode === 'practice') nextTimer = setTimeout(advance, 2100);
}

// Physical, onscreen, and mobile keyboard input share the same matching logic.
function typeKey(raw: string) {
  if (completed || mode !== 'practice' || settings.open) return;
  const key = normalize(raw);
  const chars = lettersOf(word().text);
  clearTimeout(errorTimer);
  if (key === chars[position]) {
    wrong = '';
    if (++position === chars.length) finishWord();
    else renderWord();
  } else {
    wrong = key;
    renderWord();
    errorTimer = setTimeout(() => { wrong = ''; renderWord(); }, 240);
  }
}

function switchMode(next: 'practice' | 'free') {
  mode = next;
  $('#practice').hidden = mode !== 'practice';
  $('#free').hidden = mode !== 'free';
  $('.score').hidden = mode !== 'practice';
  $('#touch-button').hidden = mode !== 'practice';
  $('#eyebrow-text').textContent = 'THE LITTLE TYPING CLUB';
  $('#title').innerHTML = mode === 'free' ? 'Just <em>imagine.</em>' : 'Ready, set, <em>type!</em>';
  $('#subtitle').textContent = mode === 'free' ? 'A little space for whatever you want to write.' : 'Find the letters on your keyboard and help Pip learn new words.';
  document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  clearTimeout(nextTimer);
  if (mode === 'free') pad.focus();
  else if (completed) advance();
}

$('#keyboard').innerHTML = rowNames.map((row) => `<div class="key-row">${Array.from(row, (key) => `<button type="button" class="key ${'FJ'.includes(key) ? 'home-key' : ''}" data-key="${key}">${key}</button>`).join('')}</div>`).join('') +
  `<div class="key-row space-row"><button type="button" class="key space-key" data-key=" ">space</button><button type="button" class="key" id="extra-key" hidden></button></div>`;

$('#keyboard').addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-key]');
  if (button) typeKey(button.dataset.key!);
});
$('#dictionary-list').addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-dictionary]');
  if (button) select(button.dataset.dictionary!);
});
$('.mode-nav').addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-mode]');
  if (button) switchMode(button.dataset.mode === 'free' ? 'free' : 'practice');
});
$('#skip').addEventListener('click', advance);
$('#touch-button').addEventListener('click', () => touch.focus());
touch.addEventListener('input', (event) => {
  if ((event as InputEvent).isComposing) return;
  lettersOf(touch.value).forEach(typeKey);
  touch.value = '';
});
touch.addEventListener('compositionend', () => {
  lettersOf(touch.value).forEach(typeKey);
  touch.value = '';
});

document.addEventListener('keydown', (event) => {
  if (!settings.open && event.key === 'Escape' && focused && !document.fullscreenElement) { setFocus(false); return; }
  if (mode !== 'practice' || settings.open || event.target === touch || event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.repeat) return;
  if (event.key === ' ' && (event.target as HTMLElement | null)?.closest('button, a')) {
    if (lettersOf(word().text)[position] !== ' ') return;
  }
  if (lettersOf(event.key).length !== 1) return;
  event.preventDefault();
  typeKey(event.key);
});

function setFocus(value: boolean) {
  focused = value;
  app.classList.toggle('focus-mode', value);
  const button = $('#fullscreen');
  button.innerHTML = icon(value ? 'corners-in' : 'corners-out');
  button.title = value ? 'Exit fullscreen' : 'Enter fullscreen';
  button.setAttribute('aria-label', button.title);
}

$('#fullscreen').addEventListener('click', async () => {
  if (focused) {
    if (document.fullscreenElement) await document.exitFullscreen();
    setFocus(false);
  } else {
    setFocus(true);
    try { await document.documentElement.requestFullscreen(); }
    catch { /* CSS focus mode is available even when browser fullscreen is blocked. */ }
  }
});
document.addEventListener('fullscreenchange', () => setFocus(!!document.fullscreenElement));

function renderManage() {
  $('#manage-list').innerHTML = custom.length ? custom.map((dict) => `<div class="manage-item">
    <span>${safe(dict.name)} <small>· ${dict.words.length}</small></span>
    <button type="button" class="icon-button" data-edit="${safe(dict.id)}" aria-label="Edit ${safe(dict.name)}">${icon('pencil-simple')}</button>
    <button type="button" class="icon-button" data-remove="${safe(dict.id)}" aria-label="Delete ${safe(dict.name)}">${icon('trash')}</button>
  </div>`).join('') : '<p class="manage-empty">No custom dictionaries yet.</p>';
}

function resetForm(dict?: Dictionary) {
  editing = dict?.id;
  $('#form-title').textContent = dict ? 'Edit dictionary' : 'New dictionary';
  $<HTMLInputElement>('#dict-name').value = dict?.name ?? '';
  $<HTMLTextAreaElement>('#dict-words').value = dict?.words.map(({text, emoji}) => emoji ? `${text}, ${emoji}` : text).join('\n') ?? '';
  $('#new-dict').hidden = !dict;
  $('#form-error').textContent = '';
}

function openSettings(add = false) {
  clearTimeout(nextTimer);
  resetForm();
  renderManage();
  $<HTMLInputElement>('#show-keys').checked = showKeys;
  $<HTMLInputElement>('#show-emoji').checked = showEmoji;
  settings.showModal();
  if (add) $('#dict-name').focus();
}
$('#settings').addEventListener('click', () => openSettings());
$('#add-dictionary').addEventListener('click', () => openSettings(true));
$('#close-settings').addEventListener('click', () => settings.close());
settings.addEventListener('close', () => { if (completed && mode === 'practice') nextTimer = setTimeout(advance, 800); });
$('#show-keys').addEventListener('change', (event) => {
  showKeys = (event.target as HTMLInputElement).checked;
  save('keyboard', showKeys);
  renderWord();
});
$('#show-emoji').addEventListener('change', (event) => {
  showEmoji = (event.target as HTMLInputElement).checked;
  save('emoji', showEmoji);
  renderWord();
});
$('#new-dict').addEventListener('click', () => resetForm());
$('#manage-list').addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
  const dict = custom.find(({ id }) => id === (button?.dataset.edit ?? button?.dataset.remove));
  if (!dict) return;
  if (button?.dataset.edit) { resetForm(dict); $('#dict-name').focus(); }
  else if (window.confirm(`Delete “${dict.name}”?`)) {
    custom = custom.filter(({ id }) => id !== dict.id);
    save('dictionaries', custom);
    if (selected === dict.id) select('animals');
    else renderDictionaryList();
    if (editing === dict.id) resetForm();
    renderManage();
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
  if (!name || !entries.length) { error.textContent = 'Add a name and at least one word.'; return; }
  const bad = entries.findIndex(({text, emoji}) => !/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} '\u2019-]*$/u.test(text) || lettersOf(text).length > 20 || (emoji && (lettersOf(emoji).length > 3 || !/[\p{Extended_Pictographic}\p{Regional_Indicator}\u20E3]/u.test(emoji))));
  if (bad >= 0) { error.textContent = `Check entry ${bad + 1}. Use up to 20 letters, numbers, spaces, hyphens, or apostrophes and an optional emoji after the comma.`; return; }
  const id = editing ?? crypto.randomUUID();
  const dict = { id, name, emoji: '📚', words: entries };
  custom = editing ? custom.map((item) => item.id === id ? dict : item) : [...custom, dict];
  save('dictionaries', custom);
  if (mode !== 'practice') switchMode('practice');
  select(id);
  resetForm();
  settings.close();
});

function updatePad() {
  const count = lettersOf(pad.value).length;
  $('#pad-count').textContent = `${count} ${count === 1 ? 'character' : 'characters'}`;
  $<HTMLButtonElement>('#clear-pad').disabled = !count;
}
pad.value = read('notepad', '');
pad.addEventListener('input', () => { save('notepad', pad.value); updatePad(); });
$('#clear-pad').addEventListener('click', () => {
  if (pad.value && window.confirm('Clear everything in your notepad?')) {
    pad.value = '';
    save('notepad', '');
    updatePad();
    pad.focus();
  }
});

updatePad();
updateScore();
renderDictionaryList();
renderWord();



