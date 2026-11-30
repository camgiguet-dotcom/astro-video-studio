// Identité visuelle des comptes : photo de profil (1080x1080) et bannière YouTube (2560x1440).
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { SIGNS, ORDER, G, INK, PAPER, YELLOW, RED, FONT, MONO, SYMBOL } from './zodiac.js';
import { CosmicBg, CrystalBall, Constellation, DISPLAY, TEXT, PINK, CYAN, VIOLET } from './cosmic.jsx';

const Dots = () => (
  <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(0,0,0,0.06) 2px, transparent 2.4px)', backgroundSize: '30px 30px' }} />
);

// ---------- photo de profil ----------
export const ProfilePic = () => {
  const R = 400;
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Dots />
      {ORDER.map((k, i) => {
        const s = SIGNS[k];
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        return (
          <div key={k} style={{ position: 'absolute', left: 540 + Math.cos(a) * R - 62, top: 540 + Math.sin(a) * R - 62, width: 124, height: 124, borderRadius: 30, background: s.color, border: `7px solid ${INK}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SYMBOL, fontSize: 76, color: s.ink, transform: `rotate(${(a + Math.PI / 2) * 180 / Math.PI}deg)` }}>{G(s.glyph)}</div>
        );
      })}
      <div style={{ position: 'absolute', left: 540 - 270, top: 540 - 270, width: 540, height: 540, borderRadius: 270, background: YELLOW, border: `12px solid ${INK}`, boxShadow: `14px 14px 0 ${INK}`, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 64, color: INK, letterSpacing: 4, marginBottom: -30 }}>THE</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 150, color: INK, lineHeight: 1 }}>ZODIAC</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 104, color: '#fff', background: INK, padding: '0 26px', borderRadius: 14, transform: 'rotate(-4deg)', lineHeight: 1.05, marginTop: 4 }}>REPORT</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- bannière YouTube (zone sûre : 1546x423 au centre) ----------
const Row = ({ n, sign, lit }) => {
  const s = SIGNS[sign];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
      <div style={{ width: 104, height: 104, borderRadius: lit ? 52 : 16, background: lit ? '#f2b71f' : '#fff', border: `6px solid ${INK}`, boxShadow: lit ? `0 0 0 7px #ffe48a, 7px 7px 0 7px ${INK}` : `7px 7px 0 ${INK}`, fontFamily: FONT, fontWeight: 800, fontSize: 62, color: INK, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box' }}>{n}</div>
      <div style={{ width: 430, height: 104, background: s.color, color: s.ink, border: `6px solid ${INK}`, borderRadius: 16, boxShadow: `7px 7px 0 ${INK}`, display: 'flex', alignItems: 'center', gap: 18, padding: '0 24px', boxSizing: 'border-box', fontFamily: FONT, fontWeight: 800, fontSize: 58 }}>
        <span style={{ fontFamily: SYMBOL, fontSize: 54 }}>{G(s.glyph)}</span>{s.name}
      </div>
    </div>
  );
};

export const YoutubeBanner = () => (
  <AbsoluteFill style={{ background: PAPER, overflow: 'hidden' }}>
    <Dots />
    <div style={{ position: 'absolute', inset: -100, display: 'flex', flexWrap: 'wrap', opacity: 0.07 }}>
      {Array.from({ length: 220 }, (_, i) => (
        <div key={i} style={{ width: 200, height: 200, fontFamily: SYMBOL, fontSize: 90, textAlign: 'center', lineHeight: '200px', color: INK }}>{G(SIGNS[ORDER[i % 12]].glyph)}</div>
      ))}
    </div>
    {/* zone sûre centrée : x 507→2053, y 508→931 */}
    <div style={{ position: 'absolute', left: 507, top: 508, width: 1546, height: 423, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, transform: 'scale(0.8)', transformOrigin: 'left center' }}>
        <Row n={1} sign="scorpio" lit />
        <Row n={2} sign="leo" lit />
        <Row n={3} sign="pisces" />
      </div>
      <div style={{ textAlign: 'center', flex: 1 }}>
        <div style={{ fontFamily: MONO, fontSize: 32, color: RED, letterSpacing: 6, whiteSpace: 'nowrap' }}>OFFICIAL RANKINGS</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 150, color: INK, lineHeight: 1, marginTop: 10 }}>
          THE <span style={{ background: YELLOW, border: `8px solid ${INK}`, borderRadius: 18, padding: '0 24px', boxShadow: `10px 10px 0 ${INK}`, display: 'inline-block', transform: 'rotate(-2deg)' }}>ZODIAC</span> REPORT
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 46, color: INK, marginTop: 26, whiteSpace: 'nowrap' }}>Is your sign on the list? 👀</div>
      </div>
      <div style={{ width: 280, height: 360, background: '#17151c', border: `7px solid ${INK}`, borderRadius: 26, boxShadow: `10px 10px 0 ${INK}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: 'rotate(4deg) scale(0.95)' }}>
        <div style={{ background: RED, color: '#fff', fontFamily: FONT, fontWeight: 800, fontSize: 40, padding: '4px 20px', borderRadius: 8, letterSpacing: 4 }}>CLASSIFIED</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 220, color: '#fff', lineHeight: 1 }}>?</div>
        <div style={{ fontFamily: MONO, fontSize: 26, color: YELLOW, letterSpacing: 3 }}>Nº 1 = ???</div>
      </div>
    </div>
    {/* bandeau couleurs des signes en bas (visible sur TV / desktop) */}
    <div style={{ position: 'absolute', left: 0, bottom: 0, width: '100%', height: 60, display: 'flex' }}>
      {ORDER.map((k) => <div key={k} style={{ flex: 1, background: SIGNS[k].color, borderTop: `6px solid ${INK}` }} />)}
    </div>
  </AbsoluteFill>
);

// ---------- logo (fond transparent) ----------
const Badge = ({ size = 760 }) => {
  const r = size / 2;
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      {ORDER.map((k, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const d = size * 0.1;
        return <div key={k} style={{ position: 'absolute', left: r + Math.cos(a) * r * 0.86 - d / 2, top: r + Math.sin(a) * r * 0.86 - d / 2, width: d, height: d, borderRadius: d / 2, background: SIGNS[k].color, border: `${size * 0.009}px solid ${INK}`, boxSizing: 'border-box' }} />;
      })}
      <div style={{ position: 'absolute', inset: size * 0.17, borderRadius: '50%', background: YELLOW, border: `${size * 0.016}px solid ${INK}`, boxShadow: `${size * 0.018}px ${size * 0.018}px 0 ${INK}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box' }}>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: size * 0.075, color: INK, letterSpacing: size * 0.005, marginBottom: -size * 0.03 }}>THE</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: size * 0.17, color: INK, lineHeight: 1 }}>ZODIAC</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: size * 0.115, color: '#fff', background: INK, padding: `0 ${size * 0.03}px`, borderRadius: size * 0.015, transform: 'rotate(-4deg)', lineHeight: 1.05 }}>REPORT</div>
      </div>
    </div>
  );
};

export const LogoMark = () => (
  <AbsoluteFill style={{ background: 'transparent', alignItems: 'center', justifyContent: 'center' }}><Badge size={1000} /></AbsoluteFill>
);

export const LogoWide = () => (
  <AbsoluteFill style={{ background: 'transparent', flexDirection: 'row', alignItems: 'center', padding: 40, gap: 50 }}>
    <Badge size={520} />
    <div>
      <div style={{ fontFamily: MONO, fontSize: 44, color: RED, letterSpacing: 10 }}>OFFICIAL RANKINGS</div>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 190, color: INK, lineHeight: 0.95 }}>
        THE <span style={{ background: YELLOW, border: `10px solid ${INK}`, borderRadius: 22, padding: '0 26px', boxShadow: `12px 12px 0 ${INK}`, display: 'inline-block', transform: 'rotate(-2deg)' }}>ZODIAC</span>
      </div>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 190, color: INK, lineHeight: 1.05 }}>REPORT</div>
    </div>
  </AbsoluteFill>
);

// ---------- bannière YouTube, DA Cosmic (zone sûre centrale 1546x423) ----------
export const YoutubeBannerCosmic = () => {
  const frame = 120;
  const glassS = { background: 'linear-gradient(160deg, rgba(255,255,255,0.14), rgba(255,255,255,0.04))', border: '2px solid rgba(255,255,255,0.28)', borderRadius: 30, boxShadow: `0 0 50px ${VIOLET}55`, boxSizing: 'border-box' };
  const grad = { background: `linear-gradient(90deg, ${PINK}, ${VIOLET} 50%, ${CYAN})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };
  return (
    <AbsoluteFill>
      <div style={{ transform: 'scale(2.37)', transformOrigin: 'top left', width: 1080, height: 608, position: 'absolute' }}><CosmicBg frame={frame} /></div>
      <div style={{ position: 'absolute', left: 507, top: 508, width: 1546, height: 423, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[['1', 'scorpio'], ['2', 'leo'], ['3', 'pisces']].map(([n, k]) => (
            <div key={n} style={{ ...glassS, width: 430, height: 110, display: 'flex', alignItems: 'center', gap: 18, padding: '0 24px' }}>
              <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 46, width: 70, ...grad }}>#{n}</div>
              <div style={{ position: 'relative', width: 80, height: 80 }}>
                <div style={{ position: 'absolute', left: -10, top: -10 }}><Constellation sign={k} u={1} size={100} color={SIGNS[k].color} /></div>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SYMBOL, fontSize: 60, color: '#fff', textShadow: `0 0 18px ${SIGNS[k].color}` }}>{G(SIGNS[k].glyph)}</div>
              </div>
              <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 40, color: '#fff' }}>{SIGNS[k].name}</div>
            </div>
          ))}
        </div>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: 30, color: CYAN, letterSpacing: 8 }}>✦ DAILY ZODIAC RANKINGS ✦</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 108, color: '#fff', lineHeight: 1.05, marginTop: 10 }}>THE <span style={{ ...grad, filter: `drop-shadow(0 0 20px ${PINK}88)` }}>ZODIAC</span></div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 108, color: '#fff', lineHeight: 1.05 }}>REPORT</div>
          <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: 38, color: 'rgba(255,255,255,0.85)', marginTop: 18 }}>Is your sign on the list? 👀</div>
        </div>
        <div style={{ transform: 'scale(0.62)', transformOrigin: 'center', width: 330, display: 'flex', justifyContent: 'center' }}><CrystalBall frame={frame} size={500} intensity={0.6} /></div>
      </div>
    </AbsoluteFill>
  );
};
