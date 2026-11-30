// Scènes en dessin au trait qui se dessinent à l'écran (style « dossier confidentiel »).
// Chaque scène reçoit `p` (sa description JSON), le temps absolu `t`, le moment `t0` où elle apparaît.
import React from 'react';
import { spring, interpolate } from 'remotion';
import { INK, YELLOW, RED, FONT, MONO } from './zodiac.js';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
export const LINE = '#f4ede1';
const GOLD = '#e8c547';

// trouve quand un mot est prononcé (gère « l'appelles », « t'es » : on regarde aussi après l'apostrophe)
export const at = (words, w, fallback) => {
  const q = (w || '').toLowerCase();
  if (!q) return fallback;
  const hit = words.find((x) => { const t = x.w.toLowerCase(); return t.startsWith(q) || t.split(/['’]/).some((p) => p.startsWith(q)); });
  return hit ? hit.start : fallback;
};

// trait qui se dessine : progression 0→1 sur `dur` s à partir de `from`
const draw = (t, from, dur = 0.6) => interpolate(t, [from, from + dur], [0, 1], clamp);
const Stroke = ({ d, t, from, dur, color = LINE, w = 7, fill = 'none' }) => (
  <path d={d} fill={fill} stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round"
    pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw(t, from, dur)} />
);

// ---- personnage au trait ----
export const Person = ({ x, y, s = 1, t, from, mood = 'neutral', color = LINE, glow = false, frame = 0 }) => {
  const breathe = Math.sin(frame / 9) * 3;
  const face = {
    neutral: 'M-22 18 L22 18',
    happy: 'M-26 12 Q0 40 26 12',
    angry: 'M-24 26 Q0 8 24 26',
    smug: 'M-24 18 Q10 30 26 8',
    sad: 'M-24 28 Q0 10 24 28',
  }[mood] || 'M-22 18 L22 18';
  const brows = mood === 'angry' ? ['M-44 -34 L-14 -22', 'M44 -34 L14 -22'] : mood === 'sad' ? ['M-44 -24 L-14 -34', 'M44 -24 L14 -34'] : [];
  return (
    <g transform={`translate(${x} ${y + breathe}) scale(${s})`}>
      {glow && <circle cx="0" cy="40" r="210" fill={GOLD} opacity={0.18 * draw(t, from, 0.5)} />}
      <Stroke d="M-150 330 Q-140 140 0 130 Q140 140 150 330" t={t} from={from + 0.15} dur={0.7} color={color} />
      <Stroke d="M-70 0 a70 80 0 1 0 140 0 a70 80 0 1 0 -140 0" t={t} from={from} dur={0.5} color={color} />
      <Stroke d="M-74 -20 Q-60 -110 10 -96 Q70 -100 76 -30 Q30 -70 -74 -20" t={t} from={from + 0.25} dur={0.5} color={color} fill={draw(t, from + 0.5, 0.3) > 0.99 ? color : 'none'} />
      <circle cx="-26" cy="-8" r="7" fill={color} opacity={draw(t, from + 0.5, 0.2)} />
      <circle cx="26" cy="-8" r="7" fill={color} opacity={draw(t, from + 0.5, 0.2)} />
      {brows.map((d, i) => <Stroke key={i} d={d} t={t} from={from + 0.55} dur={0.25} color={color} w={6} />)}
      <Stroke d={face} t={t} from={from + 0.6} dur={0.3} color={color} w={6} />
    </g>
  );
};

const Bubble = ({ x, y, text, t, when, fps, dark = false, tail = 'left' }) => {
  const f = Math.round((t - when) * fps);
  if (f < 0) return null;
  const s = spring({ frame: f, fps, config: { damping: 11, stiffness: 240 } });
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `scale(${s})`, transformOrigin: tail === 'left' ? '0% 100%' : '100% 100%' }}>
      <div style={{ background: dark ? INK : '#fff', color: dark ? '#fff' : INK, border: `5px solid ${INK}`, borderRadius: 26, padding: '14px 26px', fontFamily: FONT, fontWeight: 800, fontSize: 52, whiteSpace: 'nowrap', boxShadow: `6px 6px 0 rgba(0,0,0,0.35)` }}>{text}</div>
    </div>
  );
};

export const Stamp = ({ text, t, when, fps, x = 200, y = 560, color = RED, rot = -12, size = 110 }) => {
  const f = Math.round((t - when) * fps);
  if (f < 0) return null;
  const s = interpolate(f, [0, 5, 9], [2.6, 0.92, 1], clamp);
  const o = interpolate(f, [0, 3], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `rotate(${rot}deg) scale(${s})`, opacity: o }}>
      <div style={{ border: `12px solid ${color}`, color, borderRadius: 18, padding: '6px 34px', fontFamily: FONT, fontWeight: 800, fontSize: size, letterSpacing: 6, background: 'rgba(255,255,255,0.06)', whiteSpace: 'nowrap', mixBlendMode: 'normal' }}>{text}</div>
    </div>
  );
};

const Stickers = ({ items = [], words, t, fps, from }) => (
  <>
    {items.map((it, i) => {
      const when = at(words, it.at, from + 0.8 + i * 0.8);
      const pos = [[70, 70], [600, 120], [80, 700], [560, 760]][i % 4];
      return <Bubble key={i} x={pos[0]} y={pos[1]} text={it.text} t={t} when={when} fps={fps} tail={i % 2 ? 'right' : 'left'} />;
    })}
  </>
);

// ---- scènes ----
const PersonScene = ({ p, t, from, fps, frame, words }) => (
  <>
    <svg width="1080" height="900" viewBox="-540 -380 1080 900" style={{ position: 'absolute', left: 0, top: 0 }}>
      <Person x={0} y={40} s={1.25} t={t} from={from} mood={p.mood} glow={p.glow} frame={frame} />
    </svg>
    {p.bubble && <Bubble x={600} y={80} text={p.bubble.text} t={t} when={at(words, p.bubble.at, from + 1)} fps={fps} tail="left" />}
    <Stickers items={p.items} words={words} t={t} fps={fps} from={from} />
  </>
);

const SpotlightScene = ({ p, t, from, fps, frame, words }) => {
  const flick = 0.85 + Math.sin(frame / 3) * 0.05;
  return (
    <>
      <svg width="1080" height="900" viewBox="-540 -380 1080 900" style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d="M-60 -380 L60 -380 L300 420 L-300 420 Z" fill={GOLD} opacity={0.35 * flick * draw(t, from, 0.4)} />
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2 + frame / 40;
          return <Stroke key={i} d={`M${Math.cos(a) * 260} ${60 + Math.sin(a) * 260} L${Math.cos(a) * 320} ${60 + Math.sin(a) * 320}`} t={t} from={from + 0.3 + i * 0.04} dur={0.2} color={GOLD} w={6} />;
        })}
        <Person x={0} y={60} s={1} t={t} from={from + 0.2} mood={p.mood || 'smug'} frame={frame} />
        <Stroke d="M-420 420 L420 420" t={t} from={from} dur={0.5} />
      </svg>
      {p.bubble && <Bubble x={560} y={150} text={p.bubble.text} t={t} when={at(words, p.bubble.at, from + 1)} fps={fps} />}
      <Stickers items={p.items} words={words} t={t} fps={fps} from={from} />
    </>
  );
};

const CrowdScene = ({ p, t, from, fps, frame, words }) => {
  const n = p.n || 4;
  const star = (p.star ?? n) - 1;
  const starAt = at(words, p.starAt, from + 1.2);
  return (
    <>
      <svg width="1080" height="900" viewBox="-540 -380 1080 900" style={{ position: 'absolute', left: 0, top: 0 }}>
        {Array.from({ length: n }, (_, i) => {
          const x = (i - (n - 1) / 2) * 230;
          const hi = i === star && t >= starAt;
          return <Person key={i} x={x} y={120} s={0.62} t={t} from={from + i * 0.12} mood={hi ? (p.starMood || 'happy') : (p.mood || 'neutral')} color={hi ? GOLD : LINE} glow={hi} frame={frame + i * 7} />;
        })}
        <Stroke d="M-480 360 L480 360" t={t} from={from} dur={0.5} />
      </svg>
      {t >= starAt && <div style={{ position: 'absolute', left: 540 + (star - (n - 1) / 2) * 230 - 40, top: 180, fontSize: 90, color: GOLD, transform: `rotate(${frame * 3}deg)` }}>★</div>}
      {p.bubble && <Bubble x={460} y={60} text={p.bubble.text} t={t} when={at(words, p.bubble.at, from + 1)} fps={fps} tail="right" />}
    </>
  );
};

const DoorScene = ({ p, t, from, fps, frame, words }) => {
  const env = at(words, p.envelopeAt, from + 1.2);
  const slide = interpolate(t, [env, env + 0.6], [300, 0], clamp);
  return (
    <>
      <svg width="1080" height="900" viewBox="-540 -380 1080 900" style={{ position: 'absolute', left: 0, top: 0 }}>
        <Stroke d="M-150 380 L-150 -260 L150 -260 L150 380" t={t} from={from} dur={0.7} w={8} />
        {Array.from({ length: 9 }, (_, i) => <Stroke key={i} d={`M-130 ${-230 + i * 70} L130 ${-290 + i * 70}`} t={t} from={from + 0.5 + i * 0.03} dur={0.2} w={3} />)}
        <circle cx="110" cy="80" r="12" fill={LINE} opacity={draw(t, from + 0.7, 0.2)} />
        <Stroke d="M-480 380 L480 380" t={t} from={from} dur={0.5} />
        {t >= env && (
          <g transform={`translate(${200 + slide} 300)`}>
            <rect x="-90" y="-55" width="180" height="110" rx="8" fill={YELLOW} stroke={INK} strokeWidth="6" />
            <path d="M-90 -55 L0 15 L90 -55" fill="none" stroke={INK} strokeWidth="6" />
          </g>
        )}
        {p.motion !== false && <Stroke d="M-260 -60 L-200 -40 M-270 0 L-205 0 M-260 60 L-200 40" t={t} from={from + 0.9} dur={0.3} w={6} />}
      </svg>
      {p.sign && <div style={{ position: 'absolute', left: 120, top: 40, fontFamily: MONO, fontSize: 34, color: LINE, letterSpacing: 4 }}>{p.sign}</div>}
      <Stickers items={p.items} words={words} t={t} fps={fps} from={from} />
    </>
  );
};

const FormScene = ({ p, t, from, fps, frame, words }) => (
  <>
    <div style={{ position: 'absolute', left: 190, top: 60, width: 700, height: 760, background: '#fbf7ef', border: `6px solid ${INK}`, borderRadius: 20, boxShadow: `12px 12px 0 rgba(0,0,0,0.4)`, padding: 40, boxSizing: 'border-box', transform: `rotate(${-2 + Math.sin(frame / 15)}deg) translateY(${interpolate(t, [from, from + 0.4], [600, 0], clamp)}px)` }}>
      <div style={{ fontFamily: MONO, fontSize: 32, color: '#666', letterSpacing: 3, textAlign: 'center' }}>{p.kicker || 'OFFICIAL REQUEST'}</div>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 64, color: INK, textAlign: 'center', marginTop: 10, borderBottom: '4px dashed #bbb', paddingBottom: 20 }}>{p.title || 'CHANGE OF PLANS'}</div>
      {[0, 1, 2, 3, 4].map((i) => <div key={i} style={{ height: 6, background: '#d8d2c4', margin: '46px 10px 0', width: `${90 - i * 9}%`, borderRadius: 3 }} />)}
    </div>
    <Stamp text={p.stamp || 'DENIED'} t={t} when={at(words, p.stampAt, from + 1.2)} fps={fps} x={260} y={470} />
  </>
);

const CardsScene = ({ p, t, from, fps, frame, words }) => {
  // deux cartes de tarot face cachée qui se retournent (style Skyboo)
  const cards = p.cards || [];
  return (
    <>
      {cards.map((c, i) => {
        const flipAt = at(words, c.at, from + 0.6 + i * 0.6);
        const u = interpolate(t, [flipAt, flipAt + 0.45], [0, 1], clamp);
        const front = u > 0.5;
        const sc = Math.abs(Math.cos(u * Math.PI));
        return (
          <div key={i} style={{ position: 'absolute', left: 120 + i * 440, top: 120 + (i % 2) * 40, width: 400, height: 620, transform: `rotate(${(i ? 4 : -4) + Math.sin((frame + i * 20) / 18) * 2}deg) scaleX(${sc})`, borderRadius: 26, border: `6px solid ${INK}`, boxShadow: `12px 12px 0 rgba(0,0,0,0.35)`, background: front ? (c.color || '#fbf2dc') : '#2b1d4a', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {front ? (
              <>
                <div style={{ fontSize: 230 }}>{c.emoji || '✨'}</div>
                <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 64, color: INK, marginTop: 10 }}>{c.label}</div>
              </>
            ) : (
              <div style={{ width: 300, height: 520, border: `4px solid ${GOLD}`, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 160, color: GOLD }}>☀︎</div>
            )}
          </div>
        );
      })}
      {p.stamp && <Stamp text={p.stamp} t={t} when={at(words, p.stampAt, from + 2)} fps={fps} x={300} y={620} size={90} />}
    </>
  );
};

export const LINE_SCENES = { person: PersonScene, spotlight: SpotlightScene, crowd: CrowdScene, door: DoorScene, form: FormScene, cards: CardsScene };

// Enchaîne plusieurs mini-scènes : chacune démarre au mot `at` (ou à intervalle régulier).
// Moments de début de chaque mini-scène : calés sur les mots, mais chaque scène dure au moins MIN_BEAT s
// (sinon une scène peut n'apparaître qu'une fraction de seconde).
export const MIN_BEAT = 1.6;
export const beatTimes = (beats, words, start, end) => {
  const n = beats.length;
  const minB = Math.min(MIN_BEAT, (end - start) / n);
  const raw = beats.map((b, i) => (i === 0 ? start : at(words, b.at, start + ((end - start) * i) / n)));
  const out = [start];
  for (let i = 1; i < n; i++) {
    const lo = out[i - 1] + minB;            // la scène précédente a eu son temps
    const hi = end - minB * (n - i);          // il reste du temps pour celles d'après
    out.push(Math.min(Math.max(raw[i], lo), Math.max(lo, hi)));
  }
  return out;
};

export const Beats = ({ beats, t, fps, frame, words, start, end, Fallback }) => {
  const times = beatTimes(beats, words, start, end);
  let k = 0;
  times.forEach((x, i) => { if (t >= x) k = i; });
  const b = beats[k];
  const from = times[k];
  const C = LINE_SCENES[b.type];
  const pop = spring({ frame: Math.round((t - from) * fps), fps, config: { damping: 14, stiffness: 180 } });
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${0.9 + 0.1 * pop})`, opacity: Math.min(1, pop * 1.5) }}>
      {C ? <C p={b} t={t} from={from} fps={fps} frame={frame} words={words} /> : <Fallback p={b} from={from} />}
    </div>
  );
};

