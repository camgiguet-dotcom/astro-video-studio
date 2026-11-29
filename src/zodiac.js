// Données des 12 signes (texte anglais) + couleurs de la DA.
export const SIGNS = {
  aries: { name: 'ARIES', glyph: '♈', color: '#ff5a3c', ink: '#fff', dates: 'MAR 21 – APR 19', element: 'FIRE', planet: 'MARS', mode: 'CARDINAL', n: 1 },
  taurus: { name: 'TAURUS', glyph: '♉', color: '#6a9a3a', ink: '#fff', dates: 'APR 20 – MAY 20', element: 'EARTH', planet: 'VENUS', mode: 'FIXED', n: 2 },
  gemini: { name: 'GEMINI', glyph: '♊', color: '#b69cff', ink: '#16161d', dates: 'MAY 21 – JUN 20', element: 'AIR', planet: 'MERCURY', mode: 'MUTABLE', n: 3 },
  cancer: { name: 'CANCER', glyph: '♋', color: '#8fd3f4', ink: '#16161d', dates: 'JUN 21 – JUL 22', element: 'WATER', planet: 'MOON', mode: 'CARDINAL', n: 4 },
  leo: { name: 'LEO', glyph: '♌', color: '#ffb321', ink: '#16161d', dates: 'JUL 23 – AUG 22', element: 'FIRE', planet: 'SUN', mode: 'FIXED', n: 5 },
  virgo: { name: 'VIRGO', glyph: '♍', color: '#d8c3a5', ink: '#16161d', dates: 'AUG 23 – SEP 22', element: 'EARTH', planet: 'MERCURY', mode: 'MUTABLE', n: 6 },
  libra: { name: 'LIBRA', glyph: '♎', color: '#ff9ec4', ink: '#16161d', dates: 'SEP 23 – OCT 22', element: 'AIR', planet: 'VENUS', mode: 'CARDINAL', n: 7 },
  scorpio: { name: 'SCORPIO', glyph: '♏', color: '#c3233a', ink: '#fff', dates: 'OCT 23 – NOV 21', element: 'WATER', planet: 'PLUTO', mode: 'FIXED', n: 8 },
  sagittarius: { name: 'SAGITTARIUS', glyph: '♐', color: '#7b4fd6', ink: '#fff', dates: 'NOV 22 – DEC 21', element: 'FIRE', planet: 'JUPITER', mode: 'MUTABLE', n: 9 },
  capricorn: { name: 'CAPRICORN', glyph: '♑', color: '#1f5c4a', ink: '#fff', dates: 'DEC 22 – JAN 19', element: 'EARTH', planet: 'SATURN', mode: 'CARDINAL', n: 10 },
  aquarius: { name: 'AQUARIUS', glyph: '♒', color: '#21b5c9', ink: '#16161d', dates: 'JAN 20 – FEB 18', element: 'AIR', planet: 'URANUS', mode: 'FIXED', n: 11 },
  pisces: { name: 'PISCES', glyph: '♓', color: '#2f5bea', ink: '#fff', dates: 'FEB 19 – MAR 20', element: 'WATER', planet: 'NEPTUNE', mode: 'MUTABLE', n: 12 },
};
export const ORDER = Object.keys(SIGNS);
export const G = (g) => g + '︎'; // force le glyphe en version texte (pas emoji)

export const INK = '#16161d';
export const PAPER = '#f4ede1';
export const YELLOW = '#ffd83d';
export const RED = '#e2412e';
export const FONT = '"Studio Condensed", "Arial Narrow", sans-serif';
export const MONO = '"Studio Mono", "Courier New", monospace';
export const SYMBOL = '"Studio Symbols", "Apple Symbols", sans-serif';
