// Import only the icons the picker and dictionary editor use.
import arrowLeft from '@phosphor-icons/core/assets/regular/arrow-left.svg?raw';
import notePencil from '@phosphor-icons/core/assets/regular/note-pencil.svg?raw';
import gearSix from '@phosphor-icons/core/assets/regular/gear-six.svg?raw';
import pencilSimple from '@phosphor-icons/core/assets/regular/pencil-simple.svg?raw';
import trash from '@phosphor-icons/core/assets/regular/trash.svg?raw';
import x from '@phosphor-icons/core/assets/regular/x.svg?raw';
import speakerHigh from '@phosphor-icons/core/assets/regular/speaker-high.svg?raw';
import speakerSlash from '@phosphor-icons/core/assets/regular/speaker-slash.svg?raw';

const assets = { 'arrow-left': arrowLeft, 'note-pencil': notePencil, 'gear-six': gearSix, 'pencil-simple': pencilSimple, trash, x, 'speaker-high': speakerHigh, 'speaker-slash': speakerSlash };

export const icon = (name: keyof typeof assets) => `<i aria-hidden="true" class="ph">${assets[name]}</i>`;
