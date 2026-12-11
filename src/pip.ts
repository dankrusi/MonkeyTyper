type Point = { x: number; y: number };
type Perch = { side: 'left' | 'right'; height: 'low' | 'mid' | 'high' };

// Alternate sides, but change the height and arc so each trip feels different.
const perches: Perch[] = [
  { side: 'left', height: 'low' },
  { side: 'right', height: 'low' },
  { side: 'left', height: 'high' },
  { side: 'right', height: 'mid' },
  { side: 'left', height: 'mid' },
  { side: 'right', height: 'high' },
];
const translate = ({ x, y }: Point) => `translate3d(${x}px, ${y}px, 0)`;
const duration = 1050;

export function mountPip(stage: HTMLElement, bird: HTMLElement) {
  const facing = bird.querySelector<HTMLElement>('.pip-facing')!;
  let perchIndex = 0;
  let movement: Animation | undefined;
  let turn: Animation | undefined;
  let lastSize = '';

  function coordinates(perch: Perch): Point {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const margin = Math.max(10, Math.min(w * .058, 84));
    const ground = h - bird.offsetHeight - Math.min(h * .045, 49);
    const high = h * .15 - bird.offsetHeight * .17;
    const mid = h * .35 - bird.offsetHeight * .38;
    const y = Math.max(12, Math.min(ground, { low: ground, mid, high }[perch.height]));
    return { x: perch.side === 'left' ? margin : w - bird.offsetWidth - margin, y };
  }

  function indicatePerch(perch: Perch) {
    bird.dataset.perch = `${perch.side}-${perch.height}`;
    bird.dataset.height = perch.height;
  }

  function cancelMovement() {
    if (movement) {
      movement.onfinish = null;
      movement.cancel();
      movement = undefined;
    }
    turn?.cancel();
    turn = undefined;
    bird.classList.remove('is-flying');
  }

  function park() {
    cancelMovement();
    const perch = perches[perchIndex];
    indicatePerch(perch);
    bird.style.transform = translate(coordinates(perch));
    facing.style.transform = `scaleX(${perch.side === 'left' ? 1 : -1})`;
    lastSize = `${stage.clientWidth}/${stage.clientHeight}/${bird.offsetWidth}`;
  }

  const resize = new ResizeObserver(() => {
    const size = `${stage.clientWidth}/${stage.clientHeight}/${bird.offsetWidth}`;
    if (stage.clientWidth && stage.clientHeight && size !== lastSize) park();
  });
  resize.observe(stage);
  resize.observe(bird);

  function fly(cheer: boolean) {
    // Start from the rendered position, even if a skip interrupts a flight.
    const matrix = new DOMMatrixReadOnly(getComputedStyle(bird).transform);
    const from = { x: matrix.m41, y: matrix.m42 };
    const fromAngle = new DOMMatrixReadOnly(getComputedStyle(facing).transform).m11;
    cancelMovement();
    bird.classList.remove('is-cheering');
    void bird.offsetWidth; // Restart wing and clap keyframes for repeated actions.

    perchIndex = (perchIndex + 1) % perches.length;
    const perch = perches[perchIndex];
    const to = coordinates(perch);
    const dx = to.x - from.x;
    const launchDirection = dx >= 0 ? 1 : -1;
    const inward = perch.side === 'left' ? 1 : -1;
    const h = stage.clientHeight;
    const rise = Math.min(h * (perch.height === 'low' ? .39 : .28), 255);
    const clearance = bird.offsetHeight * .15 + 10;
    const apex = Math.max(clearance, Math.min(from.y, to.y) - rise);
    const approach = Math.max(clearance, to.y - Math.min(60, h * .09));
    const mid = (fraction: number, y: number) => translate({ x: from.x + dx * fraction, y });
    indicatePerch(perch);
    bird.style.transform = translate(to);
    facing.style.transform = `scaleX(${inward})`;
    bird.classList.add('is-flying');
    if (cheer) bird.classList.add('is-cheering');

    movement = bird.animate([
      { transform: translate(from), offset: 0, easing: 'ease-out' },
      { transform: mid(.014, from.y + 4), offset: .10, easing: 'cubic-bezier(.25,.55,.36,1)' },
      { transform: mid(.51, apex), offset: .52, easing: 'ease-in-out' },
      { transform: mid(.88, approach), offset: .83, easing: 'ease-out' },
      { transform: translate(to), offset: 1 },
    ], { duration, fill: 'both' });
    turn = facing.animate([
      { transform: `scaleX(${fromAngle})`, offset: 0 },
      { transform: `scaleX(${launchDirection})`, offset: .16 },
      { transform: `scaleX(${launchDirection})`, offset: .83 },
      { transform: `scaleX(${inward})`, offset: 1 },
    ], { duration, fill: 'both' });
    movement.onfinish = cancelMovement;
  }

  return {
    fly,
    stopCheer: () => bird.classList.remove('is-cheering'),
    reset() {
      perchIndex = 0;
      bird.classList.remove('is-cheering');
      park();
    },
  };
}
