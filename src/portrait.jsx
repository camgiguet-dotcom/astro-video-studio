// Format « Portrait » (inspiré de la grammaire MindLoop, en vertical) :
// scène violette à projecteur, bonhommes bâtons néon, UN mot géant à la fois, une mini-scène littérale par phrase,
// HUD en police mono, transitions en traînée, AUCUNE musique : uniquement des bruitages calés sur l'image.
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate as rawInterpolate } from 'remotion';
import { SIGNS, ORDER, G, SYMBOL } from './zodiac.js';
import { BgMusic } from './music.jsx';

const DISPLAY = '"Cosmic Display", "Arial Black", sans-serif';
const MONO = '"Studio Mono", "Courier New", monospace';
const W = 1080, H = 1920;
const FLOOR = 1240;          // ligne des pieds
const CAP_Y = 1405;          // centre du mot géant
const PINK = '#ff4fc8', PINK2 = '#ff9de6', VIOLET = '#b77dff', LAV = '#9d8ad8', RED = '#ff3d6e', GREEN = '#4dffa6';
// interpolate qui ne plante jamais : si deux repères arrivent en même temps ou à l'envers (mot absent, voix rapide), on les remet dans l'ordre
const interpolate = (x, input, output, opts) => {
  const r = [];
  input.forEach((n, i) => { const val = Number.isFinite(n) ? n : 0; r.push(i && val <= r[i - 1] ? r[i - 1] + 0.1 : val); });
  return rawInterpolate(Number.isFinite(x) ? x : 0, r, output, opts);
};
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
// bruitages baissés le 2026-12-01 (Camille : ils couvraient la voix) ; ×0,6 en plus pendant les 2,5 premières secondes
const SFX_GAIN = 0.6;
const MUSIC_BASE = 0.36, MUSIC_DUCK = 0.26;
const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');

// ---------- données temporelles ----------
const wordsOf = (v, id) => v.words.filter((w) => w.scene === id);
// moment où un mot est prononcé dans une scène (n-ième occurrence), sinon début de scène + fb
const at = (v, sc, word, fb = 0, nth = 0) => {
  // repère de secours : jamais après la fin de la scène
  const backup = Math.max(sc.start, Math.min(sc.start + fb, sc.end - 0.4));
  if (!word) return backup;
  const ws = wordsOf(v, sc.id).filter((w) => norm(w.w) === norm(word));
  return ws[nth] ? ws[nth].start : backup;
};
// deux repères qui se suivent : le 2e toujours au moins 0,4 s après le 1er
const after = (first, second) => Math.max(second, first + 0.4);
const lastWord = (v, sc) => { const ws = wordsOf(v, sc.id); return ws.length ? ws[ws.length - 1].start : Math.max(sc.start, sc.end - 0.6); };
const pop = (t, when, fps, cfg = { damping: 12, stiffness: 240 }) => (t < when ? 0 : spring({ frame: Math.round((t - when) * fps), fps, config: cfg }));
const isAccent = (story, sid, w) => {
  const sc = story.scenes.find((s) => s.id === sid);
  return !!(sc && (sc.accent || []).some((a) => norm(a) === norm(w)));
};

// ---------- décor ----------
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const Stage = ({ t, on = 1 }) => (
  <AbsoluteFill style={{ opacity: on }}>
    <AbsoluteFill style={{ background: 'radial-gradient(120% 70% at 50% 42%, #2c1658 0%, #170a33 45%, #0a0518 80%, #05020c 100%)' }} />
    {/* cône de projecteur */}
    <div style={{ position: 'absolute', left: W / 2 - 330, top: -80, width: 660, height: FLOOR + 160, background: 'linear-gradient(180deg, rgba(210,170,255,0.20), rgba(190,140,255,0.07) 70%, rgba(190,140,255,0))', clipPath: 'polygon(38% 0, 62% 0, 100% 100%, 0 100%)', filter: 'blur(14px)' }} />
    {/* bande lumineuse d'horizon */}
    <div style={{ position: 'absolute', left: 0, right: 0, top: FLOOR - 210, height: 90, background: 'linear-gradient(180deg, rgba(160,110,255,0), rgba(160,110,255,0.22), rgba(160,110,255,0))', filter: 'blur(10px)' }} />
    {/* sol */}
    <div style={{ position: 'absolute', left: 0, right: 0, top: FLOOR - 60, bottom: 0, background: 'linear-gradient(180deg, rgba(40,20,80,0.0), rgba(25,10,50,0.85) 30%, #06030f)' }} />
    <div style={{ position: 'absolute', left: W / 2 - 300, top: FLOOR - 50, width: 600, height: 110, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(200,140,255,0.55), rgba(150,90,255,0.15) 60%, rgba(0,0,0,0))', filter: 'blur(6px)' }} />
    {/* particules bokeh */}
    {Array.from({ length: 46 }).map((_, i) => {
      const s = 4 + rnd(i) * 16, x = rnd(i + 50) * W, y0 = rnd(i + 90) * H;
      const y = ((y0 - t * (8 + rnd(i + 3) * 22)) % H + H) % H;
      return <div key={i} style={{ position: 'absolute', left: x + Math.sin(t * 0.4 + i) * 12, top: y, width: s, height: s, borderRadius: '50%', background: 'rgba(235,220,255,0.55)', opacity: 0.25 + rnd(i + 7) * 0.5, filter: `blur(${s > 12 ? 3 : 1}px)` }} />;
    })}
    <AbsoluteFill style={{ background: 'radial-gradient(90% 60% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.7) 100%)' }} />
  </AbsoluteFill>
);

// ---------- bonhomme néon ----------
// pose : la/ra = angle des bras depuis la verticale (0 = pendant, 90 = horizontal, 160 = levé), ll/rl = écart des jambes,
// lb/rb = flexion du coude (px), tilt = inclinaison de la tête (deg)
const POSES = {
  idle: { la: 12, ra: 12, ll: 7, rl: 7, lb: 6, rb: -6, tilt: 0 },
  open: { la: 38, ra: 38, ll: 9, rl: 9, lb: 10, rb: -10, tilt: 0 },
  up: { la: 155, ra: 155, ll: 14, rl: 14, lb: -12, rb: 12, tilt: 0 },
  point: { la: 12, ra: 92, ll: 7, rl: 8, lb: 6, rb: 0, tilt: 0 },
  pointL: { la: 92, ra: 12, ll: 8, rl: 7, lb: 0, rb: -6, tilt: 0 },
  think: { la: 12, ra: 150, ll: 7, rl: 7, lb: 6, rb: 60, tilt: -8 },
  cross: { la: 70, ra: 70, ll: 8, rl: 8, lb: 70, rb: -70, tilt: 4 },
};
const mixPose = (a, b, k) => Object.fromEntries(Object.keys(a).map((key) => [key, a[key] + (b[key] - a[key]) * k]));
const COLORS = {
  white: { core: '#ffffff', glow: VIOLET, op: 1 },
  pink: { core: '#ffd3f1', glow: PINK, op: 1 },
  dim: { core: '#a796e0', glow: '#6d55c9', op: 0.55 },
  ghost: { core: '#c9bdf0', glow: '#7d63d8', op: 0.35 },
};
export const Stick = ({ x, y = FLOOR, s = 1, pose = 'idle', pose2 = null, k = 0, color = 'white', glyph = null, walk = 0, bob = 0, t = 0, glow = true, reflect = true }) => {
  const p0 = typeof pose === 'string' ? POSES[pose] : pose;
  const p = pose2 ? mixPose(p0, typeof pose2 === 'string' ? POSES[pose2] : pose2, k) : p0;
  const c = COLORS[color] || COLORS.white;
  const legSwing = walk ? Math.sin(walk) * 28 : 0;
  const hipY = -230, neckY = -470, headR = 44;
  const sh = { x: 0, y: neckY + 22 };
  const arm = (ang, bend, dir) => {
    const L = 175, a = (ang * Math.PI) / 180;
    const ex = sh.x + dir * L * Math.sin(a), ey = sh.y + L * Math.cos(a);
    const mx = (sh.x + ex) / 2 + dir * bend * Math.cos(a) * 0.6, my = (sh.y + ey) / 2 - bend * Math.sin(a) * 0.6 * -dir * dir;
    return `M${sh.x} ${sh.y} Q${mx} ${my} ${ex} ${ey}`;
  };
  const leg = (ang, dir) => {
    const L = 235, a = (ang * Math.PI) / 180;
    return `M0 ${hipY} L${dir * L * Math.sin(a)} ${hipY + L * Math.cos(a)}`;
  };
  const lift = bob ? -Math.abs(Math.sin(t * 2.2)) * bob : 0;
  const body = (
    <g>
      <path d={leg(p.ll + legSwing, -1)} stroke={c.core} strokeWidth={24} strokeLinecap="round" fill="none" />
      <path d={leg(p.rl - legSwing, 1)} stroke={c.core} strokeWidth={24} strokeLinecap="round" fill="none" />
      <path d={`M0 ${hipY + 6} L0 ${neckY}`} stroke={c.core} strokeWidth={28} strokeLinecap="round" />
      <path d={arm(p.la, p.lb, -1)} stroke={c.core} strokeWidth={20} strokeLinecap="round" fill="none" />
      <path d={arm(p.ra, p.rb, 1)} stroke={c.core} strokeWidth={20} strokeLinecap="round" fill="none" />
      <circle cx={0} cy={neckY - headR - 6} r={headR} fill={c.core} transform={`rotate(${p.tilt} 0 ${neckY})`} />
      {glyph && <text x={0} y={neckY + 62} textAnchor="middle" fontFamily={SYMBOL} fontSize={40} fill={PINK} style={{ filter: `drop-shadow(0 0 6px ${PINK})` }}>{G(glyph)}</text>}
    </g>
  );
  const filter = glow ? `drop-shadow(0 0 6px ${c.glow}) drop-shadow(0 0 22px ${c.glow}) drop-shadow(0 0 48px ${c.glow}88)` : 'none';
  return (
    <div style={{ position: 'absolute', left: x, top: y + lift * s, width: 0, height: 0, opacity: c.op }}>
      <svg width={600} height={760} viewBox="-300 -720 600 760" style={{ position: 'absolute', left: -300 * s, top: -720 * s, width: 600 * s, height: 760 * s, overflow: 'visible', filter }}>{body}</svg>
      {reflect && <svg width={600} height={760} viewBox="-300 -720 600 760" style={{ position: 'absolute', left: -300 * s, top: -40 * s, width: 600 * s, height: 760 * s * 0.45, overflow: 'visible', transform: 'scaleY(-1)', transformOrigin: 'top', opacity: 0.13, filter: 'blur(4px)' }}>{body}</svg>}
    </div>
  );
};

// ---------- HUD ----------
const Hud = ({ x, y, label, value, t, when, fps, w = 300, accent = false, align = 'left' }) => {
  const s = pop(t, when, fps);
  if (!s) return null;
  return (
    <div style={{ position: 'absolute', left: align === 'left' ? x : undefined, right: align === 'right' ? x : undefined, top: y, width: w, transform: `scale(${0.7 + 0.3 * s})`, opacity: s, transformOrigin: align === 'left' ? 'left top' : 'right top' }}>
      <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: 6, color: 'rgba(220,200,255,0.75)', marginBottom: 8 }}>{label}</div>
      <div style={{ border: `2px solid ${accent ? PINK : 'rgba(190,150,255,0.7)'}`, background: accent ? 'rgba(255,79,200,0.18)' : 'rgba(110,70,200,0.22)', borderRadius: 14, padding: '14px 18px', fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: '#efe6ff', boxShadow: `0 0 24px ${accent ? PINK : VIOLET}55, inset 0 0 18px rgba(180,140,255,0.15)`, textAlign: 'center' }}>{value}</div>
    </div>
  );
};
const FootLabel = ({ x, y = FLOOR + 40, text, op = 1 }) => (
  <div style={{ position: 'absolute', left: x - 200, top: y, width: 400, textAlign: 'center', fontFamily: MONO, fontSize: 22, letterSpacing: 6, color: 'rgba(225,205,255,0.8)', opacity: op }}>{text}</div>
);

// ---------- mot géant ----------
const Caption = ({ v: v0, story, t }) => {
  const v = { ...v0, words: [...v0.words].sort((a, b) => a.start - b.start) };
  let cur = null;
  for (let i = 0; i < v.words.length; i++) {
    if (v.words[i].start <= t || i === 0) cur = i; else break;
  }
  if (cur == null || !v.words[cur]) return null;
  const w = v.words[cur];
  const startT = cur === 0 ? 0 : w.start;
  const k = interpolate(t - startT, [0, 0.09], [0, 1], clamp);
  const txt = w.w.toUpperCase().replace(/[.,!?;:]/g, '');
  const acc = isAccent(story, w.scene, w.w);
  const fs = Math.min(100, 1150 / Math.max(4, txt.length));
  const style = acc
    ? { background: `linear-gradient(180deg, ${PINK2} 0%, ${PINK} 55%, #c25bff 100%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: `drop-shadow(0 0 14px ${PINK}cc) drop-shadow(0 0 40px ${PINK}66)` }
    : { color: '#ffffff', filter: 'drop-shadow(0 0 12px rgba(200,160,255,0.8)) drop-shadow(0 4px 10px rgba(0,0,0,0.6))' };
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: CAP_Y - fs * 0.6, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 900, fontSize: fs, letterSpacing: 1, opacity: k, transform: `scale(${0.94 + 0.06 * k})` }}>
      <span style={{ ...style, filter: `${style.filter} blur(${(1 - k) * 6}px)` }}>{txt}</span>
    </div>
  );
};

// ---------- éléments ----------
const Brackets = ({ cx, cy, w, h, k }) => {
  const d = 70, off = (1 - k) * 80;
  const c = (sx, sy) => <path d={`M${sx * (w / 2 + off)} ${sy * (h / 2 + off) - sy * d} L${sx * (w / 2 + off)} ${sy * (h / 2 + off)} L${sx * (w / 2 + off) - sx * d} ${sy * (h / 2 + off)}`} stroke="#e8dbff" strokeWidth={6} fill="none" strokeLinecap="round" />;
  return (
    <svg style={{ position: 'absolute', left: cx - 600, top: cy - 600, overflow: 'visible', opacity: k, filter: `drop-shadow(0 0 10px ${VIOLET})` }} width={1200} height={1200} viewBox="-600 -600 1200 1200">
      {c(-1, -1)}{c(1, -1)}{c(-1, 1)}{c(1, 1)}
    </svg>
  );
};
const Label = ({ text, x, y, rot, t, when, fps }) => {
  if (t < when) return null;
  const k = spring({ frame: Math.round((t - when) * fps), fps, config: { damping: 14, stiffness: 400 } });
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${1.7 - 0.7 * k})`, opacity: Math.min(1, k * 1.5), border: `3px solid ${PINK}`, background: 'rgba(255,79,200,0.25)', borderRadius: 16, padding: '12px 30px', fontFamily: MONO, fontSize: 44, letterSpacing: 6, color: '#ffe3f6', textTransform: 'uppercase', boxShadow: `0 0 30px ${PINK}aa` }}>{text}</div>
  );
};
const Bubble = ({ x, y, text, t, when, fps, right = false, typed = false }) => {
  const s = pop(t, when, fps);
  if (!s) return null;
  const shown = typed ? text.slice(0, Math.max(0, Math.floor((t - when) * 18))) : text;
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `scale(${s})`, transformOrigin: right ? 'right bottom' : 'left bottom', background: 'linear-gradient(135deg, rgba(150,100,255,0.85), rgba(110,60,220,0.85))', border: '2px solid rgba(220,200,255,0.8)', borderRadius: 26, padding: '20px 30px', fontFamily: MONO, fontSize: 40, letterSpacing: 3, color: '#fff', boxShadow: `0 0 30px ${VIOLET}aa`, whiteSpace: 'nowrap' }}>
      {shown}{typed && Math.floor(t * 3) % 2 === 0 ? '▍' : ''}
    </div>
  );
};

// ---------- scènes ----------
// chaque scène reçoit { sc, v, story, t, fps, sign } ; les éléments apparaissent sur les mots
const ScanScene = ({ sc, v, t, fps, sign }) => {
  const kb = ease((t - at(v, sc, 'trust', 0.6)) / 0.35);
  const scanY = interpolate(t, [sc.start + 0.3, sc.start + 1.6], [FLOOR - 620, FLOOR], clamp);
  const pink = t >= at(v, sc, 'studying', 1.8);
  return (
    <>
      {[170, 330, 750, 910].map((x, i) => <Stick key={i} x={x} s={0.62} color="dim" pose={i % 2 ? 'idle' : 'open'} t={t} reflect={false} />)}
      <Stick x={540} s={0.95} color={pink ? 'pink' : 'white'} glyph={sign && sign.glyph} pose="idle" pose2="cross" k={ease((t - at(v, sc, 'studying', 1.8)) / 0.3)} t={t} />
      <Brackets cx={540} cy={FLOOR - 330} w={420} h={760} k={kb} />
      {t > sc.start + 0.3 && t < sc.start + 1.7 && <div style={{ position: 'absolute', left: 300, width: 480, top: scanY, height: 4, background: PINK2, boxShadow: `0 0 20px ${PINK}`, opacity: 0.85 }} />}
      <Hud x={70} y={260} label="PROFILE" value={t >= at(v, sc, 'studying', 1.8) ? 'STUDYING YOU' : '? ? ?'} t={t} when={sc.start + 0.35} fps={fps} w={360} accent={pink} />
      <FootLabel x={540} text={sign ? sign.name : ''} />
    </>
  );
};
const CrowdScanScene = ({ sc, v, t, fps, sign }) => {
  const xs = [150, 330, 750, 930];
  const sweep = interpolate(t, [sc.start + 0.2, at(v, sc, 'hello', 2.2)], [60, 1020], clamp);
  const n = xs.filter((x) => sweep > x).length;
  return (
    <>
      {xs.map((x, i) => (
        <React.Fragment key={i}>
          <Stick x={x} s={0.7} color={sweep > x ? 'ghost' : 'dim'} pose={i < 2 ? 'point' : 'pointL'} t={t} reflect={false} />
          {sweep > x && <div style={{ position: 'absolute', left: x - 60, top: FLOOR - 560, width: 120, textAlign: 'center', fontFamily: MONO, fontSize: 24, color: PINK2, letterSpacing: 3, textShadow: `0 0 10px ${PINK}` }}>READ ✓</div>}
        </React.Fragment>
      ))}
      <Stick x={540} s={0.9} color={t >= at(v, sc, 'room', 1) ? 'pink' : 'white'} glyph={sign && sign.glyph} pose="idle" t={t} />
      <div style={{ position: 'absolute', left: sweep - 3, top: FLOOR - 640, width: 6, height: 660, background: `linear-gradient(180deg, rgba(255,79,200,0), ${PINK2}, rgba(255,79,200,0))`, boxShadow: `0 0 30px ${PINK}`, opacity: sweep < 1015 ? 0.9 : 0 }} />
      <Hud x={70} y={260} label="SCANNING" value={`${n} / 4 PEOPLE`} t={t} when={sc.start + 0.15} fps={fps} w={380} />
      <Hud x={70} y={260} label="GREETING" value={t >= at(v, sc, 'hello', 2.2) ? '"HELLO"' : '—'} t={t} when={sc.start + 0.6} fps={fps} w={300} align="right" />
    </>
  );
};
const MemoryScene = ({ sc, v, t, fps, sign }) => {
  const tSmile = at(v, sc, 'smile', 0.3), tNod = at(v, sc, 'nod', 1.1), tEvery = at(v, sc, 'every', 2.5);
  const lines = 9;
  const filled = Math.floor(interpolate(t, [tSmile, tEvery + 0.4], [0, lines], clamp));
  const count = Math.floor(interpolate(t, [tSmile, tEvery + 0.6], [0, 1284], clamp));
  const nod = t > tNod && t < tNod + 0.6 ? Math.sin((t - tNod) * 18) * 8 : 0;
  const saved = t >= tEvery + 0.3;
  return (
    <>
      <Stick x={330} s={0.9} color={t >= tEvery ? 'pink' : 'white'} glyph={sign && sign.glyph} pose={{ ...POSES.idle, tilt: nod }} t={t} />
      <div style={{ position: 'absolute', left: 560, top: 560, width: 410, height: 520, borderRadius: 22, border: '2px solid rgba(200,170,255,0.7)', background: 'rgba(90,55,180,0.25)', boxShadow: `0 0 40px ${VIOLET}66`, transform: `scale(${pop(t, sc.start + 0.15, fps)})`, transformOrigin: 'left center' }}>
        <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: 5, color: 'rgba(230,210,255,0.85)', padding: '22px 26px 10px' }}>MEMORY.LOG</div>
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} style={{ marginLeft: 26, marginTop: 18, height: 14, borderRadius: 7, width: i < filled ? 160 + rnd(i) * 190 : 0, background: i === filled - 1 ? PINK2 : 'rgba(225,205,255,0.7)', boxShadow: i === filled - 1 ? `0 0 14px ${PINK}` : 'none' }} />
        ))}
        {saved && <div style={{ position: 'absolute', right: 20, bottom: 20, transform: `scale(${pop(t, tEvery + 0.3, fps)}) rotate(-6deg)`, border: `3px solid ${PINK}`, borderRadius: 12, padding: '6px 16px', fontFamily: MONO, fontSize: 30, color: PINK2, letterSpacing: 4, boxShadow: `0 0 20px ${PINK}` }}>SAVED ✓</div>}
      </div>
      <Hud x={70} y={260} label="WORDS SAVED" value={count.toLocaleString('en-US')} t={t} when={sc.start + 0.1} fps={fps} w={340} accent={saved} />
    </>
  );
};
const LabelsScene = ({ sc, v, t, fps, sign }) => {
  const labs = sc.labels || [];
  const spots = [[300, 470, -8], [790, 620, 7], [330, 860, 5]];
  return (
    <>
      {[120, 270, 810, 960].map((x, i) => <Stick key={i} x={x} s={0.66} color="dim" pose={i < 2 ? 'point' : 'pointL'} t={t} reflect={false} />)}
      <Stick x={540} s={0.9} color="white" glyph={sign && sign.glyph} pose="idle" pose2={{ ...POSES.idle, la: 20, ra: 20, tilt: 10 }} k={ease((t - sc.start) / 1.5)} t={t} />
      {labs.map((l, i) => <Label key={l} text={l} x={spots[i % 3][0]} y={spots[i % 3][1]} rot={spots[i % 3][2]} t={t} when={at(v, sc, l, 0.5 + i * 0.6)} fps={fps} />)}
    </>
  );
};
const FlashScene = ({ sc, v, t, fps, sign }) => {
  const tn = at(v, sc, 'not', 0.4);
  const k = ease((t - tn) / 0.18);
  const flash = interpolate(t - tn, [-0.02, 0.02, 0.16], [0, 0.8, 0], clamp);
  return (
    <>
      {t >= tn && Array.from({ length: 28 }).map((_, i) => {
        const a = (i / 28) * 360 + (t - tn) * 25;
        return <div key={i} style={{ position: 'absolute', left: 540, top: FLOOR - 420, width: 1400, height: 6 + (i % 3) * 4, background: `linear-gradient(90deg, ${i % 2 ? PINK2 : '#fff'}, rgba(255,255,255,0))`, transform: `rotate(${a}deg)`, transformOrigin: 'left center', opacity: 0.55 * interpolate(t - tn, [0, 0.2, 1.4], [0, 1, 0.25], clamp) }} />;
      })}
      {t >= tn && <Stick x={720} s={0.85} color="pink" pose="up" t={t} y={FLOOR - 30 * Math.max(0, Math.sin(Math.min(1, (t - tn) / 0.4) * Math.PI))} />}
      <Stick x={t >= tn ? 400 : 540} s={0.92} color="white" glyph={sign && sign.glyph} pose="idle" pose2="up" k={k} t={t} y={FLOOR - 50 * Math.max(0, Math.sin(Math.min(1, (t - tn) / 0.4) * Math.PI))} />
      <AbsoluteFill style={{ background: '#fff', opacity: flash }} />
    </>
  );
};
const LoudScene = ({ sc, v, t, fps, sign }) => {
  const te0 = at(v, sc, 'everything', 0.2), tl = after(sc.start, at(v, sc, 'louder', 1.8)), te = Math.min(te0, tl - 0.3);
  const level = Math.floor(interpolate(t, [te, tl + 0.1], [1, 10], clamp));
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => {
        const ph = ((t - te) * 1.4 + i / 5) % 1;
        if (t < te) return null;
        const r = 60 + ph * 520;
        return <div key={i} style={{ position: 'absolute', left: 540 - r, top: FLOOR - 380 - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `${4 + (t > tl ? 3 : 0)}px solid ${t > tl ? PINK : VIOLET}`, opacity: (1 - ph) * 0.7, boxShadow: `0 0 20px ${t > tl ? PINK : VIOLET}` }} />;
      })}
      <Stick x={540} s={0.95} color={t >= tl ? 'pink' : 'white'} glyph={sign && sign.glyph} pose="open" pose2="up" k={ease((t - tl) / 0.25)} t={t} />
      <div style={{ position: 'absolute', right: 70, top: 300, display: 'flex', alignItems: 'flex-end', gap: 8, height: 220 }}>
        {Array.from({ length: 10 }).map((_, i) => <div key={i} style={{ width: 22, height: 40 + i * 18, borderRadius: 6, background: i < level ? (i > 6 ? PINK : '#d9c6ff') : 'rgba(200,180,255,0.15)', boxShadow: i < level ? `0 0 12px ${i > 6 ? PINK : VIOLET}` : 'none' }} />)}
      </div>
      <Hud x={70} y={260} label="FEELINGS" value={`x${level}`} t={t} when={sc.start + 0.15} fps={fps} w={240} accent={level >= 10} />
    </>
  );
};
const WheelScene = ({ sc, v, t, fps, sign: sign0, signKey: key0 }) => {
  let sign = sign0, signKey = key0;
  const R = 380, cx = 540, cy = 840;
  const k = ease((t - sc.start) / 0.5);
  const free = !signKey;   // pas de signe unique : le surlignage tourne sur la roue
  if (free) { signKey = ORDER[Math.floor((t - sc.start) * 6) % 12]; sign = SIGNS[signKey]; }
  const idx = ORDER.indexOf(signKey);
  const rot = free ? (1 - k) * 60 + (t - sc.start) * 8 : -idx * 30 + (1 - k) * 60 + (t - sc.start) * 2;
  return (
    <>
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, opacity: k, filter: `drop-shadow(0 0 12px ${VIOLET})` }}>
        <circle cx={cx} cy={cy} r={R} stroke="rgba(210,185,255,0.55)" strokeWidth={3} fill="none" />
        <circle cx={cx} cy={cy} r={R - 70} stroke="rgba(210,185,255,0.25)" strokeWidth={2} fill="none" strokeDasharray="6 12" />
        {ORDER.map((key, i) => {
          const a = ((i * 30 + rot - 90) * Math.PI) / 180;
          const on = key === signKey;
          return <text key={key} x={cx + Math.cos(a) * (R - 35)} y={cy + Math.sin(a) * (R - 35)} textAnchor="middle" dominantBaseline="central" fontFamily={SYMBOL} fontSize={on ? 64 : 40} fill={on ? PINK2 : 'rgba(225,210,255,0.7)'} style={on ? { filter: `drop-shadow(0 0 10px ${PINK})` } : {}}>{G(SIGNS[key].glyph)}</text>;
        })}
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: cy - 90, textAlign: 'center', fontFamily: SYMBOL, fontSize: 150, color: PINK2, opacity: k, filter: `drop-shadow(0 0 20px ${PINK})` }}>{G(sign.glyph)}</div>
      <Bubble x={430} y={1080} text={sc.bubble || sign.dates} t={t} when={at(v, sc, 'comment', 0.6) + 0.1} fps={fps} typed />
      {t >= at(v, sc, 'comment', 0.6) && <div style={{ position: 'absolute', left: 360, top: 1092, width: 54, height: 54, borderRadius: '50%', background: 'linear-gradient(135deg, #ffb3ea, #9a6bff)', boxShadow: `0 0 16px ${PINK}`, transform: `scale(${pop(t, at(v, sc, 'comment', 0.6), fps)})` }} />}
    </>
  );
};
// constellations simplifiées (tracé continu), repère ~430 x 470
const CONST = {
  aries: [[0, 90], [150, 20], [270, 40], [330, 110]],
  taurus: [[0, 0], [140, 160], [220, 240], [300, 200], [430, 90], [300, 200], [260, 330], [180, 470]],
  gemini: [[0, 0], [40, 150], [70, 320], [90, 460], [150, 470], [190, 320], [200, 160], [180, 0]],
  cancer: [[200, 0], [200, 160], [60, 320], [200, 160], [340, 380]],
  leo: [[300, 0], [230, 20], [200, 100], [250, 170], [330, 180], [120, 260], [0, 330], [60, 200], [200, 100]],
  virgo: [[0, 0], [90, 90], [160, 200], [260, 230], [380, 300], [260, 230], [230, 380], [300, 470]],
  libra: [[200, 0], [60, 150], [340, 150], [200, 0], [60, 150], [40, 330], [340, 150], [360, 330]],
  scorpio: [[0, 0], [60, 40], [110, 100], [140, 200], [150, 310], [200, 420], [290, 470], [380, 450], [430, 380], [410, 320]],
  sagittarius: [[0, 300], [120, 220], [220, 160], [300, 60], [220, 160], [330, 250], [260, 380], [120, 220]],
  capricorn: [[0, 0], [120, 200], [260, 330], [380, 300], [430, 180], [300, 120], [0, 0]],
  aquarius: [[0, 100], [90, 40], [170, 110], [260, 50], [350, 120], [260, 250], [300, 420]],
  pisces: [[0, 0], [60, 140], [140, 300], [230, 440], [320, 300], [400, 250], [430, 320], [380, 380], [320, 300]],
};
const FinaleScene = ({ sc, v, t, fps, sign, signKey, story = {} }) => {
  const ws = wordsOf(v, sc.id);
  const nextTxt = story.next ? String(story.next).toUpperCase() : null;
  const tn = nextTxt ? (ws.some((w) => norm(w.w).startsWith('tomorrow')) ? at(v, sc, 'tomorrow') : sc.start + 0.3) : 0;
  const tf = at(v, sc, 'follow', 1.1), to = ws.some((w) => norm(w.w) === 'one') ? at(v, sc, 'one') : lastWord(v, sc);
  const z = interpolate(t, [sc.start, sc.end], [1, 0.82], clamp);
  const crowdN = Math.floor(interpolate(t, [sc.start, to], [6, 60], clamp));
  const clicked = t >= tf + 0.25;
  const cur = interpolate(t, [tf - 0.45, tf + 0.2], [0, 1], clamp);
  const stars = nextTxt ? [] : CONST[signKey] || (signKey ? Array.from({ length: 8 }).map((_, i) => [i * 55, Math.sin(i * 1.7) * 90 + i * 30]) : []);
  const drawn = interpolate(t, [to - 0.1, to + 0.9], [0, stars.length], clamp);
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: `540px ${FLOOR}px` }}>
        {Array.from({ length: crowdN }).map((_, i) => {
          const row = i % 3, x = 30 + ((i * 97 + rnd(i + 11) * 60) % 1020), s = 0.3 - row * 0.06;
          return <Stick key={i} x={x} y={FLOOR - 20 - row * 55} s={s} color={rnd(i) > 0.8 ? 'pink' : 'ghost'} pose={rnd(i + 4) > 0.6 ? 'up' : 'idle'} t={t} glow={false} reflect={false} />;
        })}
        <Stick x={600} s={0.85} color="pink" pose="idle" t={t} />
        <Stick x={470} s={0.9} color="white" glyph={sign && sign.glyph} pose="pointL" pose2="up" k={ease((t - to) / 0.3)} t={t} />
      </div>
      {t >= to - 0.1 && <div style={{ position: 'absolute', left: 520, top: 0, width: 40, height: FLOOR - 300, background: `linear-gradient(180deg, rgba(255,160,235,0), ${PINK2})`, filter: 'blur(6px)', opacity: interpolate(t - to, [-0.1, 0.2], [0, 0.85], clamp) }} />}
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, filter: `drop-shadow(0 0 10px ${PINK})` }}>
        {stars.map(([sx, sy], i) => {
          if (i >= drawn) return null;
          const P = (q) => [540 + (q[0] - 215) * 1.35, 150 + q[1] * 1.15];
          const [X, Y] = P([sx, sy]);
          const nx = stars[i + 1] && P(stars[i + 1]);
          return (
            <g key={i}>
              <circle cx={X} cy={Y} r={12} fill="#ffe6f8" />
              {nx && i + 1 < drawn && <line x1={X} y1={Y} x2={nx[0]} y2={nx[1]} stroke={PINK2} strokeWidth={4} opacity={0.85} />}
            </g>
          );
        })}
      </svg>
      {nextTxt && t >= tn - 0.05 && (() => {
        const k = pop(t, tn - 0.05, fps), glow = 0.75 + 0.25 * Math.sin((t - tn) * 6);
        return (
          <div style={{ position: 'absolute', left: 0, right: 0, top: 470, display: 'flex', justifyContent: 'center', opacity: k, transform: `scale(${0.6 + 0.4 * k})` }}>
            <div style={{ textAlign: 'center', padding: '24px 46px 28px', borderRadius: 34, border: `4px solid ${PINK}`, background: 'rgba(255,79,200,0.16)', boxShadow: `0 0 ${50 * glow}px ${PINK}aa, inset 0 0 30px rgba(255,120,220,0.2)` }}>
              <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 10, color: 'rgba(240,220,255,0.85)', marginBottom: 10 }}>TO BE CONTINUED</div>
              <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: nextTxt.length > 16 ? 50 : 60, letterSpacing: 2, whiteSpace: 'nowrap', color: '#fff', textShadow: `0 0 22px ${PINK}` }}>{nextTxt}</div>
            </div>
          </div>
        );
      })()}
      {/* bouton follow + curseur */}
      {t >= sc.start + 0.2 && (
        <div style={{ position: 'absolute', right: 70, top: 280, transform: `scale(${pop(t, sc.start + 0.2, fps) * (clicked ? 1 + 0.15 * Math.max(0, 1 - (t - tf - 0.25) * 5) : 1)})`, transformOrigin: 'right center', borderRadius: 40, padding: '18px 40px', fontFamily: MONO, fontSize: 36, letterSpacing: 5, color: clicked ? PINK2 : '#fff', background: clicked ? 'rgba(120,70,220,0.3)' : `linear-gradient(135deg, ${PINK}, #c25bff)`, border: `3px solid ${clicked ? PINK : 'rgba(255,220,250,0.9)'}`, boxShadow: `0 0 30px ${PINK}aa` }}>{clicked ? 'FOLLOWING ✓' : '+ FOLLOW'}</div>
      )}
      {cur > 0 && t < tf + 1.2 && (
        <svg width={70} height={80} viewBox="0 0 24 28" style={{ position: 'absolute', left: interpolate(cur, [0, 1], [1000, 860]), top: interpolate(cur, [0, 1], [760, 330]), filter: 'drop-shadow(0 0 8px #fff)', transform: `scale(${t > tf + 0.2 && t < tf + 0.35 ? 0.85 : 1})` }}>
          <path d="M2 1 L2 22 L8 17 L12 26 L16 24 L12 15 L20 15 Z" fill="#fff" stroke="#3a2370" strokeWidth={1.5} />
        </svg>
      )}
      {clicked && t < tf + 1.2 && Array.from({ length: 16 }).map((_, i) => {
        const a = (i / 16) * Math.PI * 2, d = (t - tf - 0.25) * 420;
        return <div key={i} style={{ position: 'absolute', left: 860 + Math.cos(a) * d, top: 320 + Math.sin(a) * d, width: 10, height: 10, borderRadius: '50%', background: PINK2, opacity: Math.max(0, 1 - (t - tf - 0.25) * 1.2), boxShadow: `0 0 10px ${PINK}` }} />;
      })}
    </>
  );
};
// ================= format « each sign » : 12 vignettes =================
const Chip = ({ sign, n, t, when, fps, pre = null, total = 12, color = PINK2 }) => {
  const s = pop(t, when, fps);
  if (!sign && !pre) return null;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 250, display: 'flex', justifyContent: 'center', opacity: s, transform: `translateY(${(1 - s) * -30}px)` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 22, border: '2px solid rgba(220,190,255,0.75)', background: 'rgba(110,70,200,0.28)', borderRadius: 60, padding: '14px 40px', boxShadow: `0 0 30px ${VIOLET}66` }}>
        {pre && <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 52, color, letterSpacing: 2, textShadow: `0 0 14px ${color}` }}>{pre}</span>}
        {sign && <span style={{ fontFamily: SYMBOL, fontSize: 64, color: PINK2, filter: `drop-shadow(0 0 10px ${PINK})` }}>{G(sign.glyph)}</span>}
        {sign && <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 52, color: '#fff', letterSpacing: 2 }}>{sign.name}</span>}
        {n != null && <span style={{ fontFamily: MONO, fontSize: 28, color: 'rgba(225,205,255,0.75)', letterSpacing: 4 }}>{total === 12 ? String(n).padStart(2, '0') : n}/{total}</span>}
      </div>
    </div>
  );
};
const Flames = ({ x, y, k, t }) => k <= 0 ? null : (
  <div style={{ position: 'absolute', left: x, top: y }}>
    {[[-50, 0.7], [0, 1], [50, 0.75]].map(([dx, sc], i) => {
      const f = 1 + Math.sin(t * 18 + i * 2) * 0.08;
      const h = 190 * sc * k * f, w = 110 * sc * k;
      return <div key={i} style={{ position: 'absolute', left: dx - w / 2, top: -h, width: w, height: h, borderRadius: '50% 50% 45% 45% / 65% 65% 35% 35%', background: `radial-gradient(60% 70% at 50% 75%, #fff 0%, ${PINK2} 30%, ${PINK} 60%, rgba(194,91,255,0) 100%)`, filter: `blur(3px) drop-shadow(0 0 20px ${PINK})`, transform: `skewX(${Math.sin(t * 9 + i) * 6}deg)` }} />;
    })}
  </div>
);
const Card = ({ x, y, w, h, children, s = 1, accent = false, rot = 0 }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 24, border: `2px solid ${accent ? PINK : 'rgba(200,170,255,0.75)'}`, background: accent ? 'rgba(255,79,200,0.16)' : 'rgba(90,55,180,0.28)', boxShadow: `0 0 36px ${accent ? PINK : VIOLET}66`, transform: `scale(${s}) rotate(${rot}deg)`, opacity: Math.min(1, s * 1.4), overflow: 'hidden' }}>{children}</div>
);
const Txt = ({ children, size = 34, color = '#f1e8ff', style = {} }) => <div style={{ fontFamily: MONO, fontSize: size, letterSpacing: 4, color, ...style }}>{children}</div>;
const Stamp = ({ text, x, y, t, when, fps, rot = -8 }) => {
  if (t < when) return null;
  const k = spring({ frame: Math.round((t - when) * fps), fps, config: { damping: 13, stiffness: 380 } });
  return <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${1.8 - 0.8 * k})`, opacity: Math.min(1, k * 1.6), border: `4px solid ${PINK}`, borderRadius: 14, padding: '8px 26px', fontFamily: DISPLAY, fontWeight: 900, fontSize: 52, color: PINK2, letterSpacing: 3, boxShadow: `0 0 30px ${PINK}`, textShadow: `0 0 12px ${PINK}`, whiteSpace: 'nowrap' }}>{text}</div>;
};
const Plane = ({ x, y, s = 1 }) => (
  <svg width={160 * s} height={160 * s} viewBox="-12 -12 24 24" style={{ position: 'absolute', left: x, top: y, filter: `drop-shadow(0 0 10px ${PINK})`, overflow: 'visible' }}>
    <path d="M-10 1 L10 -1 L11 0 L10 1 L-10 -1 Z M-2 0 L-6 -8 L-3 -8 L3 0 L-3 8 L-6 8 Z M-9 0 L-11 -4 L-9.5 -4 L-7 0 L-9.5 4 L-11 4 Z" fill="#fff" />
  </svg>
);

const Vignette = ({ sc, v, t, fps, sign, story }) => {
  const n = story.scenes.filter((s) => s.scene === 'vignette').findIndex((s) => s.id === sc.id) + 1;
  const [w0, w1] = sc.beats || [];
  const b0 = at(v, sc, w0, 0.6), b1 = after(b0, at(v, sc, w1, 1.6));
  const k0 = ease((t - b0) / 0.3), k1 = ease((t - b1) / 0.3);
  const hot = t >= b1;
  const say = (i, d) => (sc.say && sc.say[i]) || d;
  let hero = { x: 540, pose: 'idle', pose2: null, k: 0, color: hot ? 'pink' : 'white', walk: 0, y: FLOOR };
  let extra = null;
  switch (sc.prop) {
    case 'fire': {
      const fk = t < b1 ? k0 : Math.max(0, 1 - (t - b1) / 0.35);
      const anger = Math.round(t < b1 ? 100 * k0 : 100 * Math.max(0, 1 - (t - b1) / 0.5));
      hero = { ...hero, pose: 'idle', pose2: 'up', k: t < b1 ? k0 : 1 - k1, color: t < b1 && k0 > 0.5 ? 'pink' : 'white' };
      extra = (<>
        <Flames x={540} y={FLOOR - 560} k={fk} t={t} />
        {t > b1 && t < b1 + 1.2 && [0, 1, 2].map((i) => <div key={i} style={{ position: 'absolute', left: 500 + i * 30, top: FLOOR - 620 - (t - b1) * 160 - i * 30, width: 50, height: 50, borderRadius: '50%', background: 'rgba(220,210,255,0.35)', filter: 'blur(8px)', opacity: Math.max(0, 1 - (t - b1)) }} />)}
        <Hud x={70} y={420} label="ANGER" value={`${anger}%`} t={t} when={b0} fps={fps} w={230} accent={anger > 50} align="right" />
        <Hud x={70} y={420} label="TIMER" value={`0${Math.min(5, Math.floor(Math.max(0, t - b0) * 3))}:00`} t={t} when={b0 + 0.2} fps={fps} w={230} />
      </>);
      break;
    }
    case 'mute': {
      hero = { ...hero, pose: 'idle', pose2: 'cross', k: k1 };
      extra = (<>
        <svg width={170} height={170} viewBox="0 0 24 24" style={{ position: 'absolute', left: 700, top: 560, transform: `scale(${pop(t, b0, fps)})`, filter: `drop-shadow(0 0 12px ${VIOLET})` }}>
          <path d="M3 9 H7 L12 5 V19 L7 15 H3 Z" fill="none" stroke="#efe6ff" strokeWidth={1.4} strokeLinejoin="round" />
          <path d="M16 9 L21 15 M21 9 L16 15" stroke={PINK2} strokeWidth={1.8} strokeLinecap="round" />
        </svg>
        <Stamp text={say(0, "TOPIC CLOSED")} x={540} y={560} t={t} when={b1} fps={fps} rot={-6} />
        <Hud x={70} y={420} label="VOLUME" value="0" t={t} when={b0} fps={fps} w={200} />
      </>);
      break;
    }
    case 'night': {
      const dark = interpolate(t, [b1 - 0.1, b1 + 0.3], [0, 0.55], clamp);
      hero = { ...hero, pose: t < b1 ? 'open' : 'think', color: t < b1 ? 'white' : 'pink' };
      extra = (<>
        {t >= b0 && t < b1 && <Bubble x={600} y={560} text={say(0, "HAHA!")} t={t} when={b0} fps={fps} />}
        <AbsoluteFill style={{ background: '#03010a', opacity: dark }} />
        {t >= b1 && (<>
          <div style={{ position: 'absolute', left: 120, top: 520, width: 200, height: 240, border: '3px solid rgba(210,185,255,0.6)', borderRadius: 10, opacity: k1 }}>
            <div style={{ position: 'absolute', left: 98, top: 0, bottom: 0, width: 3, background: 'rgba(210,185,255,0.5)' }} />
            <div style={{ position: 'absolute', left: 120, top: 40, width: 60, height: 60, borderRadius: '50%', boxShadow: `inset -16px 6px 0 0 #f4e6ff`, filter: 'drop-shadow(0 0 10px #fff)' }} />
          </div>
          {Array.from({ length: 6 }).map((_, i) => {
            const st = b1 + 0.1 + i * 0.12;
            if (t < st) return null;
            const a = (i / 6) * Math.PI * 1.2 - Math.PI * 1.1;
            return <div key={i} style={{ position: 'absolute', left: 540 + Math.cos(a) * 230 - 20, top: FLOOR - 640 + Math.sin(a) * 150, fontFamily: DISPLAY, fontWeight: 900, fontSize: 56, color: i % 2 ? PINK2 : '#e9dcff', transform: `scale(${pop(t, st, fps)})`, textShadow: `0 0 14px ${PINK}` }}>?</div>;
          })}
        </>)}
        <Hud x={70} y={420} label="TIME" value={t >= b1 ? '3:00 AM' : '9:41 PM'} t={t} when={sc.start + 0.1} fps={fps} w={250} accent={t >= b1} align="right" />
      </>);
      break;
    }
    case 'rain': {
      const rk = ease((t - b0) / 0.4);
      hero = { ...hero, pose: 'idle', pose2: { ...POSES.idle, tilt: -12, la: 30, ra: 30 }, k: k0 };
      extra = (<>
        <div style={{ position: 'absolute', left: 380, top: FLOOR - 720, width: 320, height: 120, opacity: rk }}>
          {[[0, 40, 120], [80, 0, 150], [180, 30, 130]].map(([dx, dy, d], i) => <div key={i} style={{ position: 'absolute', left: dx, top: dy, width: d, height: d * 0.8, borderRadius: '50%', background: 'rgba(200,180,255,0.75)', filter: `blur(2px) drop-shadow(0 0 14px ${VIOLET})` }} />)}
        </div>
        {t >= b0 && Array.from({ length: 18 }).map((_, i) => {
          const yy = ((t - b0) * 900 + rnd(i) * 500) % 520;
          return <div key={i} style={{ position: 'absolute', left: 410 + rnd(i + 3) * 260, top: FLOOR - 600 + yy, width: 4, height: 38, borderRadius: 2, background: '#d8c8ff', opacity: 0.7 }} />;
        })}
        <Card x={640} y={430} w={360} h={150} s={pop(t, b1, fps)} accent>
          <Txt size={22} color="rgba(255,220,245,0.8)" style={{ padding: '16px 20px 6px' }}>NEW MESSAGE</Txt>
          <Txt size={34} style={{ padding: '0 20px' }}>{say(0, 'did you eat?')}</Txt>
        </Card>
      </>);
      break;
    }
    case 'fine': {
      const shake = t > b1 && t < b1 + 0.3 ? Math.sin((t - b1) * 90) * 10 : 0;
      hero = { ...hero, pose: 'open', color: hot ? 'pink' : 'white' };
      extra = (<>
        <div style={{ position: 'absolute', left: 590 + shake, top: 520, transform: `scale(${pop(t, b0, fps)})`, transformOrigin: 'left bottom' }}>
          <Card x={0} y={0} w={400} h={130} accent={hot}><Txt size={44} style={{ padding: '36px 28px', whiteSpace: 'nowrap' }}>{say(0, "I'M FINE :)")}</Txt></Card>
        </div>
        {hot && (
          <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, filter: `drop-shadow(0 0 10px ${PINK})` }}>
            <path d={`M520 ${FLOOR - 560} L555 ${FLOOR - 480} L525 ${FLOOR - 420} L565 ${FLOOR - 330} L540 ${FLOOR - 250}`} stroke="#fff" strokeWidth={6} fill="none" strokeDasharray="600" strokeDashoffset={600 * (1 - k1)} strokeLinecap="round" />
            <path d={`M640 535 L690 600 L670 640`} stroke="#fff" strokeWidth={5} fill="none" strokeDasharray="200" strokeDashoffset={200 * (1 - k1)} />
          </svg>
        )}
      </>);
      break;
    }
    case 'list': {
      const lines = 7, filled = Math.floor(interpolate(t, [b0, b1 + 0.2], [0, lines], clamp));
      hero = { ...hero, x: 360, pose: 'point', color: hot ? 'pink' : 'white' };
      extra = (<>
        <Card x={600} y={480} w={380} h={560} s={pop(t, sc.start + 0.15, fps)}>
          <Txt size={24} color="rgba(230,210,255,0.85)" style={{ padding: '22px 24px 8px' }}>{say(0, 'THINGS YOU DID')}</Txt>
          {Array.from({ length: lines }).map((_, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '16px 24px 0', opacity: i < filled ? 1 : 0 }}>
              <span style={{ fontFamily: MONO, fontSize: 32, color: PINK2 }}>✗</span>
              <div style={{ height: 12, borderRadius: 6, width: 140 + rnd(i + 20) * 150, background: 'rgba(225,205,255,0.7)' }} />
            </div>
          ))}
        </Card>
        <Hud x={70} y={420} label="MISTAKES" value={String(filled * 3 + (hot ? 2 : 0))} t={t} when={b0} fps={fps} w={240} accent={hot} />
      </>);
      break;
    }
    case 'balance': {
      const wob = t < b1 ? Math.sin((t - sc.start) * 7) * 14 * Math.max(0.2, 1 - (t - sc.start) / 2.2) : 0;
      const L = 760, py = FLOOR - 60;
      hero = { ...hero, pose: 'open', color: hot ? 'pink' : 'white', y: py - 14 };
      extra = (<>
        <div style={{ position: 'absolute', left: 540 - L / 2, top: py - 8, width: L, height: 14, borderRadius: 7, background: '#e9dcff', boxShadow: `0 0 20px ${hot ? PINK : VIOLET}`, transform: `rotate(${wob}deg)` }} />
        <svg width={160} height={110} style={{ position: 'absolute', left: 460, top: py + 4 }}><path d="M80 4 L20 100 L140 100 Z" fill="none" stroke="#cdb8ff" strokeWidth={6} strokeLinejoin="round" /></svg>
        <Hud x={70} y={420} label="PEACE" value={hot ? '100%' : `${Math.round(60 + 30 * k0)}%`} t={t} when={b0} fps={fps} w={230} accent={hot} align="right" />
        <Hud x={70} y={420} label="OWN FEELINGS" value={hot ? 'IGNORED' : '...'} t={t} when={b0 + 0.2} fps={fps} w={300} />
      </>);
      break;
    }
    case 'eye': {
      const blink = t > b0 && t < b0 + 0.2 ? 0.1 : 1;
      hero = { ...hero, pose: 'idle', pose2: 'cross', k: k0 };
      extra = (<>
        <svg width={360} height={200} viewBox="-90 -50 180 100" style={{ position: 'absolute', left: 360, top: 400, transform: `scale(${pop(t, sc.start + 0.1, fps)})`, filter: `drop-shadow(0 0 14px ${hot ? PINK : VIOLET})` }}>
          <path d="M-80 0 Q0 -60 80 0 Q0 60 -80 0 Z" fill="none" stroke="#efe6ff" strokeWidth={4} transform={`scale(1 ${blink})`} />
          {blink > 0.5 && <circle cx={0} cy={0} r={24} fill={hot ? PINK : '#efe6ff'} />}
          {blink > 0.5 && <circle cx={0} cy={0} r={10} fill="#140826" />}
        </svg>
        <Stamp text={say(0, "SAVED FOREVER")} x={540} y={680} t={t} when={b1 + 0.1} fps={fps} />
        <Hud x={70} y={420} label="WORDS SAID" value="0" t={t} when={b0} fps={fps} w={220} />
      </>);
      break;
    }
    case 'trip': {
      const px = interpolate(t, [b0 - 0.1, b0 + 1.1], [-200, 1150], clamp);
      const gone = ease((t - b1) / 0.7);
      hero = { ...hero, x: 540 + gone * 500, walk: t > b1 ? (t - b1) * 14 : 0, color: 'white' };
      extra = (<>
        {t > b0 - 0.1 && t < b0 + 1.2 && <Plane x={px} y={430 - (px / 1150) * 120} />}
        <Card x={90} y={560} w={340} h={180} s={pop(t, b0 + 0.2, fps)} accent rot={-4}>
          <Txt size={22} color="rgba(255,220,245,0.8)" style={{ padding: '18px 22px 6px' }}>BOARDING PASS</Txt>
          <Txt size={40} style={{ padding: '4px 22px' }}>{say(0, 'ONE WAY')} ✈︎</Txt>
          <Txt size={22} color="rgba(255,220,245,0.7)" style={{ padding: '6px 22px' }}>RETURN: ???</Txt>
        </Card>
      </>);
      if (gone > 0) hero.color = gone > 0.6 ? 'ghost' : 'white';
      break;
    }
    case 'work': {
      const lvl = interpolate(t, [b0, b1 + 0.3], [0.1, 1], clamp);
      hero = { ...hero, x: 330, pose: 'point', color: hot ? 'pink' : 'white' };
      extra = (<>
        <Card x={560} y={560} w={420} h={300} s={pop(t, sc.start + 0.1, fps)}>
          <div style={{ position: 'absolute', left: 30, right: 30, bottom: 30, top: 70, display: 'flex', alignItems: 'flex-end', gap: 16 }}>
            {[0.25, 0.4, 0.55, 0.75, 1].map((h0, i) => <div key={i} style={{ flex: 1, height: `${h0 * lvl * 100}%`, borderRadius: 6, background: i === 4 && hot ? PINK : '#d9c6ff', boxShadow: `0 0 12px ${i === 4 && hot ? PINK : VIOLET}` }} />)}
          </div>
          <Txt size={22} color="rgba(230,210,255,0.85)" style={{ padding: '20px 26px' }}>PRODUCTIVITY</Txt>
        </Card>
        <div style={{ position: 'absolute', left: 560, top: 880, width: 420, height: 14, borderRadius: 7, background: '#cdb8ff', opacity: pop(t, sc.start + 0.1, fps) }} />
        <Hud x={70} y={420} label="HOURS" value={`${Math.round(8 + 8 * lvl)}H/DAY`} t={t} when={b0} fps={fps} w={260} accent={hot} />
        <Stamp text={say(0, "+200%")} x={770} y={520} t={t} when={b1 + 0.1} fps={fps} rot={6} />
      </>);
      break;
    }
    case 'block': {
      const cur = interpolate(t, [b0 - 0.5, b0], [0, 1], clamp);
      const blocked = t >= b0;
      hero = { ...hero, x: 330, pose: 'point', color: blocked ? 'pink' : 'white' };
      extra = (<>
        <Card x={570} y={500} w={400} h={420} s={pop(t, sc.start + 0.1, fps)} accent={blocked}>
          <div style={{ width: 120, height: 120, borderRadius: '50%', margin: '40px auto 18px', background: blocked ? 'rgba(255,79,200,0.35)' : 'linear-gradient(135deg, #cdb8ff, #8a6bff)', opacity: blocked ? 0.5 : 1 }} />
          <Txt size={36} style={{ textAlign: 'center', opacity: blocked ? 0.4 : 1 }}>@you</Txt>
          <div style={{ margin: '28px auto 0', width: 240, textAlign: 'center', borderRadius: 30, padding: '12px 0', fontFamily: MONO, fontSize: 32, letterSpacing: 5, color: '#fff', background: blocked ? PINK : 'rgba(255,79,200,0.25)', border: `2px solid ${PINK}`, transform: `scale(${t > b0 && t < b0 + 0.15 ? 0.9 : 1})` }}>{blocked ? 'BLOCKED' : 'BLOCK'}</div>
        </Card>
        {cur > 0 && t < b0 + 0.6 && (
          <svg width={70} height={80} viewBox="0 0 24 28" style={{ position: 'absolute', left: interpolate(cur, [0, 1], [1000, 780]), top: interpolate(cur, [0, 1], [1100, 820]), filter: 'drop-shadow(0 0 8px #fff)' }}>
            <path d="M2 1 L2 22 L8 17 L12 26 L16 24 L12 15 L20 15 Z" fill="#fff" stroke="#3a2370" strokeWidth={1.5} />
          </svg>
        )}
        <Hud x={70} y={420} label="REASON" value={t >= b1 ? say(0, 'NONE') : '...'} t={t} when={b0 + 0.3} fps={fps} w={240} accent={t >= b1} />
      </>);
      break;
    }
    case 'playlist': {
      const tracks = sc.say && sc.say.length >= 3 ? sc.say : ['sad song #1', 'u never knew', 'why tho', '3am again', 'about you'];
      const shown = Math.floor(interpolate(t, [b0, b1 + 0.4], [0, tracks.length], clamp));
      hero = { ...hero, x: 330, pose: { ...POSES.idle, tilt: -10, ra: 40 }, color: hot ? 'pink' : 'white' };
      extra = (<>
        <Card x={570} y={470} w={400} h={560} s={pop(t, sc.start + 0.1, fps)} accent={hot}>
          <div style={{ width: 150, height: 150, margin: '30px 30px 14px', borderRadius: 14, background: 'linear-gradient(135deg, #ff9de6, #6b3fd8)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 80, color: '#fff' }}>♥</div>
          <Txt size={24} color="rgba(255,225,245,0.85)" style={{ padding: '0 30px 8px' }}>PLAYLIST · 2H 47MIN</Txt>
          {tracks.map((tr, i) => <Txt key={i} size={26} style={{ padding: '10px 30px 0', opacity: i < shown ? 1 : 0 }}>{i + 1}. {tr}</Txt>)}
        </Card>
        {t >= b0 && Array.from({ length: 5 }).map((_, i) => {
          const ph = ((t - b0) * 0.6 + i / 5) % 1;
          return <div key={i} style={{ position: 'absolute', left: 280 + i * 40 + Math.sin(ph * 6) * 20, top: FLOOR - 560 - ph * 300, fontSize: 52, color: i % 2 ? PINK2 : '#e9dcff', opacity: 1 - ph, textShadow: `0 0 12px ${PINK}` }}>{i % 2 ? '♪' : '♫'}</div>;
        })}
      </>);
      break;
    }
    case 'phone': {
      hero = { ...hero, x: 330, pose: { ...POSES.point, ra: 60, rb: 40 }, color: hot ? 'pink' : 'white' };
      extra = (<>
        <Card x={560} y={430} w={420} h={600} s={pop(t, sc.start + 0.1, fps)}>
          <Txt size={22} color="rgba(230,210,255,0.8)" style={{ padding: '22px 26px 6px', textAlign: 'center' }}>{say(2, 'MESSAGES')}</Txt>
          {t >= b0 && <div style={{ margin: '30px 0 0 24px', maxWidth: 300, display: 'inline-block', padding: '16px 22px', borderRadius: 22, background: 'rgba(225,210,255,0.22)', fontFamily: MONO, fontSize: 30, color: '#fff', transform: `scale(${pop(t, b0, fps)})`, transformOrigin: 'left' }}>{say(0, 'hey')}</div>}
          {t >= b1 && <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '26px 24px 0' }}><div style={{ maxWidth: 300, padding: '16px 22px', borderRadius: 22, background: `linear-gradient(135deg, ${PINK}, #c25bff)`, fontFamily: MONO, fontSize: 30, color: '#fff', transform: `scale(${pop(t, b1, fps)})`, transformOrigin: 'right' }}>{say(1, 'seen')}</div></div>}
        </Card>
      </>);
      break;
    }
    case 'heart': {
      const g = ease((t - b0) / 0.4), beat = t > b1 ? 1 + Math.abs(Math.sin((t - b1) * 7)) * 0.12 : 1;
      hero = { ...hero, pose: 'idle', pose2: 'open', k: k0, color: hot ? 'pink' : 'white' };
      extra = (<>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 380, textAlign: 'center', fontSize: 240, lineHeight: '240px', color: hot ? PINK : '#e9dcff', transform: `scale(${g * beat})`, textShadow: `0 0 40px ${hot ? PINK : VIOLET}` }}>{G('♥')}</div>
        <Hud x={70} y={420} label={say(0, 'LOVE')} value={`${Math.round(40 + 60 * k1)}%`} t={t} when={b0} fps={fps} w={220} accent={hot} align="right" />
      </>);
      break;
    }
    case 'door': {
      const go = ease((t - b1) / 0.8);
      hero = { ...hero, x: 420 + go * 420, walk: t > b1 ? (t - b1) * 14 : 0, color: go > 0.7 ? 'ghost' : hot ? 'pink' : 'white' };
      extra = (<>
        <div style={{ position: 'absolute', left: 760, top: FLOOR - 560, width: 220, height: 560, border: '5px solid #e9dcff', borderBottom: 'none', borderRadius: '10px 10px 0 0', boxShadow: `0 0 24px ${VIOLET}`, opacity: pop(t, sc.start + 0.1, fps), background: `rgba(255,200,240,${0.25 * go})` }} />
        <Hud x={70} y={420} label={say(0, 'STATUS')} value={t >= b1 + 0.6 ? say(1, 'GONE') : say(2, 'HERE')} t={t} when={b0} fps={fps} w={240} accent={t >= b1 + 0.6} />
      </>);
      break;
    }
    default: break;
  }
  const variant = story.variant || 'portrait';
  return (
    <>
      {sc.reveal && t < sc.start + 0.9 && Array.from({ length: 22 }).map((_, i) => <div key={'r' + i} style={{ position: 'absolute', left: 540, top: FLOOR - 400, width: 1400, height: 6 + (i % 3) * 4, background: `linear-gradient(90deg, ${i % 2 ? PINK2 : '#fff'}, rgba(255,255,255,0))`, transform: `rotate(${(i / 22) * 360 + (t - sc.start) * 30}deg)`, transformOrigin: 'left center', opacity: 0.5 * Math.max(0, 1 - (t - sc.start) / 0.9) }} />)}
      {extra}
      {sc.reveal && <AbsoluteFill style={{ background: '#fff', opacity: interpolate(t - sc.start, [0, 0.03, 0.18], [0, 0.75, 0], clamp) }} />}
      <Stick x={hero.x} y={hero.y} s={0.88} color={hero.color} glyph={sign && sign.glyph} pose={hero.pose} pose2={hero.pose2} k={hero.k} walk={hero.walk} t={t} />
      {variant === 'each-sign' && <Chip sign={sign} n={n} t={t} when={sc.start + 0.02} fps={fps} />}
      {variant === 'horoscope' && <Chip sign={sign} n={n} total={story.scenes.filter((x) => x.scene === 'vignette').length} t={t} when={sc.start + 0.02} fps={fps} />}
      {variant === 'flags' && sc.flag && <Chip sign={null} pre={sc.flag === 'green' ? 'GREEN FLAG' : 'RED FLAG'} color={sc.flag === 'green' ? GREEN : RED} t={t} when={sc.start + 0.02} fps={fps} />}
      {variant === 'flags' && sc.flag && <Flag x={40} s={0.7} color={sc.flag === 'green' ? GREEN : RED} t={t} k={pop(t, sc.start + 0.1, fps)} />}
      {variant === 'month' && story.month && <Chip sign={null} pre={`${story.month.toUpperCase()} BABIES`} t={t} when={sc.start + 0.02} fps={fps} />}
      {sc.tag && <div style={{ position: 'absolute', left: 0, right: 0, top: 392, textAlign: 'center', transform: `scale(${pop(t, sc.start + 0.2, fps)})` }}><span style={{ fontFamily: MONO, fontSize: 36, letterSpacing: 6, color: '#fff', padding: '10px 24px', borderRadius: 12, background: 'rgba(255,79,200,0.22)', border: `2px solid ${PINK}`, boxShadow: `0 0 24px ${PINK}88` }}>{sc.tag}</span></div>}
      {variant === 'ranking' && sc.rank && <Chip sign={sign} n={null} pre={`Nº${sc.rank}`} t={t} when={sc.start + 0.02} fps={fps} />}
      {variant === 'pov' && <Chip sign={sign} n={null} pre="POV" t={t} when={sc.start + 0.02} fps={fps} />}
    </>
  );
};

// ---------- intro classement : 3 podiums ----------
const PodiumIntro = ({ sc, v, t, fps }) => {
  const order = [[2, 290, 300], [1, 540, 420], [3, 790, 220]];
  return (
    <>
      {order.map(([rk, x, h], i) => {
        const st = sc.start + 0.15 + i * 0.25;
        const k = ease((t - st) / 0.35);
        return (
          <React.Fragment key={rk}>
            <div style={{ position: 'absolute', left: x - 110, top: FLOOR - h * k, width: 220, height: h * k + 10, border: `4px solid ${rk === 1 ? PINK : '#e9dcff'}`, borderBottom: 'none', borderRadius: '14px 14px 0 0', background: rk === 1 ? 'rgba(255,79,200,0.15)' : 'rgba(150,110,255,0.15)', boxShadow: `0 0 30px ${rk === 1 ? PINK : VIOLET}88` }}>
              <div style={{ textAlign: 'center', marginTop: 20, fontFamily: DISPLAY, fontWeight: 900, fontSize: 80, color: rk === 1 ? PINK2 : '#fff', opacity: k }}>{rk}</div>
            </div>
            <div style={{ position: 'absolute', left: x - 60, top: FLOOR - h - 190, width: 120, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 900, fontSize: 120, color: '#e9dcff', opacity: k * (0.6 + 0.4 * Math.abs(Math.sin(t * 3 + i))), textShadow: `0 0 24px ${VIOLET}` }}>?</div>
          </React.Fragment>
        );
      })}
      <Hud x={70} y={260} label="TOP" value="3 SIGNS" t={t} when={sc.start + 0.1} fps={fps} w={240} />
    </>
  );
};
// ---------- intro POV : toi + le signe ----------
const PovIntro = ({ sc, v, t, fps, sign }) => {
  const k = ease((t - sc.start - 0.3) / 0.4);
  const tk = at(v, sc, (sc.beats || [])[0], 0.9);
  return (
    <>
      <Stick x={340} s={0.82} color="pink" pose="idle" pose2="pointL" k={0} t={t} />
      <Stick x={740} s={0.88} color="white" glyph={sign && sign.glyph} pose="idle" pose2="open" k={k} t={t} />
      <FootLabel x={340} text="YOU" />
      <FootLabel x={740} text={sign ? sign.name : ''} />
      {t >= tk && <div style={{ position: 'absolute', left: 0, right: 0, top: FLOOR - 640, textAlign: 'center', fontSize: 130, color: PINK, transform: `scale(${pop(t, tk, fps) * (1 + Math.abs(Math.sin((t - tk) * 6)) * 0.08)})`, textShadow: `0 0 30px ${PINK}` }}>{G('♥')}</div>}
      <Chip sign={sign} n={null} pre="POV" t={t} when={sc.start + 0.05} fps={fps} />
    </>
  );
};
const Intro12 = ({ sc, v, t, fps }) => {
  const th = at(v, sc, 'hurt', 1.4);
  const cx = 540, cy = FLOOR - 380;
  const split = ease((t - th - 0.15) / 0.4);
  return (
    <>
      {ORDER.map((key, i) => {
        const st = sc.start + 0.1 + i * ((th - sc.start - 0.1) / 12);
        if (t < st) return null;
        const a = ((i * 30 - 90) * Math.PI) / 180, R = 360;
        return <div key={key} style={{ position: 'absolute', left: cx + Math.cos(a) * R - 40, top: cy + Math.sin(a) * R - 40, width: 80, textAlign: 'center', fontFamily: SYMBOL, fontSize: 64, color: t >= th ? PINK2 : '#e9dcff', transform: `scale(${pop(t, st, fps)})`, filter: `drop-shadow(0 0 10px ${t >= th ? PINK : VIOLET})` }}>{G(SIGNS[key].glyph)}</div>;
      })}
      <Stick x={cx} s={0.8} color={t >= th ? 'pink' : 'white'} pose="idle" pose2={{ ...POSES.idle, tilt: -10, la: 25, ra: 25 }} k={ease((t - th) / 0.3)} t={t} />
      {t >= th && [-1, 1].map((d) => (
        <div key={d} style={{ position: 'absolute', left: cx - 70 + d * split * 50, top: cy - 330, width: 140, height: 140, overflow: 'hidden', clipPath: d < 0 ? 'polygon(0 0, 52% 0, 44% 40%, 56% 60%, 46% 100%, 0 100%)' : 'polygon(52% 0, 100% 0, 100% 100%, 46% 100%, 56% 60%, 44% 40%)', transform: `rotate(${d * split * 14}deg) scale(${pop(t, th, fps)})` }}>
          <div style={{ fontSize: 140, lineHeight: '140px', textAlign: 'center', color: PINK, textShadow: `0 0 30px ${PINK}` }}>♥</div>
        </div>
      ))}
      <Hud x={70} y={260} label="SIGNS" value="12 / 12" t={t} when={sc.start + 0.1} fps={fps} w={240} />
    </>
  );
};

// ---------- drapeau qui flotte (red / green flag) ----------
const Flag = ({ x, y = FLOOR, color, t, k = 1, s = 1 }) => {
  const wave = (i) => Math.sin(t * 6 + i) * 10;
  return (
    <svg width={260 * s} height={520 * s} viewBox="0 0 260 520" style={{ position: 'absolute', left: x - 20 * s, top: y - 520 * s, overflow: 'visible', opacity: k, transform: `scale(${0.7 + 0.3 * k})`, transformOrigin: 'bottom left', filter: `drop-shadow(0 0 14px ${color})` }}>
      <line x1={20} y1={0} x2={20} y2={520} stroke="#efe6ff" strokeWidth={10} strokeLinecap="round" />
      <path d={`M24 10 C 80 ${-10 + wave(0)}, 150 ${40 + wave(1)}, 230 ${20 + wave(2)} L 230 ${150 + wave(2)} C 150 ${170 + wave(1)}, 80 ${120 + wave(0)}, 24 140 Z`} fill={color} opacity={0.9} />
    </svg>
  );
};
// ---------- intro horoscope : la vraie lune du jour ----------
const SkyIntro = ({ sc, t, fps, story }) => {
  const k = ease((t - sc.start) / 0.5);
  const phase = story.moon_phase ?? 0.5; // 0 = nouvelle lune, 0.5 = pleine, 1 = nouvelle
  const lit = Math.cos(phase * 2 * Math.PI); // 1 nouvelle, -1 pleine
  return (
    <>
      <div style={{ position: 'absolute', left: 540 - 190, top: 430, width: 380, height: 380, borderRadius: '50%', background: 'radial-gradient(circle at 40% 35%, #fff, #f0e2ff 55%, #cdb6ff)', boxShadow: `0 0 80px ${VIOLET}, 0 0 160px ${PINK}55`, opacity: k, transform: `scale(${0.8 + 0.2 * k})`, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 0, height: '100%', width: '100%', left: phase < 0.5 ? `${-100 * (1 - lit) / 2}%` : `${100 * (1 - lit) / 2}%`, borderRadius: '50%', background: '#120726', opacity: 0.92 }} />
      </div>
      {Array.from({ length: 30 }).map((_, i) => <div key={i} style={{ position: 'absolute', left: rnd(i + 200) * W, top: 200 + rnd(i + 300) * 800, width: 5, height: 5, borderRadius: '50%', background: '#fff', opacity: (0.3 + 0.7 * Math.abs(Math.sin(t * 2 + i))) * k }} />)}
      <Stick x={540} s={0.6} color="white" pose="idle" pose2="up" k={ease((t - sc.start - 0.8) / 0.4)} t={t} />
      <Hud x={70} y={260} label="TODAY" value={story.date || ''} t={t} when={sc.start + 0.15} fps={fps} w={340} />
      <Hud x={70} y={260} label="SKY" value={story.sky || ''} t={t} when={sc.start + 0.4} fps={fps} w={400} accent align="right" />
    </>
  );
};
// ---------- machine à sous : faux n°1, « change of mind », vrai n°1 ----------
const SlotScene = ({ sc, v, t, fps }) => {
  const real = ORDER.indexOf(sc.sign), fake = ORDER.indexOf(sc.fake);
  const T1 = at(v, sc, SIGNS[sc.fake].name.toLowerCase(), 1.2), T2 = at(v, sc, SIGNS[sc.sign].name.toLowerCase(), 3.2);
  const tc = at(v, sc, 'change', 1.9);
  const p1 = ease((t - sc.start) / Math.max(0.3, T1 - sc.start));
  let pos = fake - 24 * (1 - p1); // 24 cases défilent avant la cible
  if (t > tc) {
    const p2 = ease((t - tc) / Math.max(0.3, T2 - tc));
    pos = fake + ((real - fake + 36) % 12 + 24) * p2;
  }
  const CELL = 230, cx = 540, cy = 700;
  const stopped = t >= T2 + 0.05;
  const cells = [];
  for (let d = -2; d <= 2; d++) {
    const i = Math.floor(pos) + d;
    const key = ORDER[((i % 12) + 12) % 12];
    const y = cy + (i - pos) * CELL;
    const on = Math.abs(i - pos) < 0.5;
    cells.push(
      <div key={i} style={{ position: 'absolute', left: cx - 300, width: 600, top: y - CELL / 2, height: CELL, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 30, opacity: 1 - Math.min(1, Math.abs(i - pos) / 2.2), filter: `blur(${t < T1 - 0.15 || (t > tc && t < T2 - 0.15) ? 3 : 0}px)` }}>
        <span style={{ fontFamily: SYMBOL, fontSize: 120, color: on && stopped ? PINK2 : '#efe6ff', filter: `drop-shadow(0 0 14px ${on && stopped ? PINK : VIOLET})` }}>{G(SIGNS[key].glyph)}</span>
        <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 70, color: on && stopped ? PINK2 : '#fff' }}>{SIGNS[key].name}</span>
      </div>
    );
  }
  const flash = interpolate(t - T2, [0, 0.03, 0.18], [0, 0.75, 0], clamp);
  return (
    <>
      <div style={{ position: 'absolute', left: 100, top: cy - CELL * 1.7, width: 880, height: CELL * 3.4, borderRadius: 40, border: `4px solid ${stopped ? PINK : 'rgba(210,185,255,0.7)'}`, background: 'rgba(40,20,90,0.55)', boxShadow: `0 0 50px ${stopped ? PINK : VIOLET}88`, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: -100, top: -(cy - CELL * 1.7) }}>{cells}</div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: CELL * 1.2, height: CELL, borderTop: `3px solid ${PINK}88`, borderBottom: `3px solid ${PINK}88` }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 260, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 900, fontSize: 64, color: PINK2, textShadow: `0 0 20px ${PINK}` }}>Nº1</div>
      {t >= tc && t < T2 + 0.6 && (
        <div style={{ position: 'absolute', left: 140, right: 140, top: 1080, transform: `translateY(${(1 - pop(t, tc, fps)) * -60}px)`, opacity: pop(t, tc, fps), borderRadius: 26, background: 'rgba(255,255,255,0.92)', padding: '22px 30px', boxShadow: `0 0 40px ${PINK}` }}>
          <div style={{ fontFamily: MONO, fontSize: 24, color: '#7a4fd0', letterSpacing: 3 }}>⚠︎ NOTIFICATION</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 46, color: '#2a1260' }}>CHANGE OF MIND</div>
        </div>
      )}
      <AbsoluteFill style={{ background: '#fff', opacity: flash }} />
    </>
  );
};
// ---------- intro red flag / green flag ----------
const FlagsIntro = ({ sc, t, fps, sign }) => {
  const k = pop(t, sc.start + 0.25, fps);
  return (
    <>
      <Flag x={170} color={RED} t={t} k={k} />
      <Flag x={720} color={GREEN} t={t} k={pop(t, sc.start + 0.55, fps)} />
      <Stick x={540} s={0.9} color="white" glyph={sign && sign.glyph} pose="idle" pose2="open" k={ease((t - sc.start - 0.3) / 0.3)} t={t} />
      <Chip sign={sign} n={null} t={t} when={sc.start + 0.05} fps={fps} />
      <FootLabel x={540} text={sign ? sign.name : ''} />
    </>
  );
};
// ---------- intro mois de naissance : page de calendrier ----------
const MonthIntro = ({ sc, t, fps, story }) => {
  const k = pop(t, sc.start + 0.15, fps);
  const m = (story.month || 'march').toUpperCase();
  const day = story.day || 14;
  return (
    <>
      <div style={{ position: 'absolute', left: 560, top: 470, width: 420, height: 470, borderRadius: 26, border: '3px solid rgba(220,190,255,0.85)', background: 'rgba(90,55,180,0.3)', boxShadow: `0 0 40px ${VIOLET}88`, transform: `scale(${k}) rotate(4deg)`, overflow: 'hidden' }}>
        <div style={{ background: `linear-gradient(135deg, ${PINK}, #c25bff)`, padding: '18px 0', textAlign: 'center', fontFamily: DISPLAY, fontWeight: 900, fontSize: 52, color: '#fff' }}>{m}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 10, padding: 22 }}>
          {Array.from({ length: 31 }).map((_, i) => <div key={i} style={{ height: 40, borderRadius: 8, fontFamily: MONO, fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', color: i + 1 === day ? '#fff' : 'rgba(230,210,255,0.7)', background: i + 1 === day && t > sc.start + 0.8 ? PINK : 'transparent', boxShadow: i + 1 === day && t > sc.start + 0.8 ? `0 0 16px ${PINK}` : 'none' }}>{i + 1}</div>)}
        </div>
      </div>
      <Stick x={320} s={0.88} color="white" pose="idle" pose2="point" k={ease((t - sc.start - 0.5) / 0.3)} t={t} />
      <FootLabel x={320} text={`${m} BABY`} />
    </>
  );
};

const SCENES = { vignette: Vignette, intro12: Intro12, podium: PodiumIntro, pov: PovIntro, sky: SkyIntro, slot: SlotScene, flags: FlagsIntro, month: MonthIntro, scan: ScanScene, crowdscan: CrowdScanScene, memory: MemoryScene, labels: LabelsScene, flash: FlashScene, loud: LoudScene, wheel: WheelScene, finale: FinaleScene };

// bruitages déclenchés par scène (moment = mot prononcé)
const sfxFor = (sc, v) => {
  const A = (w, fb, nth) => at(v, sc, w, fb, nth);
  const S = (name, time, vol = 0.35) => ({ name, time, vol });
  const [w0, w1] = sc.beats || [];
  const b0 = A(w0, 0.6), b1 = after(b0, A(w1, 1.6));
  const PROP_SFX = {
    fire: [S('pulse', b0, 0.5), S('whoosh', b1, 0.4)],
    mute: [S('pop', b0, 0.35), S('boom', b1, 0.5)],
    night: [S('pop', b0, 0.3), S('ding', b1, 0.3), S('tick', b1 + 0.2, 0.3), S('tick', b1 + 0.45, 0.3)],
    rain: [S('whoosh', b0, 0.3), S('msg', b1, 0.4)],
    fine: [S('pop', b0, 0.35), S('clack', b1, 0.55)],
    list: [...Array.from({ length: 7 }).map((_, i) => S('tick', b0 + i * (b1 + 0.2 - b0) / 7, 0.35)), S('ding', b1 + 0.2, 0.3)],
    balance: [S('tick', b0, 0.3), S('ding', b1, 0.35)],
    eye: [S('pop', b0, 0.3), S('boom', b1 + 0.1, 0.5)],
    trip: [S('whoosh', b0 - 0.1, 0.45), S('pop', b0 + 0.2, 0.3), S('whoosh', b1, 0.35)],
    work: [...Array.from({ length: 5 }).map((_, i) => S('tick', b0 + i * (b1 - b0) / 5, 0.3)), S('clack', b1 + 0.1, 0.5)],
    block: [S('click', b0, 0.6), S('clack', b0 + 0.05, 0.4), S('pop', b1, 0.3)],
    playlist: [S('pop', b0, 0.3), S('ding', b1, 0.35)],
    phone: [S('msg', b0, 0.4), S('msg', b1, 0.35)],
    heart: [S('pulse', b0, 0.45), S('ding', b1, 0.3)],
    door: [S('tick', b0, 0.3), S('whoosh', b1, 0.35), S('boom', b1 + 0.7, 0.35)],
  };
  switch (sc.scene) {
    case 'vignette': return [S(sc.flag ? 'clack' : 'pop', sc.start + 0.02, sc.flag ? 0.4 : 0.25), ...(sc.reveal ? [S('shimmer', sc.start, 0.45), S('boom', sc.start + 0.02, 0.4)] : []), ...(PROP_SFX[sc.prop] || [])];
    case 'sky': return [S('scan', sc.start + 0.1, 0.3), S('shimmer', sc.start + 0.2, 0.3), S('pop', sc.start + 0.4, 0.25)];
    case 'slot': {
      const T1 = A(SIGNS[sc.fake].name.toLowerCase(), 1.2), T2 = A(SIGNS[sc.sign].name.toLowerCase(), 3.2), tc = A('change', 1.9);
      const spins = (a, b) => Array.from({ length: Math.max(1, Math.ceil((b - a) / 1.1)) }).map((_, i) => S('spin', a + i * 1.1, 0.35));
      return [...spins(sc.start, T1 - 0.1), S('ding', T1, 0.35), S('msg', tc, 0.45), ...spins(tc + 0.1, T2 - 0.1), S('shimmer', T2 - 0.05, 0.45), S('boom', T2, 0.5)];
    }
    case 'flags': return [S('whoosh', sc.start + 0.2, 0.3), S('clack', sc.start + 0.25, 0.4), S('clack', sc.start + 0.55, 0.4)];
    case 'month': return [S('pop', sc.start + 0.15, 0.3), S('ding', sc.start + 0.8, 0.35)];
    case 'podium': return [0, 1, 2].map((i) => S('boom', sc.start + 0.15 + i * 0.25, 0.3)).concat([S('scan', sc.start + 0.2, 0.2)]);
    case 'pov': return [S('pop', sc.start + 0.3, 0.3), S('pulse', A((sc.beats || [])[0], 0.9), 0.45), S('ding', A((sc.beats || [])[0], 0.9) + 0.05, 0.25)];
    case 'intro12': return [...ORDER.map((_, i) => S('tick', sc.start + 0.1 + i * ((A('hurt', 1.4) - sc.start - 0.1) / 12), 0.25)), S('boom', A('hurt', 1.4), 0.45), S('clack', A('hurt', 1.4) + 0.15, 0.4)];
    case 'scan': return [S('scan', sc.start + 0.3, 0.3), S('pop', sc.start + 0.35, 0.3), S('tick', A('trust', 0.6), 0.35), S('ding', A('studying', 1.8), 0.3)];
    case 'crowdscan': return [S('crowd', sc.start, 0.25), S('scan', sc.start + 0.2, 0.25), ...[0.35, 0.55, 0.8, 0.95].map((f) => S('tick', sc.start + 0.2 + f * (A('hello', 2.2) - sc.start - 0.2), 0.4)), S('msg', A('hello', 2.2), 0.35)];
    case 'memory': return [S('pop', sc.start + 0.15, 0.3), ...Array.from({ length: 9 }).map((_, i) => S('tick', A('smile', 0.3) + i * ((A('every', 2.5) + 0.4 - A('smile', 0.3)) / 9), 0.28)), S('ding', A('every', 2.5) + 0.3, 0.35)];
    case 'labels': return (sc.labels || []).map((l, i) => S('clack', A(l, 0.5 + i * 0.6), 0.55));
    case 'flash': return [S('shimmer', A('not', 0.4) - 0.05, 0.45), S('boom', A('not', 0.4), 0.5)];
    case 'loud': return [S('pulse', A('everything', 0.6), 0.45), S('pulse', A('everything', 0.6) + 0.7, 0.45), S('boom', A('louder', 1.8), 0.45)];
    case 'wheel': return [S('whoosh', sc.start, 0.3), S('pop', A('comment', 0.6), 0.3), ...Array.from({ length: 8 }).map((_, i) => S('tick', A('comment', 0.6) + 0.1 + i * 0.06, 0.25))];
    case 'finale': return [S('crowd', sc.start, 0.2), S('click', A('follow', 1.1) + 0.25, 0.6), S('pop', A('follow', 1.1) + 0.27, 0.3), S('shimmer', (wordsOf(v, sc.id).some((w) => norm(w.w) === 'one') ? A('one') : lastWord(v, sc)) - 0.1, 0.45)];
    default: return [];
  }
};

// ---------- une couleur différente par vidéo (2026-12-20 : toutes les vidéos étaient identiques, violet + même pose) ----------
// les 4 vidéos d'un même jour ont 4 teintes différentes, et chaque format change de teinte tous les jours
const HUES = [0, -58, 48, -105, 88];
const VARIANTS = ['each-sign', 'ranking', 'portrait', 'pov'];
const COVER_POSES = ['up', 'open', 'point', 'think', 'pointL'];
const lookOf = (story) => {
  const d = Math.floor(Date.parse(story.date || '2026-12-20') / 86400000) || 0;
  const vi = Math.max(0, VARIANTS.indexOf(story.variant || 'portrait'));
  return { hue: HUES[(d + vi) % HUES.length], pose: COVER_POSES[(d + vi * 2) % COVER_POSES.length] || 'up' };
};

// ---------- composition ----------
export const Portrait = ({ v, story, voice }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const idx = Math.max(0, v.scenes.findIndex((s) => t >= s.start && t < s.end));
  const scv = t >= v.scenes[v.scenes.length - 1].end ? v.scenes.length - 1 : idx;
  const scMeta = { ...story.scenes[scv], ...v.scenes[scv] };
  const signKey = scMeta.sign || story.sign || null;
  const sign = signKey ? SIGNS[signKey] : null;
  const Scene = SCENES[scMeta.scene] || ScanScene;
  const local = t - scMeta.start;
  const TR = 0.12;
  const echo = scv > 0 && local < TR ? 1 - local / TR : 0;
  // ---- caméra dynamique (Camille, 2026-12-07) : poussée/recul lent, pan, « punch » sur les mots forts, whip entre les scènes, secousse sur les impacts
  const dur = Math.max(0.5, scMeta.end - scMeta.start);
  const prog = Math.min(1, Math.max(0, local / dur));
  const dir = scv % 2 === 0 ? 1 : -1;
  const sm = prog * prog * (3 - 2 * prog);
  let zoom = scv % 2 === 0 ? 1.0 + 0.07 * sm : 1.09 - 0.06 * sm;
  let panX = dir * interpolate(sm, [0, 1], [-28, 28]);
  let panY = interpolate(sm, [0, 1], [10, -14]);
  const rot = dir * interpolate(sm, [0, 1], [-0.7, 0.7]);
  // punch-in sur les mots en accent
  for (const w of scMeta.accent || []) {
    const ta = at(v, scMeta, w, -99);
    if (ta >= scMeta.start && t >= ta) zoom += 0.06 * Math.exp(-(t - ta) * 7) * Math.min(1, (t - ta) * 30);
  }
  // whip : la nouvelle scène arrive en glissant vite, avec flou de mouvement
  const whipK = scv > 0 ? Math.max(0, 1 - local / 0.2) : 0;
  const whip = whipK * whipK * dir * -160;
  // secousse sur les impacts (boom / clack)
  const hits = sfxFor(scMeta, v).filter((e) => e.name === 'boom' || e.name === 'clack').map((e) => e.time);
  let shake = 0;
  for (const h of hits) if (t >= h && t < h + 0.3) shake = Math.max(shake, (1 - (t - h) / 0.3) * 9);
  const shX = shake * Math.sin(t * 95), shY = shake * Math.cos(t * 83);
  const cam = `translate(${panX + whip + shX}px, ${panY + shY}px) rotate(${rot}deg) scale(${zoom})`;
  const content = <Scene sc={scMeta} v={v} story={story} t={t} fps={fps} sign={sign} signKey={signKey} />;
  // 2026-12-15 (stats IG : 50-70 % de swipe) : plus d'image 0 noire, le décor est là tout de suite
  const stageOn = 1;
  // et le titre en gros (= miniature) sur la 1re demi-seconde, puis il s'efface : on comprend le sujet sans le son
  // 2026-12-20 : coupe nette (le fondu superposait le titre et les sous-titres)
  const coverOn = t < 0.55 ? 1 : 0;
  return (
    <AbsoluteFill style={{ background: '#05020c', overflow: 'hidden', filter: `hue-rotate(${lookOf(story).hue}deg)` }}>
      <AbsoluteFill style={{ transform: `translate(${(panX + whip) * 0.35}px, ${panY * 0.35}px) scale(${1.04 + (zoom - 1) * 0.3})` }}><Stage t={t} on={stageOn} /></AbsoluteFill>
      <AbsoluteFill style={{ opacity: stageOn, transform: cam, transformOrigin: `540px ${FLOOR - 300}px`, filter: whipK > 0.05 ? `blur(${whipK * 7}px)` : undefined }}>
        {echo > 0 && [-90, -45].map((dy, i) => (
          <AbsoluteFill key={i} style={{ transform: `translateY(${dy * echo}px)`, opacity: 0.3 * echo, filter: `blur(${3 * echo}px)` }}>{content}</AbsoluteFill>
        ))}
        <AbsoluteFill style={{ filter: echo ? `blur(${echo * 2}px)` : undefined }}>{content}</AbsoluteFill>
      </AbsoluteFill>
      {coverOn > 0 && <AbsoluteFill style={{ opacity: coverOn }}><PortraitCover story={story} nested /></AbsoluteFill>}
      {coverOn < 1 && <Caption v={v} story={story} t={t} />}
      <Audio src={staticFile(voice)} />
      {/* musique « cosmic » très légère (validée par Camille le 2026-12-01 : ~15 dB sous la voix) */}
      {story.music !== 'none' && <BgMusic v={v} story={{ ...story, music: story.music || 'cosmic' }} base={MUSIC_BASE} duck={MUSIC_DUCK} />}
      {v.scenes.map((s, i) => i > 0 && (
        <Sequence key={'w' + i} from={Math.round(s.start * fps)} durationInFrames={fps} layout="none"><Audio src={staticFile('sfx/p_whoosh.wav')} volume={0.18 * SFX_GAIN} /></Sequence>
      ))}
      {v.scenes.flatMap((s, i) => sfxFor({ ...story.scenes[i], ...s }, v).map((e, j) => (
        <Sequence key={`s${i}-${j}`} from={Math.max(0, Math.round(e.time * fps))} durationInFrames={fps * 3} layout="none"><Audio src={staticFile(`sfx/p_${e.name}.wav`)} volume={e.vol * SFX_GAIN * (e.time < 2.5 ? 0.6 : 1)} /></Sequence>
      )))}
    </AbsoluteFill>
  );
};

// ---------- couverture (miniature Instagram / TikTok) ----------
export const PortraitCover = ({ story, nested }) => {
  const sKey = ['each-sign', 'horoscope'].includes(story.variant) ? null : story.sign || (story.scenes.find((s) => s.sign) || {}).sign || null;
  const sign = sKey ? SIGNS[sKey] : null;
  const acc = new Set(story.scenes.flatMap((s) => s.accent || []).map(norm));
  const title = String(story.title || '').replace(/\s*\(part \d\)\s*/i, ' ').trim().toUpperCase();
  const words = title.split(/\s+/).filter(Boolean);
  const fs = title.length > 48 ? 70 : title.length > 32 ? 80 : 92;
  const variant = story.variant || 'portrait';
  const badge = { 'each-sign': 'ALL 12 SIGNS', ranking: 'TOP 3', pov: 'POV', horoscope: story.date || 'HOROSCOPE', flags: 'RED FLAG / GREEN FLAG', month: `${(story.month || '').toUpperCase()} BABIES` }[variant];
  const badge2 = story.part && variant === 'each-sign' ? 'EACH SIGN' : badge;  // jamais de « PART » sur la miniature (Camille, 2026-12-07)
  return (
    <AbsoluteFill style={{ background: '#05020c', overflow: 'hidden', filter: nested ? undefined : `hue-rotate(${lookOf(story).hue}deg)` }}>
      <Stage t={3} on={1} />
      {badge2 && <div style={{ position: 'absolute', left: 0, right: 0, top: 230, display: 'flex', justifyContent: 'center' }}>
        <div style={{ fontFamily: MONO, fontSize: 40, letterSpacing: 8, color: '#fff', padding: '14px 34px', borderRadius: 40, border: `3px solid ${PINK}`, background: 'rgba(255,79,200,0.2)', boxShadow: `0 0 30px ${PINK}88` }}>{badge2}</div>
      </div>}
      <div style={{ position: 'absolute', left: 70, right: 70, top: 1300, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 900, fontSize: fs, lineHeight: 1.12 }}>
        {words.map((w, i) => {
          const on = acc.has(norm(w)) || (sign && norm(w).startsWith(norm(sign.name)));
          return <span key={i} style={on ? { background: `linear-gradient(180deg, ${PINK2}, ${PINK} 55%, #c25bff)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: `drop-shadow(0 0 16px ${PINK}aa)` } : { color: '#fff', filter: 'drop-shadow(0 0 14px rgba(200,160,255,0.8))' }}>{w}{' '}</span>;
        })}
      </div>
      {variant === 'flags' && <><Flag x={120} color={RED} t={1} /><Flag x={760} color={GREEN} t={2} /></>}
      <Stick x={540} y={FLOOR} s={0.85} color="white" glyph={sign && sign.glyph} pose={lookOf(story).pose} t={0} />
      {sign && <div style={{ position: 'absolute', left: 0, right: 0, top: 330, textAlign: 'center', fontFamily: SYMBOL, fontSize: 120, color: PINK2, filter: `drop-shadow(0 0 20px ${PINK})` }}>{G(sign.glyph)}</div>}
    </AbsoluteFill>
  );
};
