export type Word = { text: string; emoji?: string };
export type Dictionary = { id: string; name: string; emoji: string; words: Word[] };

const words = (entries: string): Word[] =>
  entries.split('|').map((entry) => {
    const [text, emoji] = entry.split(':');
    return { text, emoji };
  });

// Keep the first few words short so beginners can start with quick wins.
const english: Dictionary[] = [
  { id: 'animals', name: 'Animals', emoji: '🐾', words: words('FOX:🦊|CAT:🐱|DOG:🐶|OWL:🦉|PIG:🐷|BEE:🐝|COW:🐮|ANT:🐜|DUCK:🦆|FROG:🐸|BEAR:🐻|LION:🦁|FISH:🐟|CRAB:🦀|MOUSE:🐭|TIGER:🐯|SHEEP:🐑|ZEBRA:🦓|PANDA:🐼|MONKEY:🐵|TURTLE:🐢|RABBIT:🐰|KOALA:🐨|ELEPHANT:🐘') },
  { id: 'food', name: 'Tasty Food', emoji: '🍎', words: words('PIE:🥧|EGG:🥚|PEAR:🍐|RICE:🍚|CAKE:🍰|CORN:🌽|TACO:🌮|APPLE:🍎|PIZZA:🍕|BREAD:🍞|PEACH:🍑|PASTA:🍝|COOKIE:🍪|CARROT:🥕|BANANA:🍌|CHEESE:🧀|CHERRY:🍒|POPCORN:🍿') },
  { id: 'nature', name: 'Nature', emoji: '🌱', words: words('SUN:☀️|SKY:🌤️|RAIN:🌧️|TREE:🌳|LEAF:🍃|MOON:🌙|STAR:⭐|SNOW:❄️|CLOUD:☁️|OCEAN:🌊|DESERT:🏜️|FLOWER:🌼|RAINBOW:🌈|ISLAND:🏝️|MOUNTAIN:⛰️|VOLCANO:🌋') },
  { id: 'things', name: 'Everyday Things', emoji: '🎈', words: words('KEY:🔑|BAG:🎒|CUP:☕|HAT:🧢|PEN:🖊️|BED:🛏️|BOOK:📚|BELL:🔔|SOCK:🧦|KITE:🪁|SHOE:👟|CLOCK:⏰|PHONE:📱|CHAIR:🪑|PENCIL:✏️|BALLOON:🎈|UMBRELLA:☂️|KEYBOARD:⌨️') },
  { id: 'alphabet', name: 'Alphabet A–Z', emoji: '🔤', words: Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ', (text, i) => ({
    text, emoji: Array.from('🍎🐻🐱🐶🐘🦊🍇🏠🍦🪼🪁🦁🌙🪺🐙🐧👑🐰☀🌳☂🎻🐋🩻🪀🦓')[i],
  })) },
];
import type { Language } from './locales';


const german: Dictionary[] = [
  { id: 'animals', name: 'Tiere', emoji: '🐾', words: words('FUCHS:🦊|KATZE:🐱|HUND:🐶|KUH:🐮|MAUS:🐭|BÄR:🐻|ENTE:🦆|EULE:🦉|BIENE:🐝|AFFE:🐵|ZEBRA:🦓|PANDA:🐼|FISCH:🐟|FROSCH:🐸|LÖWE:🦁|TIGER:🐯|SCHAF:🐑|KRABBE:🦀|AMEISE:🐜|SCHWEIN:🐷|KANINCHEN:🐰|ELEFANT:🐘|SCHILDKRÖTE:🐢') },
  { id: 'food', name: 'Essen', emoji: '🍎', words: words('EI:🥚|REIS:🍚|BROT:🍞|MAIS:🌽|APFEL:🍎|BIRNE:🍐|PIZZA:🍕|KEKS:🍪|KÄSE:🧀|NUDELN:🍝|KUCHEN:🍰|BANANE:🍌|KIRSCHE:🍒|KAROTTE:🥕|PFIRSICH:🍑|POPCORN:🍿') },
  { id: 'nature', name: 'Natur', emoji: '🌱', words: words('BAUM:🌳|MOND:🌙|STERN:⭐|SONNE:☀️|BLATT:🍃|WOLKE:☁️|BERG:⛰️|MEER:🌊|INSEL:🏝️|BLUME:🌼|WÜSTE:🏜️|REGEN:🌧️|SCHNEE:❄️|HIMMEL:🌤️|VULKAN:🌋|REGENBOGEN:🌈') },
  { id: 'things', name: 'Alltag', emoji: '🎈', words: words('HUT:🧢|UHR:⏰|STIFT:🖊️|BETT:🛏️|BUCH:📚|TASSE:☕|SOCKE:🧦|SCHUH:👟|HANDY:📱|STUHL:🪑|TASCHE:🎒|GLOCKE:🔔|BALLON:🎈|DRACHEN:🪁|SCHLÜSSEL:🔑|TASTATUR:⌨️|BLEISTIFT:✏️|REGENSCHIRM:☂️') },
  { id: 'alphabet', name: 'Alphabet', emoji: '🔤', words: words('A:🍎|B:🐻|C:🦎|D:🐬|E:🐘|F:🦊|G:🦒|H:🏠|I:🦔|J:🪀|K:🐱|L:🦁|M:🐭|N:🦏|O:🍊|P:🐧|Q:🪼|R:🌈|S:☀️|T:🐯|U:⌚|V:🐦|W:🐋|X:🎵|Y:⛵|Z:🦓|Ä:🍏|Ö:🛢️|Ü:🎁') },
];

export const builtins: Record<Language, Dictionary[]> = { en: english, de: german };
