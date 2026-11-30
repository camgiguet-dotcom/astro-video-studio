// Mini-scènes en pictos vectoriels (aucune image externe) : elles illustrent la micro-histoire de chaque signe.
import React from 'react';
import { spring, interpolate } from 'remotion';
import { INK, YELLOW, RED, FONT, MONO } from './zodiac.js';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const box = { border: `6px solid ${INK}`, boxShadow: `12px 12px 0 ${INK}`, boxSizing: 'border-box' };

// moment (en s, absolu) où un mot est prononcé dans la scène
const at = (words, w, fallback) => { const q = (w || '').toLowerCase(); const hit = words.find((x) => { const t = x.w.toLowerCase(); return t.startsWith(q) || t.split(/['’]/).some((p) => p.startsWith(q)); }); return hit ? hit.start : fallback; };

const Pop = ({ t, when, fps, children, style, from = 0.3 }) => {
  const f = Math.round((t - when) * fps);
  if (f < 0) return null;
  const s = spring({ frame: f, fps, config: { damping: 10, stiffness: 220 } });
  return <div style={{ position: 'absolute', transform: `scale(${from + s * (1 - from)})`, opacity: Math.min(1, s * 2), ...style }}>{children}</div>;
};

const Sticky = ({ text, color = YELLOW, rot = -4, size = 54 }) => (
  <div style={{ ...box, background: color, borderRadius: 14, padding: '18px 28px', fontFamily: MONO, fontSize: size, color: INK, transform: `rotate(${rot}deg)`, whiteSpace: 'nowrap' }}>{text}</div>
);

// ---- Lion : jaloux de l'attention… même celle du chien ----
const Dog = ({ frame, fps, t, words }) => {
  const bob = Math.sin(frame / 5) * 8;
  const wag = Math.sin(frame / 2.2) * 22;
  return (
    <>
      <svg width="620" height="560" viewBox="0 0 620 560" style={{ position: 'absolute', left: 230, top: 260, transform: `translateY(${bob}px)` }}>
        <g stroke={INK} strokeWidth="12" strokeLinejoin="round" strokeLinecap="round">
          <path d={`M470 380 q60 -40 ${70 + wag} -120`} fill="none" />
          <rect x="150" y="300" width="340" height="190" rx="70" fill="#c98b52" />
          <rect x="190" y="460" width="60" height="80" rx="20" fill="#c98b52" />
          <rect x="390" y="460" width="60" height="80" rx="20" fill="#c98b52" />
          <rect x="80" y="90" width="300" height="270" rx="110" fill="#d9a066" />
          <path d="M100 150 q-70 60 -20 190 q60 -30 70 -120z" fill="#8a5a33" />
          <path d="M360 150 q70 60 20 190 q-60 -30 -70 -120z" fill="#8a5a33" />
          <ellipse cx="230" cy="290" rx="80" ry="58" fill="#f3d3a8" />
          <circle cx="175" cy="210" r="16" fill={INK} />
          <circle cx="285" cy="210" r="16" fill={INK} />
          <ellipse cx="230" cy="262" rx="30" ry="20" fill={INK} />
          <path d="M200 310 q30 30 60 0" fill="none" />
        </g>
      </svg>
      {Array.from({ length: 9 }, (_, i) => {
        const k = ((frame + i * 11) % 60) / 60;
        return (
          <div key={i} style={{ position: 'absolute', left: 180 + ((i * 131) % 640), top: 300 - k * 300 + (i % 2) * 60, fontSize: 70 + (i % 3) * 20, opacity: 1 - k, transform: `rotate(${(i % 2 ? 1 : -1) * 15}deg)` }}>❤️</div>
        );
      })}
      <Pop t={t} when={at(words, 'dog', t)} fps={fps} style={{ left: 120, top: 60 }}>
        <Sticky text="♥ 2,481 likes" color="#fff" rot={-6} />
      </Pop>
      <Pop t={t} when={at(words, 'dog', t) + 0.35} fps={fps} style={{ left: 560, top: 150 }}>
        <div style={{ ...box, width: 200, height: 200, borderRadius: 100, background: YELLOW, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 120 }}>😤</div>
      </Pop>
    </>
  );
};

// ---- Taureau : il se souvient de la date, de l'heure et de la tenue ----
const Calendar = ({ frame, fps, t, words }) => {
  const tDate = at(words, 'date', t);
  const circ = interpolate((t - tDate) * fps, [0, 14], [0, 1], clamp);
  return (
    <>
      <div style={{ ...box, position: 'absolute', left: 250, top: 150, width: 580, height: 600, borderRadius: 34, background: '#fff', overflow: 'hidden', transform: `rotate(${-3 + Math.sin(frame / 12) * 1}deg)` }}>
        <div style={{ background: RED, height: 150, borderBottom: `6px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 90, color: '#fff' }}>MARCH</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 330, textAlign: 'center', color: INK, lineHeight: '430px', position: 'relative' }}>
          14
          <svg width="460" height="360" viewBox="0 0 460 360" style={{ position: 'absolute', left: 50, top: 40 }}>
            <ellipse cx="230" cy="180" rx="200" ry="150" fill="none" stroke={RED} strokeWidth="16" strokeLinecap="round"
              strokeDasharray="1120" strokeDashoffset={1120 * (1 - circ)} transform="rotate(-8 230 180)" />
          </svg>
        </div>
      </div>
      <Pop t={t} when={at(words, 'time', t)} fps={fps} style={{ left: 60, top: 640 }}>
        <Sticky text="8:42 PM" rot={-7} size={70} />
      </Pop>
      <Pop t={t} when={at(words, 'wearing', t) - 0.2} fps={fps} style={{ left: 560, top: 700 }}>
        <Sticky text="blue shirt." color="#8fd3f4" rot={5} size={66} />
      </Pop>
      <Pop t={t} when={at(words, 'fine', t)} fps={fps} style={{ left: 90, top: 40 }}>
        <Sticky text={'"it\'s fine"'} color="#fff" rot={-4} size={60} />
      </Pop>
    </>
  );
};

// ---- Scorpion : 3 h du matin, second compte ----
const Phone = ({ frame, fps, t, words }) => {
  const notes = [
    { w: 'liked', text: '👀  Checked: who liked your photo' },
    { w: 'three', text: '🌙  3:00 AM  ·  still awake' },
    { w: 'second', text: '🕵️  Logged in as @not_scorpio_2' },
  ];
  const glow = 0.5 + Math.sin(frame / 6) * 0.15;
  return (
    <>
      <div style={{ ...box, position: 'absolute', left: 250, top: 40, width: 580, height: 840, borderRadius: 70, background: '#141420', padding: 26 }}>
        <div style={{ width: '100%', height: '100%', borderRadius: 48, background: `radial-gradient(circle at 50% 20%, rgba(120,90,255,${glow}), #1b1b2e 70%)`, overflow: 'hidden', position: 'relative' }}>
          <div style={{ width: 160, height: 36, background: '#000', borderRadius: 20, margin: '18px auto 0' }} />
          <div style={{ textAlign: 'center', fontFamily: FONT, fontWeight: 700, color: '#fff', fontSize: 190, marginTop: 40 }}>3:00</div>
          <div style={{ textAlign: 'center', fontFamily: MONO, color: '#cfc6ff', fontSize: 30, marginTop: -10 }}>SUNDAY · AM</div>
        </div>
      </div>
      {notes.map((n, i) => {
        const when = at(words, n.w, t + 99);
        const f = Math.round((t - when) * fps);
        if (f < 0) return null;
        const s = spring({ frame: f, fps, config: { damping: 13, stiffness: 200 } });
        return (
          <div key={i} style={{ position: 'absolute', left: 120, top: 380 + i * 150, width: 840, transform: `translateX(${(1 - s) * 900}px)`, background: '#fff', border: `5px solid ${INK}`, borderRadius: 26, boxShadow: `8px 8px 0 ${INK}`, padding: '22px 26px', fontFamily: FONT, fontWeight: 700, fontSize: 44, color: INK }}>
            {n.text}
          </div>
        );
      })}
    </>
  );
};

// ================= Mini-scènes génériques, pilotées par le JSON de l'histoire =================
// prop: { type: 'emoji'|'phone'|'chat'|'calendar'|'list', hero, title, sub, circleAt, items: [{ at, text, color, me }] }
const SLOTS = [
  { left: 60, top: 40, rot: -6 }, { right: 60, top: 150, rot: 5 },
  { left: 60, top: 660, rot: -7 }, { right: 60, top: 740, rot: 4 },
];
const whenOf = (words, it, i, t) => at(words, (it.at || '').toLowerCase(), (words[0]?.start ?? t) + 0.6 + i * 0.9);

const Stickies = ({ items, words, t, fps }) => (
  <>
    {items.map((it, i) => (
      <Pop key={i} t={t} when={whenOf(words, it, i, t)} fps={fps} style={{ left: SLOTS[i % 4].left, right: SLOTS[i % 4].right, top: SLOTS[i % 4].top }}>
        <Sticky text={it.text} color={it.color || (i % 2 ? '#fff' : YELLOW)} rot={SLOTS[i % 4].rot} size={it.text.length > 16 ? 44 : 58} />
      </Pop>
    ))}
  </>
);

const EmojiScene = ({ p, frame, fps, t, words }) => {
  const bob = Math.sin(frame / 6) * 14;
  const sq = 1 + Math.sin(frame / 3) * 0.03;
  return (
    <>
      <div style={{ ...box, position: 'absolute', left: 290, top: 230, width: 500, height: 500, borderRadius: 250, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 300, transform: `translateY(${bob}px) scale(${sq})` }}>{p.hero || '✨'}</div>
      <Stickies items={p.items || []} words={words} t={t} fps={fps} />
    </>
  );
};

const PhoneScene = ({ p, frame, fps, t, words }) => {
  const glow = 0.5 + Math.sin(frame / 6) * 0.15;
  return (
    <>
      <div style={{ ...box, position: 'absolute', left: 250, top: 40, width: 580, height: 840, borderRadius: 70, background: '#141420', padding: 26 }}>
        <div style={{ width: '100%', height: '100%', borderRadius: 48, background: `radial-gradient(circle at 50% 20%, rgba(120,90,255,${glow}), #1b1b2e 70%)`, overflow: 'hidden' }}>
          <div style={{ width: 160, height: 36, background: '#000', borderRadius: 20, margin: '18px auto 0' }} />
          <div style={{ textAlign: 'center', fontFamily: FONT, fontWeight: 700, color: '#fff', fontSize: (p.title || '3:00').length > 6 ? 96 : 190, marginTop: 40, lineHeight: 1 }}>{p.title || '3:00'}</div>
          <div style={{ textAlign: 'center', fontFamily: MONO, color: '#cfc6ff', fontSize: 30, marginTop: -10 }}>{p.sub || 'SUNDAY · AM'}</div>
        </div>
      </div>
      {(p.items || []).map((it, i) => {
        const f = Math.round((t - whenOf(words, it, i, t)) * fps);
        if (f < 0) return null;
        const s = spring({ frame: f, fps, config: { damping: 13, stiffness: 200 } });
        return (
          <div key={i} style={{ position: 'absolute', left: 120, top: 380 + i * 150, width: 840, transform: `translateX(${(1 - s) * 900}px)`, background: '#fff', border: `5px solid ${INK}`, borderRadius: 26, boxShadow: `8px 8px 0 ${INK}`, padding: '22px 26px', fontFamily: FONT, fontWeight: 700, fontSize: 44, color: INK }}>{it.text}</div>
        );
      })}
    </>
  );
};

const ChatScene = ({ p, frame, fps, t, words }) => (
  <>
    <div style={{ ...box, position: 'absolute', left: 140, top: 20, width: 800, height: 880, borderRadius: 60, background: '#fff', overflow: 'hidden' }}>
      <div style={{ background: '#f1f1f4', borderBottom: `5px solid ${INK}`, padding: '28px 0', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 50, color: INK }}>{p.title || 'Them'}</div>
      <div style={{ padding: 30, display: 'flex', flexDirection: 'column', gap: 22 }}>
        {(p.items || []).map((it, i) => {
          const f = Math.round((t - whenOf(words, it, i, t)) * fps);
          if (f < 0) return null;
          const s = spring({ frame: f, fps, config: { damping: 12, stiffness: 220 } });
          return (
            <div key={i} style={{ alignSelf: it.me ? 'flex-end' : 'flex-start', maxWidth: 560, transform: `scale(${s})`, transformOrigin: it.me ? 'right' : 'left', background: it.me ? '#2f7bff' : '#e6e6eb', color: it.me ? '#fff' : INK, borderRadius: 34, padding: '22px 34px', fontFamily: FONT, fontWeight: 700, fontSize: 62, border: `4px solid ${INK}` }}>{it.text}</div>
          );
        })}
      </div>
    </div>
  </>
);

const CalendarScene = ({ p, frame, fps, t, words }) => {
  const tC = at(words, (p.circleAt || '').toLowerCase(), t + 99);
  const circ = interpolate((t - tC) * fps, [0, 14], [0, 1], clamp);
  return (
    <>
      <div style={{ ...box, position: 'absolute', left: 250, top: 150, width: 580, height: 600, borderRadius: 34, background: '#fff', overflow: 'hidden', transform: `rotate(${-3 + Math.sin(frame / 12)}deg)` }}>
        <div style={{ background: RED, height: 150, borderBottom: `6px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 90, color: '#fff' }}>{p.title || 'MARCH'}</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 330, textAlign: 'center', color: INK, lineHeight: '430px', position: 'relative' }}>
          {p.sub || '14'}
          <svg width="460" height="360" viewBox="0 0 460 360" style={{ position: 'absolute', left: 50, top: 40 }}>
            <ellipse cx="230" cy="180" rx="200" ry="150" fill="none" stroke={RED} strokeWidth="16" strokeLinecap="round" strokeDasharray="1120" strokeDashoffset={1120 * (1 - circ)} transform="rotate(-8 230 180)" />
          </svg>
        </div>
      </div>
      <Stickies items={p.items || []} words={words} t={t} fps={fps} />
    </>
  );
};

const ListScene = ({ p, frame, fps, t, words }) => (
  <div style={{ ...box, position: 'absolute', left: 120, top: 60, width: 840, minHeight: 760, borderRadius: 24, background: '#fffdf6', padding: '40px 50px', transform: `rotate(${-1.5 + Math.sin(frame / 14) * 0.6}deg)` }}>
    <div style={{ fontFamily: MONO, fontSize: 40, color: RED, letterSpacing: 3, borderBottom: '4px dashed #bbb', paddingBottom: 18, marginBottom: 26 }}>{p.title || 'NOTES'}</div>
    {(p.items || []).map((it, i) => {
      const f = Math.round((t - whenOf(words, it, i, t)) * fps);
      const on = f >= 0;
      const s = on ? spring({ frame: f, fps, config: { damping: 12, stiffness: 220 } }) : 0;
      return (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 26, marginBottom: 30, opacity: on ? 1 : 0.15 }}>
          <div style={{ width: 70, height: 70, border: `6px solid ${INK}`, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 56, color: RED, fontWeight: 900 }}><span style={{ transform: `scale(${s})` }}>✓</span></div>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 58, color: INK }}>{it.text}</div>
        </div>
      );
    })}
  </div>
);

const MAP = { dog: Dog, calendar: Calendar, phone: Phone };
const GENERIC = { emoji: EmojiScene, phone: PhoneScene, chat: ChatScene, calendar: CalendarScene, list: ListScene };

export const Prop = ({ name, frame, fps, t, words }) => {
  if (name && typeof name === 'object') {
    const G2 = GENERIC[name.type] || EmojiScene;
    return <G2 p={name} frame={frame} fps={fps} t={t} words={words} />;
  }
  const C = MAP[name];
  return C ? <C frame={frame} fps={fps} t={t} words={words} /> : null;
};
