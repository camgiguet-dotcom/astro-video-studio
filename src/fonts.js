// Polices libres embarquées (rendu identique sur Mac et sur les serveurs Linux de GitHub Actions).
import { continueRender, delayRender, staticFile } from 'remotion';
const FONTS = [
  ['Studio Condensed', 'barlow-condensed-latin-600-normal.woff2', '600'],
  ['Studio Condensed', 'barlow-condensed-latin-700-normal.woff2', '700'],
  ['Studio Condensed', 'barlow-condensed-latin-800-normal.woff2', '800'],
  ['Studio Mono', 'courier-prime-latin-400-normal.woff2', '400'],
  ['Studio Symbols', 'noto-sans-symbols-symbols-400-normal.woff2', '400'],
  ['Cosmic Display', 'unbounded-latin-700-normal.woff2', '700'],
  ['Cosmic Display', 'unbounded-latin-900-normal.woff2', '900'],
  ['Cosmic Text', 'dm-sans-latin-500-normal.woff2', '500'],
  ['Cosmic Text', 'dm-sans-latin-700-normal.woff2', '700'],
  ['Cosmic Text', 'dm-sans-latin-800-normal.woff2', '800'],
];
if (typeof window !== 'undefined' && typeof FontFace !== 'undefined') {
  const h = delayRender('fonts');
  Promise.all(FONTS.map(([fam, file, weight]) => {
    const f = new FontFace(fam, `url(${staticFile('fonts/' + file)}) format('woff2')`, { weight });
    document.fonts.add(f);
    return f.load();
  })).then(() => continueRender(h)).catch((e) => { console.error(e); continueRender(h); });
}
