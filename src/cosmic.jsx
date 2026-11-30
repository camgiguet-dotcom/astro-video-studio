// Thème « Cosmic » : identité visuelle propre (ciel de nuit, verre dépoli, néons, constellations, boule de cristal).
// Même JSON d'histoire que le classement ; seule la mise en scène change.
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate, Easing } from 'remotion';
import { SIGNS, ORDER, G, SYMBOL, applyLang, tr } from './zodiac.js';
import { Beats, at as atWord } from './lineart.jsx';
import { Prop } from './props.jsx';
import { BgMusic } from './music.jsx';
import { captionGroups } from './Ranking.jsx';

export const DISPLAY = '"Cosmic Display", "Studio Condensed", sans-serif';
export const TEXT = '"Cosmic Text", "Studio Condensed", sans-serif';
export const PINK = '#ff5fd2', CYAN = '#7cf7ff', VIOLET = '#9b7bff', NIGHT = '#0b0820';
const GRAD = `linear-gradient(90deg, ${PINK}, ${VIOLET} 50%, ${CYAN})`;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const ease = (t, a, b, from, to, e = Easing.bezier(0.22, 1, 0.36, 1)) => interpolate(t, [a, b], [from, to], { ...clamp, easing: e });
const sp = (t, when, fps, damping = 12, stiffness = 180) => (t < when ? 0 : spring({ frame: Math.round((t - when) * fps), fps, config: { damping, stiffness } }));
const sceneOf = (v, id) => v.scenes.find((s) => s.id === id);
const wordsOf = (v, id) => v.words.filter((w) => w.scene === id);
const wordTime = (v, sid, word) => {
  const w = v.words.find((x) => x.scene === sid && x.w.toLowerCase().startsWith(word.toLowerCase()));
  const sc = sceneOf(v, sid);
  return w ? w.start : sc ? sc.end - 0.4 : 9999;
};
const hash = (s) => [...s].reduce((h, c) => (h * 131 + c.charCodeAt(0)) >>> 0, 17);
const rnd = (seed) => { let x = seed || 1; return () => ((x = (x * 1103515245 + 12345) >>> 0) / 4294967296); };

const glass = (glow = VIOLET) => ({
  background: 'linear-gradient(160deg, rgba(255,255,255,0.14), rgba(255,255,255,0.04))',
  border: '2px solid rgba(255,255,255,0.28)', borderRadius: 40,
  boxShadow: `0 0 60px ${glow}55, inset 0 1px 0 rgba(255,255,255,0.35)`,
  backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', boxSizing: 'border-box',
});
const gradText = { background: GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };

// ---------- ciel ----------
export const CosmicBg = ({ frame, tint = VIOLET }) => (
  <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% 0%, #241552, ${NIGHT} 60%, #05030f)`, overflow: 'hidden' }}>
    {[[PINK, 200, 300, 0], [CYAN, 820, 900, 2], [tint, 300, 1500, 4]].map(([c, x, y, k], i) => (
      <div key={i} style={{ position: 'absolute', left: x - 450 + Math.sin(frame / 90 + k) * 80, top: y - 450 + Math.cos(frame / 110 + k) * 80, width: 900, height: 900, borderRadius: '50%', background: `radial-gradient(circle, ${c}40, transparent 65%)`, filter: 'blur(30px)' }} />
    ))}
    {[0.25, 0.55, 1].map((d, L) => Array.from({ length: 28 }, (_, i) => {
      const r = rnd(i * 977 + L * 31);
      const x = r() * 1080, y = (r() * 2100 - frame * d * 0.5 + 4200) % 2100 - 90;
      const tw = 0.3 + 0.7 * Math.abs(Math.sin(frame / (12 + r() * 20) + i));
      return <div key={L + '-' + i} style={{ position: 'absolute', left: x, top: y, width: 2 + d * 4, height: 2 + d * 4, borderRadius: '50%', background: '#fff', opacity: tw * (0.3 + d * 0.6), boxShadow: `0 0 ${6 * d}px #fff` }} />;
    }))}
  </AbsoluteFill>
);

// ---------- constellation d'un signe (étoiles + traits qui se dessinent) ----------
export const Constellation = ({ sign, u, size = 300, color = CYAN }) => {
  const r = rnd(hash(sign) + 7);
  const pts = Array.from({ length: 6 }, () => [20 + r() * (size - 40), 20 + r() * (size - 40)]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ overflow: 'visible' }}>
      <path d={d} fill="none" stroke={color} strokeWidth="3" strokeOpacity="0.8" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - u} />
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={u > i / 6 ? 7 : 0} fill="#fff" style={{ filter: `drop-shadow(0 0 8px ${color})` }} />)}
    </svg>
  );
};

// ---------- anneau d'énergie ----------
const Ring = ({ level, u, size = 260, label }) => {
  const R = size / 2 - 16, C = 2 * Math.PI * R;
  const val = (level / 5) * u;
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stopColor={PINK} /><stop offset="1" stopColor={CYAN} /></linearGradient></defs>
        <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="22" />
        <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke="url(#rg)" strokeWidth="22" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - val)} style={{ filter: `drop-shadow(0 0 10px ${PINK})` }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: size * 0.27, color: '#fff' }}>{Math.round(val * 5)}/5</div>
        <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: size * 0.075, color: CYAN, letterSpacing: 3, textAlign: 'center', maxWidth: size * 0.7 }}>{label}</div>
      </div>
    </div>
  );
};

// ---------- boule de cristal ----------
export const CrystalBall = ({ frame, size = 520, revealSign = null, burst = 0, intensity = 0 }) => {
  const s = revealSign ? SIGNS[revealSign] : null;
  return (
    <div style={{ position: 'relative', width: size, height: size * 1.18 }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, borderRadius: '50%', overflow: 'hidden', background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.55), rgba(155,123,255,0.35) 30%, rgba(40,20,90,0.85) 70%)`, boxShadow: `0 0 ${80 + intensity * 120}px ${s ? s.color : VIOLET}, inset 0 0 60px rgba(255,255,255,0.25)`, border: '3px solid rgba(255,255,255,0.4)' }}>
        {[PINK, CYAN, VIOLET].map((c, i) => (
          <div key={i} style={{ position: 'absolute', left: size * 0.15, top: size * 0.15, width: size * 0.7, height: size * 0.7, borderRadius: '45% 55% 40% 60%', background: `radial-gradient(circle, ${c}aa, transparent 70%)`, filter: 'blur(18px)', transform: `rotate(${frame * (2 + i) + i * 120}deg) translateX(${size * 0.12}px)`, opacity: s ? 0.35 : 0.9 }} />
        ))}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: s ? SYMBOL : DISPLAY, fontWeight: 900, fontSize: size * (s ? 0.5 : 0.42), color: '#fff', textShadow: `0 0 30px ${s ? s.color : PINK}`, transform: `scale(${s ? 0.7 + 0.3 * burst : 1 + Math.sin(frame / 6) * 0.04})` }}>{s ? G(s.glyph) : '?'}</div>
      </div>
      {/* socle */}
      <div style={{ position: 'absolute', left: size * 0.2, top: size * 0.9, width: size * 0.6, height: size * 0.26, borderRadius: '30% 30% 18px 18px', background: 'linear-gradient(180deg, #3b2a6e, #1a1036)', border: '2px solid rgba(255,255,255,0.25)' }} />
    </div>
  );
};

export const Chip = ({ text, s = 1, glow = CYAN, style }) => (
  <div style={{ ...glass(glow), borderRadius: 999, padding: '12px 28px', fontFamily: TEXT, fontWeight: 800, fontSize: 40, color: '#fff', transform: `scale(${s})`, whiteSpace: 'nowrap', ...style }}>{text}</div>
);

const Sfx = ({ name, at, fps, volume = 0.5 }) => (
  <Sequence from={Math.max(0, Math.round(at * fps))} durationInFrames={fps * 2} layout="none"><Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} /></Sequence>
);

// ---------- sous-titres version cosmic ----------
const capCache = new WeakMap();
export const CosmicCaptions = ({ v, frame, fps }) => {
  const t = frame / fps;
  if (!capCache.has(v)) capCache.set(v, captionGroups(v.words));
  const groups = capCache.get(v);
  const gi = groups.findIndex((g, i) => t >= g[0].start - 0.05 && t < (groups[i + 1] ? groups[i + 1][0].start - 0.05 : g[g.length - 1].end + 0.6));
  if (gi < 0) return null;
  const group = groups[gi];
  const cur = [...group].reverse().find((w) => t >= w.start - 0.03) || group[0];
  const p = sp(t, group[0].start - 0.05, fps, 16, 260);
  const chars = group.reduce((n, w) => n + w.w.length, 0);
  const fs = chars > 22 ? 50 : chars > 16 ? 56 : 62;
  return (
    <div style={{ position: 'absolute', top: 1440, width: '100%', display: 'flex', justifyContent: 'center', opacity: Math.min(1, p * 2), transform: `translateY(${(1 - p) * 14}px)`, zIndex: 1000 }}>
      <div style={{ display: 'flex', gap: 10, padding: '16px 24px', borderRadius: 30, background: 'rgba(11,8,32,0.72)', border: '2px solid rgba(255,255,255,0.3)', boxShadow: `0 0 40px ${VIOLET}66` }}>
        {group.map((w, i) => (
          <span key={i} style={{ fontFamily: TEXT, fontWeight: 800, fontSize: fs, padding: '0 12px', borderRadius: 14, whiteSpace: 'nowrap', ...(w === cur ? { background: GRAD, color: NIGHT } : { color: '#fff' }) }}>{w.w}</span>
        ))}
      </div>
    </div>
  );
};

// =====================================================================
// CLASSEMENT — thème Cosmic
// =====================================================================
export const RankingCosmic = ({ v, story, voice }) => {
  applyLang(story.lang);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const mystery = !!story.mystery;
  const cur = v.scenes.find((s) => t >= s.start && t < s.end) || v.scenes[v.scenes.length - 1];
  const R = (n) => story.ranks.find((r) => r.rank === n);
  const r1 = R(1);
  const stopAt = (r) => wordTime(v, mystery && r.rank === 1 ? 'reveal' : `r${r.rank}`, SIGNS[r.sign].name);
  const fakeAt = (r) => (r.fake ? wordTime(v, `r${r.rank}`, SIGNS[r.fake].name) : null);
  const revealAt = mystery ? stopAt(r1) : null;
  const m = /^r(\d)story$/.exec(cur.id);
  let view = 'board';
  if (m) view = mystery && +m[1] === 1 ? 'mystory' : 'card';
  if (cur.id === 'r1clues') view = 'clues';
  const cardR = m ? R(+m[1]) : null;
  const changes = [...new Set(v.scenes.filter((s) => /story$|clues$/.test(s.id)).flatMap((s) => [s.start, s.end]))];
  // caméra : lente dérive + petits zooms aux révélations
  const hits = [...story.ranks.map(stopAt), ...story.ranks.map(fakeAt).filter(Boolean)];
  let z = 1 + Math.sin(t * 0.6) * 0.012;
  for (const h of hits) { const d = t - h; if (d > 0 && d < 0.7) z += 0.05 * Math.exp(-d * 6); }

  let body;
  if (view === 'board') {
    const words = story.title;
    body = (
      <>
        <div style={{ position: 'absolute', top: 190, width: '100%', textAlign: 'center', padding: '0 60px', boxSizing: 'border-box' }}>
          {words.map((l, i) => {
            const p = sp(t, 0.05 + i * 0.25, fps, 14, 160);
            const big = i === 1;
            return <div key={i} style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: big ? Math.min(118, Math.floor(980 / (l.length * 0.72 + 0.5))) : 64, lineHeight: 1.08, opacity: p, transform: `translateY(${(1 - p) * 40}px)`, ...(big ? { ...gradText, filter: `drop-shadow(0 0 24px ${PINK}88)` } : { color: '#fff' }) }}>{l}</div>;
          })}
        </div>
        <div style={{ position: 'absolute', top: 640, left: 60, right: 60, display: 'flex', flexDirection: 'column', gap: 30 }}>
          {[1, 2, 3].map((n) => {
            const r = R(n);
            const st = stopAt(r), fk = fakeAt(r);
            const showFake = fk !== null && t >= fk && t < st;
            const sign = t >= st ? r.sign : showFake ? r.fake : null;
            const since = sign ? t - (t >= st ? st : fk) : 0;
            const u = ease(since, 0, 0.7, 0, 1);
            const glitch = showFake && st - t < 0.5 ? Math.sin(frame * 3) * 10 : 0;
            const s = sign ? SIGNS[sign] : null;
            const isBall = mystery && n === 1 && !sign;
            return (
              <div key={n} style={{ ...glass(s ? s.color : VIOLET), height: 200, display: 'flex', alignItems: 'center', gap: 26, padding: '0 34px', transform: `translateX(${glitch}px)`, filter: glitch ? `drop-shadow(${glitch / 2}px 0 0 ${PINK}) drop-shadow(${-glitch / 2}px 0 0 ${CYAN})` : 'none', opacity: sp(t, 0.6 + (3 - n) * 0.15, fps) }}>
                <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 64, width: 120, flexShrink: 0, whiteSpace: 'nowrap', ...gradText }}>#{n}</div>
                <div style={{ position: 'relative', width: 150, height: 150 }}>
                  {sign && <div style={{ position: 'absolute', left: -20, top: -20 }}><Constellation sign={sign} u={u} size={190} color={s.color} /></div>}
                  {sign && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SYMBOL, fontSize: 110, color: '#fff', opacity: ease(since, 0.4, 0.8, 0, 1), textShadow: `0 0 24px ${s.color}` }}>{G(s.glyph)}</div>}
                  {!sign && <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '3px dashed rgba(255,255,255,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: DISPLAY, fontWeight: 900, fontSize: 70, color: 'rgba(255,255,255,0.6)', transform: `rotate(${frame * 2}deg)` }}><span style={{ transform: `rotate(${-frame * 2}deg)` }}>{isBall ? '🔮' : '?'}</span></div>}
                </div>
                <div style={{ flex: 1 }}>
                  {sign ? (
                    <>
                      <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 66, color: '#fff', opacity: ease(since, 0.3, 0.7, 0, 1), transform: `translateX(${(1 - ease(since, 0.3, 0.7, 0, 1)) * 30}px)` }}>{s.name}</div>
                      <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: 30, color: CYAN, letterSpacing: 2 }}>{s.element} · {s.planet}</div>
                    </>
                  ) : (
                    <div style={{ height: 40, width: '80%', borderRadius: 20, background: `linear-gradient(90deg, rgba(255,255,255,0.08) ${((frame * 3) % 200) - 100}%, rgba(255,255,255,0.3) ${((frame * 3) % 200) - 50}%, rgba(255,255,255,0.08) ${(frame * 3) % 200}%)` }} />
                  )}
                </div>
                {showFake && st - t < 1.2 && <Chip text={tr('twist')} glow={PINK} s={sp(t, st - 1.2, fps, 8, 240)} style={{ fontSize: 30, padding: '8px 18px' }} />}
              </div>
            );
          })}
        </div>
        {sceneOf(v, 'r2') && t >= sceneOf(v, 'r2').start && t < sceneOf(v, 'r2').end && <div style={{ position: 'absolute', top: 1330, width: '100%', display: 'flex', justifyContent: 'center' }}><Chip text={tr('comment')} s={sp(t, sceneOf(v, 'r2').start + 0.3, fps, 9, 220)} /></div>}
        {sceneOf(v, 'r1') && t >= sceneOf(v, 'r1').start && t < sceneOf(v, 'r1').end && <div style={{ position: 'absolute', top: 1330, width: '100%', display: 'flex', justifyContent: 'center' }}><Chip text={tr('follow')} glow={PINK} s={sp(t, sceneOf(v, 'r1').start + 0.3, fps, 9, 220)} /></div>}
        {revealAt && t >= revealAt && <div style={{ position: 'absolute', top: 1320, width: '100%', display: 'flex', justifyContent: 'center' }}><Chip text={`${tr('revealed')} ${SIGNS[r1.sign].name}`} glow={SIGNS[r1.sign].color} s={sp(t, revealAt + 0.3, fps, 8, 220)} style={{ fontFamily: DISPLAY, fontSize: 44 }} /></div>}
      </>
    );
  } else if (view === 'card') {
    const sc = sceneOf(v, `r${cardR.rank}story`);
    const s = SIGNS[cardR.sign];
    const nb = cardR.prop?.beats ? cardR.prop.beats.length : 1;
    const split = Math.max(sc.start + 1.2, Math.min(sc.start + (sc.end - sc.start) * 0.42, sc.end - nb * 1.6));
    const inn = sp(t, sc.start, fps, 14, 150);
    const toBeats = ease(t, split - 0.1, split + 0.4, 0, 1);
    const words = wordsOf(v, sc.id);
    body = (
      <>
        <div style={{ position: 'absolute', top: 190, left: 60, right: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 88, color: '#fff', textShadow: `0 0 30px ${s.color}` }}>{s.name}</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 80, ...gradText }}>#{cardR.rank}</div>
        </div>
        <div style={{ position: 'absolute', top: 360, left: 60, right: 60, height: 880, opacity: 1 - toBeats, transform: `translateY(${(1 - inn) * 300 - toBeats * 200}px) scale(${0.9 + inn * 0.1})` }}>
          <div style={{ ...glass(s.color), height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30 }}>
            <div style={{ position: 'relative', width: 380, height: 380 }}>
              <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `3px solid ${s.color}`, transform: `rotate(${frame * 1.2}deg)`, borderTopColor: 'transparent', borderLeftColor: 'transparent' }} />
              <div style={{ position: 'absolute', inset: 30, borderRadius: '50%', border: '2px dashed rgba(255,255,255,0.35)', transform: `rotate(${-frame * 0.8}deg)` }} />
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SYMBOL, fontSize: 230, color: '#fff', textShadow: `0 0 40px ${s.color}`, transform: `scale(${0.95 + Math.sin(frame / 10) * 0.04})` }}>{G(s.glyph)}</div>
            </div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
              {[s.dates, s.element, s.planet].map((x, i) => <Chip key={x} text={x} s={sp(t, sc.start + 0.4 + i * 0.15, fps, 9, 220)} glow={i === 1 ? s.color : CYAN} style={{ fontSize: 34 }} />)}
            </div>
            <Ring level={cardR.level} u={ease(t, sc.start + 0.6, sc.start + 1.8, 0, 1)} size={230} label={story.trait} />
          </div>
        </div>
        {t > split - 0.1 && (
          <div style={{ position: 'absolute', left: 60, top: 360, width: 960, height: 900, ...glass(s.color), overflow: 'hidden', opacity: toBeats, transform: `scale(${0.92 + 0.08 * toBeats})` }}>
            <div style={{ position: 'absolute', left: -60, top: 0, width: 1080, height: 900 }}>
              {cardR.prop?.beats
                ? <Beats beats={cardR.prop.beats} t={t} fps={fps} frame={frame} words={words} start={split} end={sc.end} Fallback={({ p, from }) => <Prop name={p} frame={frame - Math.round(from * fps)} fps={fps} t={t} words={words} />} />
                : <Prop name={cardR.prop} frame={frame - Math.round(split * fps)} fps={fps} t={t} words={words} />}
            </div>
          </div>
        )}
      </>
    );
  } else {
    // n°1 mystère : boule de cristal + indices en orbite, puis mini-scènes
    const sc = sceneOf(v, cur.id);
    const s1 = SIGNS[r1.sign];
    const clues = [s1.element, s1.mode, s1.planet];
    const cw = wordsOf(v, 'r1clues');
    const csc = sceneOf(v, 'r1clues');
    const ballSize = view === 'clues' ? 560 : 300;
    const ballTop = view === 'clues' ? 420 : 300;
    body = (
      <>
        <div style={{ position: 'absolute', top: 190, width: '100%', textAlign: 'center' }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 70, ...gradText }}>{tr('secret')}</div>
        </div>
        <div style={{ position: 'absolute', left: 540 - ballSize / 2, top: ballTop, transition: 'none' }}>
          <CrystalBall frame={frame} size={ballSize} intensity={0.3 + 0.2 * Math.sin(frame / 8)} />
        </div>
        {clues.map((c, i) => {
          const when = atWord(cw, c, csc.start + 1 + i);
          if (t < when) return null;
          const a = (frame / 50) + (i * Math.PI * 2) / 3;
          const rx = view === 'clues' ? 390 : 330, ry = view === 'clues' ? 120 : 70;
          const cy = view === 'clues' ? ballTop + ballSize * 0.5 : ballTop + ballSize * 0.5;
          return <div key={c} style={{ position: 'absolute', left: 540 + Math.cos(a) * rx - 110, top: cy + Math.sin(a) * ry - 35, zIndex: Math.sin(a) > 0 ? 5 : 0 }}><Chip text={`✓ ${c}`} s={sp(t, when, fps, 8, 220)} glow={PINK} style={{ fontSize: 38 }} /></div>;
        })}
        {view === 'clues' && <div style={{ position: 'absolute', top: 1110, width: '100%', display: 'flex', justifyContent: 'center' }}><Ring level={5} u={ease(t, sc.start + 0.5, sc.start + 2, 0, 1)} size={210} label={story.trait} /></div>}
        {view === 'mystory' && (
          <div style={{ position: 'absolute', left: 60, top: 720, width: 960, height: 620, ...glass(PINK), overflow: 'hidden' }}>
            <div style={{ position: 'absolute', left: -60, top: -150, width: 1080, height: 900, transform: 'scale(0.82)', transformOrigin: '50% 40%' }}>
              <Beats beats={r1.prop?.beats || [{ type: 'person', mood: 'smug' }]} t={t} fps={fps} frame={frame} words={wordsOf(v, 'r1story')} start={sc.start} end={sc.end} Fallback={({ p, from }) => <Prop name={p} frame={frame - Math.round(from * fps)} fps={fps} t={t} words={wordsOf(v, 'r1story')} />} />
            </div>
          </div>
        )}
      </>
    );
  }

  // révélation finale : la boule s'ouvre sur le signe, éclat d'étoiles
  const reveal = revealAt && t >= revealAt - 1.2 && t < revealAt + 1.6 && view === 'board';
  const rb = revealAt ? ease(t, revealAt, revealAt + 0.5, 0, 1) : 0;
  return (
    <AbsoluteFill style={{ background: NIGHT }}>
      <AbsoluteFill style={{ transform: `scale(${z})` }}>
        <CosmicBg frame={frame} tint={cardR ? SIGNS[cardR.sign].color : VIOLET} />
        {body}
        {reveal && (
          <AbsoluteFill style={{ background: `rgba(5,3,15,${0.75 * (1 - ease(t, revealAt + 1, revealAt + 1.6, 0, 1))})`, alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ transform: `scale(${(1 + (t < revealAt ? Math.sin(frame * 1.5) * 0.02 * (1 - (revealAt - t)) : 0)) * (1 - ease(t, revealAt + 1, revealAt + 1.6, 0, 1))})` }}>
              <CrystalBall frame={frame} size={600} revealSign={t >= revealAt ? r1.sign : null} burst={rb} intensity={t < revealAt ? 1 - (revealAt - t) / 1.2 : 1} />
            </div>
            {t >= revealAt && Array.from({ length: 40 }, (_, i) => {
              const a = (i / 40) * Math.PI * 2, d = rb * (300 + (i % 5) * 80);
              return <div key={i} style={{ position: 'absolute', left: 540 + Math.cos(a) * d, top: 900 + Math.sin(a) * d, fontSize: 30 + (i % 3) * 14, color: i % 2 ? CYAN : PINK, opacity: 1 - rb * 0.6 }}>✦</div>;
            })}
          </AbsoluteFill>
        )}
      </AbsoluteFill>
      <div style={{ position: 'absolute', top: 110, width: '100%', display: 'flex', justifyContent: 'space-between', padding: '0 70px', boxSizing: 'border-box', fontFamily: TEXT, fontWeight: 700, fontSize: 28, color: 'rgba(255,255,255,0.75)', letterSpacing: 4 }}>
        <span>✦ THE ZODIAC REPORT</span><span>{tr('top')} {story.number}</span>
      </div>
      <CosmicCaptions v={v} frame={frame} fps={fps} />
      {changes.map((c) => { const u = (t - c) / 0.35; return u > 0 && u < 1 ? <AbsoluteFill key={'fl' + c} style={{ background: `radial-gradient(circle, ${PINK}88, transparent 70%)`, opacity: Math.sin(u * Math.PI) * 0.8 }} /> : null; })}
      <Audio src={staticFile(voice)} />
      <BgMusic v={v} story={story} />
      {hits.map((h, i) => <Sfx key={'d' + i} name="ding" at={h} fps={fps} volume={0.4} />)}
      {changes.map((c) => <Sfx key={'w' + c} name="whoosh" at={c - 0.15} fps={fps} volume={0.45} />)}
      {revealAt && <Sfx name="tada" at={revealAt} fps={fps} volume={0.7} />}
    </AbsoluteFill>
  );
};
