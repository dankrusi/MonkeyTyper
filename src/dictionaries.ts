export type Word = { text: string; emoji?: string };
export type Dictionary = { id: string; name: string; emoji: string; words: Word[] };

const words = (entries: string): Word[] =>
  entries.split('|').map((entry) => {
    const [text, emoji] = entry.split(':');
    return { text, emoji };
  });

// Keep the first few words short so beginners can start with quick wins.
export const builtins: Dictionary[] = [
  { id: 'animals', name: 'Animals', emoji: '🐾', words: words('FOX:🦊|CAT:🐱|DOG:🐶|OWL:🦉|PIG:🐷|BEE:🐝|COW:🐮|ANT:🐜|DUCK:🦆|FROG:🐸|BEAR:🐻|LION:🦁|FISH:🐟|CRAB:🦀|MOUSE:🐭|TIGER:🐯|SHEEP:🐑|ZEBRA:🦓|PANDA:🐼|MONKEY:🐵|TURTLE:🐢|RABBIT:🐰|KOALA:🐨|ELEPHANT:🐘') },
  { id: 'food', name: 'Tasty Food', emoji: '🍎', words: words('PIE:🥧|EGG:🥚|PEAR:🍐|RICE:🍚|CAKE:🍰|CORN:🌽|TACO:🌮|APPLE:🍎|PIZZA:🍕|BREAD:🍞|PEACH:🍑|PASTA:🍝|COOKIE:🍪|CARROT:🥕|BANANA:🍌|CHEESE:🧀|CHERRY:🍒|POPCORN:🍿') },
  { id: 'nature', name: 'Nature', emoji: '🌱', words: words('SUN:☀️|SKY:🌤️|RAIN:🌧️|TREE:🌳|LEAF:🍃|MOON:🌙|STAR:⭐|SNOW:❄️|CLOUD:☁️|OCEAN:🌊|DESERT:🏜️|FLOWER:🌼|RAINBOW:🌈|ISLAND:🏝️|MOUNTAIN:⛰️|VOLCANO:🌋') },
  { id: 'things', name: 'Everyday Things', emoji: '🎈', words: words('KEY:🔑|BAG:🎒|CUP:☕|HAT:🧢|PEN:🖊️|BED:🛏️|BOOK:📚|BELL:🔔|SOCK:🧦|KITE:🪁|SHOE:👟|CLOCK:⏰|PHONE:📱|CHAIR:🪑|PENCIL:✏️|BALLOON:🎈|UMBRELLA:☂️|KEYBOARD:⌨️') },
  { id: 'alphabet', name: 'Alphabet A–Z', emoji: '🔤', words: Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ', (text, i) => ({
    text, emoji: Array.from('🍎🐻🐱🐶🐘🦊🍇🏠🍦🪼🪁🦁🌙🪺🐙🐧👑🐰☀🌳☂🎻🐋🩻🪀🦓')[i],
  })) },
];
