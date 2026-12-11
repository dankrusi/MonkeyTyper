// Use only the Phosphor SVGs this app needs, with no icon font download.
import keyboard from '@phosphor-icons/core/assets/regular/keyboard.svg?raw';
import note_pencil from '@phosphor-icons/core/assets/regular/note-pencil.svg?raw';
import gear_six from '@phosphor-icons/core/assets/regular/gear-six.svg?raw';
import corners_out from '@phosphor-icons/core/assets/regular/corners-out.svg?raw';
import corners_in from '@phosphor-icons/core/assets/regular/corners-in.svg?raw';
import arrow_right from '@phosphor-icons/core/assets/regular/arrow-right.svg?raw';
import books from '@phosphor-icons/core/assets/regular/books.svg?raw';
import plus_circle from '@phosphor-icons/core/assets/regular/plus-circle.svg?raw';
import trash from '@phosphor-icons/core/assets/regular/trash.svg?raw';
import hand_tap from '@phosphor-icons/core/assets/regular/hand-tap.svg?raw';
import cloud_check from '@phosphor-icons/core/assets/regular/cloud-check.svg?raw';
import sliders_horizontal from '@phosphor-icons/core/assets/regular/sliders-horizontal.svg?raw';
import x from '@phosphor-icons/core/assets/regular/x.svg?raw';
import check from '@phosphor-icons/core/assets/regular/check.svg?raw';
import caret_right from '@phosphor-icons/core/assets/regular/caret-right.svg?raw';
import confetti from '@phosphor-icons/core/assets/regular/confetti.svg?raw';
import pencil_simple from '@phosphor-icons/core/assets/regular/pencil-simple.svg?raw';
import bird from '@phosphor-icons/core/assets/fill/bird-fill.svg?raw';
import star from '@phosphor-icons/core/assets/fill/star-fill.svg?raw';
import lightbulb from '@phosphor-icons/core/assets/fill/lightbulb-fill.svg?raw';
import check_circle from '@phosphor-icons/core/assets/fill/check-circle-fill.svg?raw';
import heart from '@phosphor-icons/core/assets/fill/heart-fill.svg?raw';

const assets: Record<string, string> = {
  'keyboard': keyboard,
  'note-pencil': note_pencil,
  'gear-six': gear_six,
  'corners-out': corners_out,
  'corners-in': corners_in,
  'arrow-right': arrow_right,
  'books': books,
  'plus-circle': plus_circle,
  'trash': trash,
  'hand-tap': hand_tap,
  'cloud-check': cloud_check,
  'sliders-horizontal': sliders_horizontal,
  'x': x,
  'check': check,
  'caret-right': caret_right,
  'confetti': confetti,
  'pencil-simple': pencil_simple,
  'bird': bird,
  'star': star,
  'lightbulb': lightbulb,
  'check-circle': check_circle,
  'heart': heart,
};

export const icon = (name: string) => `<i aria-hidden="true" class="ph">${assets[name] ?? ""}</i>`;
