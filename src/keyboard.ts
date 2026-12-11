// The optional key grid stays mounted but hidden until it is needed again.
const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

export function mountKeyboard(element: HTMLElement, onKey: (key: string) => void) {
  element.innerHTML = rows.map((row) => `<div class="key-row">${Array.from(row, (key) =>
    `<button type="button" class="key" data-key="${key}">${key}</button>`).join('')}</div>`).join('') +
    '<div class="key-row"><button type="button" class="key space-key" data-key=" ">space</button><button type="button" class="key extra-key" hidden></button></div>';
  const keys = Array.from(element.querySelectorAll<HTMLButtonElement>('.key'));
  const extraKey = element.querySelector<HTMLButtonElement>('.extra-key')!;
  element.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-key]');
    if (button?.dataset.key) onKey(button.dataset.key);
  });

  return {
    update(next: string, wrong: string) {
      const extra = next && next !== ' ' && !rows.join('').includes(next) ? next : '';
      extraKey.textContent = extra;
      extraKey.hidden = !extra;
      extraKey.dataset.key = extra;
      keys.forEach((key) => {
        key.classList.toggle('highlight', !!next && key.dataset.key === next);
        key.classList.toggle('mistake', !!wrong && key.dataset.key === wrong);
      });
    },
  };
}
