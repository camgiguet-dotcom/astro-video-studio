// Format « classement officiel » : podium machine à sous + carte d'identité astrale + mini-scène.
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate, Easing } from 'remotion';
import { SIGNS, ORDER, G, INK, PAPER, YELLOW, RED, FONT, MONO, SYMBOL } from './zodiac.js';
import { Prop } from './props.jsx';
import { Beats, Stamp, LINE, beatTimes, at as atWord } from './lineart.jsx';
import { BgMusic } from './music.jsx';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const ROWH = 150;
const SPIN_SPEED = 15; // signes par seconde
const EASE_T = 0.5;

// ---------- timing helpers ----------
const sceneOf = (v, id) => v.scenes.find((s) => s.id === id);
const wordTime = (v, sceneId, word) => {
  const w = v.words.find((x) => x.scene === sceneId && x.w.toLowerCase().startsWith(word.toLowerCase()));
  const sc = sceneOf(v, sceneId);
  return w ? w.start : sc ? sc.end - 0.4 : 9999;
};
const isMystery = (story) => !!story.mystery;
// scène où le rouleau d'un rang s'arrête sur le vrai signe
const stopScene = (story, rank) => (isMystery(story) && rank === 1 ? 'reveal' : `r${rank}`);
const backOut = (u) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };

// position d'un rouleau (en nombre de cases) à l'instant t
function reelPos(t, stops, phase) {
  const free = (x) => x * SPIN_SPEED + phase;
  const targets = [];
  let prevT = null;
  for (const s of stops) {
    const idx = ORDER.indexOf(s.sign);
    if (prevT === null) {
      let T = Math.ceil(free(s.at - EASE_T)) + 5;
      T += ((idx - T) % 12 + 12) % 12;
      targets.push(T);
      prevT = T;
    } else {
      const T = prevT + 12 + (((idx - prevT) % 12) + 12) % 12;
      targets.push(T);
      prevT = T;
    }
  }
  if (!stops.length || t < stops[0].at - EASE_T) return { p: free(t), moving: true };
  for (let i = 0; i < stops.length; i++) {
    const a = stops[i].at - EASE_T;
    const from = i === 0 ? free(a) : targets[i - 1];
    if (t < stops[i].at) {
      const u = (t - a) / EASE_T;
      return { p: from + (targets[i] - from) * backOut(u), moving: true };
    }
    if (i === stops.length - 1 || t < stops[i + 1].at - EASE_T) return { p: targets[i], moving: false, landedAt: stops[i].at };
  }
  return { p: targets[targets.length - 1], moving: false };
}

// ---------- visual atoms ----------
export const Paper = ({ color = PAPER, glyphs = true, frame }) => (
  <AbsoluteFill style={{ background: color, overflow: 'hidden' }}>
    <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(0,0,0,0.05) 1.4px, transparent 1.6px)', backgroundSize: '22px 22px', opacity: 0.7 }} />
    {glyphs && (
      <div style={{ position: 'absolute', inset: -200, transform: `translateY(${(frame * 0.6) % 220}px)`, display: 'flex', flexWrap: 'wrap', gap: 0, opacity: 0.07 }}>
        {Array.from({ length: 140 }, (_, i) => (
          <div key={i} style={{ width: 220, height: 220, fontFamily: SYMBOL, fontSize: 90, textAlign: 'center', lineHeight: '220px', color: INK, transform: `translateX(${(Math.floor(i / 7) % 2) * 110}px)` }}>
            {G(SIGNS[ORDER[i % 12]].glyph)}
          </div>
        ))}
      </div>
    )}
  </AbsoluteFill>
);

export const SignBlock = ({ sign, width = 640, height = ROWH - 26 }) => {
  const s = SIGNS[sign];
  return (
    <div style={{
      width, height, background: s.color, color: s.ink, border: `6px solid ${INK}`, borderRadius: 18,
      display: 'flex', alignItems: 'center', gap: 22, padding: '0 28px', boxSizing: 'border-box',
      fontFamily: FONT, fontWeight: 800, fontSize: 70, letterSpacing: 1,
    }}>
      <span style={{ fontFamily: SYMBOL, fontSize: 64, width: 70, textAlign: 'center' }}>{G(s.glyph)}</span>
      {s.name}
    </div>
  );
};

const RankTile = ({ rank, lit, litAt, frame, fps }) => {
  const s = lit ? spring({ frame: frame - Math.round(litAt * fps), fps, config: { damping: 8, stiffness: 200 } }) : 0;
  return (
  <div style={{
    width: 128, height: ROWH - 26, background: lit ? '#f2b71f' : '#fff', border: `6px solid ${INK}`, borderRadius: lit ? 64 : 18,
    boxShadow: lit ? `0 0 0 8px #ffe48a, 8px 8px 0 8px ${INK}` : `8px 8px 0 ${INK}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    fontFamily: FONT, color: INK, boxSizing: 'border-box', transform: `scale(${lit ? 0.7 + 0.3 * s : 1}) rotateY(${lit ? (1 - s) * 360 : 0}deg)`,
  }}>
    <span style={{ fontSize: 26, fontWeight: 700, marginBottom: -12 }}>Nº</span>
    <span style={{ fontSize: 76, fontWeight: 800 }}>{rank}</span>
  </div>
  );
};

const Reel = ({ t, stops, phase, fps, frame }) => {
  const { p, moving, landedAt } = reelPos(t, stops, phase);
  const base = Math.floor(p);
  const off = p - base;
  const land = landedAt !== undefined ? spring({ frame: frame - Math.round(landedAt * fps), fps, config: { damping: 9, stiffness: 220 } }) : 1;
  return (
    <div style={{
      width: 680, height: ROWH, overflow: 'hidden', position: 'relative', borderRadius: 22,
      transform: `scale(${moving ? 1 : 0.94 + land * 0.06})`,
    }}>
      {[-1, 0, 1, 2].map((k) => {
        const sign = ORDER[(((base + k) % 12) + 12) % 12];
        return (
          <div key={k} style={{ position: 'absolute', left: 10, top: 13 + (k - off) * ROWH, filter: moving ? 'blur(1.6px)' : 'none' }}>
            <div style={{ boxShadow: `8px 8px 0 ${INK}`, borderRadius: 18 }}><SignBlock sign={sign} /></div>
          </div>
        );
      })}
    </div>
  );
};

const Header = ({ v, story, color = RED }) => (
  <div style={{ position: 'absolute', top: 120, width: '100%', display: 'flex', justifyContent: 'space-between', padding: '0 70px', boxSizing: 'border-box', fontFamily: MONO, fontSize: 26, color, letterSpacing: 3 }}>
    <span>THE ZODIAC REPORT</span>
    <span>{story.series} Nº {story.number}</span>
  </div>
);

export const Title = ({ story, frame, fps }) => (
  <div style={{ position: 'absolute', top: 210, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, color: INK, lineHeight: 0.95 }}>
    {story.title.map((line, i) => {
      const hi = i === 1;
      const pop0 = spring({ frame: frame - i * 4, fps, config: { damping: hi ? 9 : 12, stiffness: hi ? 260 : 180 } });
      const pop = hi ? 2.4 - 1.4 * pop0 : pop0;
      return (
        <div key={i} style={{ whiteSpace: 'nowrap', fontSize: Math.min(hi ? 150 : 104, Math.floor((hi ? 880 : 960) / (line.length * 0.46 + 0.4))), transform: `scale(${hi && pop0 < 0.02 ? 0 : pop}) rotate(${hi ? -2 + Math.sin(frame / 7) * 1.2 : 0}deg)`, margin: hi ? '10px 0' : 0 }}>
          <span style={{ background: hi ? YELLOW : 'transparent', padding: hi ? '0 26px' : 0, border: hi ? `6px solid ${INK}` : 'none', borderRadius: 16, boxShadow: hi ? `10px 10px 0 ${INK}` : 'none' }}>{line}</span>
        </div>
      );
    })}
  </div>
);

const podiumStops = (v, story) => [1, 2, 3].map((rank) => {
  const r = story.ranks.find((x) => x.rank === rank);
  const sid = stopScene(story, rank);
  const stops = r.fake
    ? [{ at: wordTime(v, `r${rank}`, SIGNS[r.fake].name), sign: r.fake }, { at: wordTime(v, sid, SIGNS[r.sign].name), sign: r.sign }]
    : [{ at: wordTime(v, sid, SIGNS[r.sign].name), sign: r.sign }];
  return { rank, stops };
});

export const Cta = ({ text, from, to, t, fps, color = YELLOW }) => {
  if (t < from || t > to) return null;
  const s = spring({ frame: Math.round((t - from) * fps), fps, config: { damping: 10, stiffness: 220 } });
  const wob = Math.sin(t * 8) * 2;
  return (
    <div style={{ position: 'absolute', top: 1235, width: '100%', display: 'flex', justifyContent: 'center' }}>
      <div style={{ transform: `scale(${s}) rotate(${wob}deg)`, background: color, border: `6px solid ${INK}`, borderRadius: 60, padding: '16px 44px', boxShadow: `8px 8px 0 ${INK}`, fontFamily: FONT, fontWeight: 800, fontSize: 54, color: INK }}>{text}</div>
    </div>
  );
};

const Podium = ({ v, story, frame, fps }) => {
  const t = frame / fps;
  const rows = podiumStops(v, story);
  return (
    <>
      <Title story={story} frame={frame} fps={fps} />
      <div style={{ position: 'absolute', top: 700, left: 70, display: 'flex', flexDirection: 'column', gap: 34 }}>
        {rows.map(({ rank, stops }) => {
          const litAt = stops[stops.length - 1].at;
          const lit = t >= litAt;
          return (
            <div key={rank} style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
              <RankTile rank={rank} lit={lit} litAt={litAt} frame={frame} fps={fps} />
              <Reel t={t} stops={stops} phase={rank * 4.3} fps={fps} frame={frame} />
            </div>
          );
        })}
      </div>
    </>
  );
};

// ---------- n°1 mystère : dossier confidentiel ----------
export const DarkBg = ({ frame }) => (
  <AbsoluteFill style={{ background: '#17151c', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', inset: -200, transform: `translateY(${(frame * 0.5) % 220}px)`, display: 'flex', flexWrap: 'wrap', opacity: 0.06 }}>
      {Array.from({ length: 140 }, (_, i) => (
        <div key={i} style={{ width: 220, height: 220, fontFamily: FONT, fontWeight: 800, fontSize: 110, textAlign: 'center', lineHeight: '220px', color: '#fff', transform: `translateX(${(Math.floor(i / 7) % 2) * 110}px)` }}>?</div>
      ))}
    </div>
  </AbsoluteFill>
);

const SecretHeader = ({ frame, fps, local }) => {
  const s = spring({ frame: local, fps, config: { damping: 11, stiffness: 200 } });
  return (
    <div style={{ position: 'absolute', top: 200, left: 90, right: 90, display: 'flex', alignItems: 'center', justifyContent: 'space-between', transform: `scale(${s})` }}>
      <div style={{ width: 110, height: 110, borderRadius: 55, border: `6px solid ${LINE}`, color: LINE, fontFamily: FONT, fontWeight: 800, fontSize: 80, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>?</div>
      <div style={{ background: RED, color: '#fff', fontFamily: FONT, fontWeight: 800, fontSize: 70, padding: '6px 40px', borderRadius: 12, letterSpacing: 6, transform: `rotate(${Math.sin(frame / 6) * 1.5}deg)` }}>CLASSIFIED</div>
      <div style={{ width: 110, height: 110, borderRadius: 55, background: YELLOW, border: `6px solid ${INK}`, fontFamily: FONT, fontWeight: 800, fontSize: 60, color: INK, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', lineHeight: 0.9 }}><span style={{ fontSize: 24 }}>Nº</span>1</div>
    </div>
  );
};

const MysteryCard = ({ v, story, r, frame, fps }) => {
  const sc = sceneOf(v, 'r1clues');
  const t = frame / fps;
  const local = frame - Math.round(sc.start * fps);
  const s = SIGNS[r.sign];
  const words = v.words.filter((w) => w.scene === 'r1clues');
  const inn = spring({ frame: local, fps, config: { damping: 13, stiffness: 150 } });
  const fields = [['ELEMENT', s.element], ['MODE', s.mode], ['RULING PLANET', s.planet]];
  return (
    <AbsoluteFill>
      <DarkBg frame={frame} />
      <SecretHeader frame={frame} fps={fps} local={local} />
      <div style={{ position: 'absolute', top: 420, left: 90, width: 900, transform: `translateY(${(1 - inn) * 900}px) rotate(${(1 - inn) * 8 - 1.5}deg)`, background: '#fbf7ef', border: `6px solid ${INK}`, borderRadius: 30, padding: 40, boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 24, color: RED, letterSpacing: 2, borderBottom: '3px dashed #bbb', paddingBottom: 14, marginBottom: 22 }}>
          <span>TOP SECRET FILE</span><span>Nº ??/12</span>
        </div>
        <div style={{ display: 'flex', gap: 36 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: MONO, fontSize: 22, color: '#777', letterSpacing: 2 }}>SIGN</div>
            <div style={{ height: 50, width: 330, background: INK, marginBottom: 18, borderRadius: 4 }} />
            {fields.map(([label, value], i) => {
              const when = atWord(words, value, sc.start + 1 + i * 1.2);
              const on = t >= when;
              const pop = on ? spring({ frame: Math.round((t - when) * fps), fps, config: { damping: 9, stiffness: 220 } }) : 0;
              return (
                <div key={label} style={{ marginBottom: 14 }}>
                  <div style={{ fontFamily: MONO, fontSize: 22, color: '#777', letterSpacing: 2 }}>{label}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, height: 56 }}>
                    {on ? <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 48, color: INK, background: YELLOW, padding: '0 10px', transform: `scale(${pop})` }}>{value}</span> : <div style={{ height: 44, width: 240, background: INK, borderRadius: 4 }} />}
                    {on && <span style={{ color: RED, fontSize: 50, fontWeight: 900, transform: `scale(${pop})` }}>✓</span>}
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ width: 250, height: 320, background: INK, border: `6px solid ${INK}`, borderRadius: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 220, color: '#fff', transform: `rotate(${Math.sin(frame / 8) * 3}deg)` }}>?</div>
        </div>
      </div>
      <div style={{ position: 'absolute', top: 1060, left: 90, width: 900, background: '#fff', border: `6px solid ${INK}`, borderRadius: 26, padding: '22px 36px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'space-between', transform: `translateX(${(1 - inn) * -1100}px)` }}>
        <div>
          <div style={{ fontFamily: MONO, fontSize: 26, color: RED, letterSpacing: 3, marginBottom: 10 }}>{story.trait}</div>
          <div style={{ display: 'flex', gap: 12 }}>{[1, 2, 3, 4, 5].map((k) => <div key={k} style={{ width: 86, height: 48, borderRadius: 10, border: `5px solid ${INK}`, background: local > 20 + k * 6 ? RED : '#fff' }} />)}</div>
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 110, color: RED }}>5/5</div>
      </div>
      <Stamp text="OFF THE CHARTS" t={t} when={sc.start + 2.2} fps={fps} x={430} y={1010} size={50} rot={-8} />
    </AbsoluteFill>
  );
};

const MysteryStory = ({ v, story, r, frame, fps }) => {
  const sc = sceneOf(v, 'r1story');
  const t = frame / fps;
  const local = frame - Math.round(sc.start * fps);
  const words = v.words.filter((w) => w.scene === 'r1story');
  const beats = r.prop?.beats || [{ type: 'person', mood: 'smug' }];
  return (
    <AbsoluteFill>
      <DarkBg frame={frame} />
      <SecretHeader frame={frame} fps={fps} local={local} />
      <div style={{ position: 'absolute', top: 360, left: 0, width: 1080, height: 900 }}>
        <Beats beats={beats} t={t} fps={fps} frame={frame} words={words} start={sc.start} end={sc.end} Fallback={() => null} />
      </div>
    </AbsoluteFill>
  );
};

export const Notification = ({ at, fps, frame, title, sub }) => {
  const f = frame - Math.round(at * fps);
  if (f < 0 || f > fps * 2.4) return null;
  const inn = spring({ frame: f, fps, config: { damping: 14, stiffness: 200 } });
  const out = interpolate(f, [fps * 2.0, fps * 2.4], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', top: 70 + (inn - 1) * 200 - out * 260, left: 120, width: 840, background: '#fff', border: `6px solid ${INK}`, borderRadius: 30, boxShadow: `10px 10px 0 ${INK}`, padding: '24px 30px', display: 'flex', gap: 26, alignItems: 'center', fontFamily: FONT, transform: `rotate(${Math.sin(f / 2) * (f < 12 ? 2 : 0)}deg)` }}>
      <div style={{ width: 84, height: 84, borderRadius: 22, background: RED, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 52 }}>🔔</div>
      <div>
        <div style={{ fontSize: 52, fontWeight: 800, color: INK }}>{title}</div>
        <div style={{ fontSize: 36, fontWeight: 600, color: '#555' }}>{sub}</div>
      </div>
    </div>
  );
};

// ---------- card view ----------
export const IdCard = ({ sign, rank, frame, fps }) => {
  const s = SIGNS[sign];
  const inn = spring({ frame, fps, config: { damping: 13, stiffness: 150 } });
  const Field = ({ label, value, hi }) => (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontFamily: MONO, fontSize: 22, color: '#777', letterSpacing: 2 }}>{label}</div>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 46, color: INK }}><span style={{ background: hi ? YELLOW : 'transparent', padding: hi ? '0 10px' : 0 }}>{value}</span></div>
    </div>
  );
  return (
    <div style={{ position: 'absolute', top: 470, left: 90, width: 900, transform: `translateY(${(1 - inn) * 900}px) rotate(${(1 - inn) * 8 - 1.5}deg)`, background: '#fbf7ef', border: `6px solid ${INK}`, borderRadius: 30, boxShadow: `14px 14px 0 ${INK}`, padding: 40, boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 24, color: '#666', letterSpacing: 2, borderBottom: '3px dashed #bbb', paddingBottom: 14, marginBottom: 22 }}>
        <span>ASTRAL ID CARD</span><span>Nº {String(s.n).padStart(2, '0')}/12</span>
      </div>
      <div style={{ display: 'flex', gap: 36 }}>
        <div style={{ flex: 1 }}>
          <Field label="SIGN" value={s.name} />
          <Field label="DATES" value={s.dates} />
          <Field label="ELEMENT" value={s.element} hi />
          <Field label="RULING PLANET" value={s.planet} hi />
        </div>
        <div style={{ width: 250, height: 300, background: s.color, border: `6px solid ${INK}`, borderRadius: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SYMBOL, fontSize: 190, color: s.ink }}>{G(s.glyph)}</div>
      </div>
    </div>
  );
};

export const Meter = ({ trait, level, frame, fps }) => {
  const inn = spring({ frame: frame - 8, fps, config: { damping: 14, stiffness: 160 } });
  return (
    <div style={{ position: 'absolute', top: 1100, left: 90, width: 900, transform: `translateX(${(1 - inn) * -1100}px)`, background: '#fff', border: `6px solid ${INK}`, borderRadius: 26, boxShadow: `12px 12px 0 ${INK}`, padding: '26px 36px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div>
        <div style={{ fontFamily: MONO, fontSize: 26, color: RED, letterSpacing: 3, marginBottom: 12 }}>{trait}</div>
        <div style={{ display: 'flex', gap: 14 }}>
          {[1, 2, 3, 4, 5].map((k) => {
            const on = frame > 18 + k * 7 && k <= level;
            return <div key={k} style={{ width: 92, height: 52, borderRadius: 12, border: `5px solid ${INK}`, background: on ? RED : '#fff', transform: `scale(${on ? 1 : 0.92})` }} />;
          })}
        </div>
      </div>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 120, color: RED }}>{Math.min(level, Math.max(0, Math.floor((frame - 18) / 7)))}/5</div>
    </div>
  );
};

const CardView = ({ v, story, r, frame, fps }) => {
  const sc = sceneOf(v, `r${r.rank}story`);
  const f0 = Math.round(sc.start * fps);
  const f1 = Math.round(sc.end * fps);
  const local = frame - f0;
  const split = Math.round((sc.end - sc.start) * 0.42 * fps); // carte ID puis mini-scène
  const s = SIGNS[r.sign];
  const toScene = spring({ frame: local - split, fps, config: { damping: 15, stiffness: 140 } });
  const headPop = spring({ frame: local, fps, config: { damping: 11, stiffness: 200 } });
  return (
    <AbsoluteFill>
      <Paper color={s.color} frame={frame} />
      <div style={{ position: 'absolute', top: 210, left: 90, right: 90, display: 'flex', alignItems: 'center', justifyContent: 'space-between', transform: `scale(${headPop})` }}>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 130, color: s.ink, display: 'flex', alignItems: 'center', gap: 20 }}>
          <span style={{ fontFamily: SYMBOL, fontSize: 120 }}>{G(s.glyph)}</span>{s.name}
        </div>
        <div style={{ width: 150, height: 150, borderRadius: 75, background: YELLOW, border: `6px solid ${INK}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 800, color: INK, boxShadow: `8px 8px 0 ${INK}` }}>
          <span style={{ fontSize: 28, marginBottom: -14 }}>Nº</span><span style={{ fontSize: 86 }}>{r.rank}</span>
        </div>
      </div>
      <div style={{ opacity: 1 - toScene, transform: `translateY(${toScene * -300}px)` }}>
        <IdCard sign={r.sign} rank={r.rank} frame={local} fps={fps} />
        <Meter trait={story.trait} level={r.level} frame={local} fps={fps} />
      </div>
      {local >= split - 2 && (
        <div style={{ position: 'absolute', top: 420, left: 0, width: 1080, height: 900, transform: `translateY(${(1 - toScene) * 1200}px)` }}>
          {r.prop && r.prop.beats ? (
            <div style={{ position: 'absolute', left: 40, top: -30, width: 1000, height: 930, background: '#17151c', border: `6px solid ${INK}`, borderRadius: 40, boxShadow: `14px 14px 0 ${INK}`, overflow: 'hidden' }}>
              <div style={{ position: 'absolute', left: -40, top: 0, width: 1080, height: 900 }}>
                <Beats beats={r.prop.beats} t={frame / fps} fps={fps} frame={frame} words={v.words.filter((w) => w.scene === sc.id)} start={sc.start + (sc.end - sc.start) * 0.42} end={sc.end} Fallback={({ p }) => <Prop name={p} frame={local - split} fps={fps} t={frame / fps} words={v.words.filter((w) => w.scene === sc.id)} />} />
              </div>
            </div>
          ) : (
            <Prop name={r.prop} frame={local - split} fps={fps} sign={s} words={v.words.filter((w) => w.scene === sc.id)} t0={sc.start} t={frame / fps} />
          )}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------- captions ----------
// Sous-titres : groupes de 3 mots max, jamais à cheval sur deux phrases (coupure aux pauses),
// mots recollés (« twenty » + « -one »), toujours au-dessus de tout, sans gros sautillement.
export const captionGroups = (words) => {
  const merged = [];
  for (const w of words) {
    const prev = merged[merged.length - 1];
    if (prev && prev.scene === w.scene && /^[-'’]/.test(w.w)) {
      merged[merged.length - 1] = { ...prev, w: prev.w + w.w, end: w.end };
    } else merged.push({ ...w });
  }
  const groups = [];
  let g = [];
  merged.forEach((w, i) => {
    const prev = merged[i - 1];
    const brk = g.length >= 3 || (prev && (prev.scene !== w.scene || prev.p || w.start - prev.end >= 0.22));
    if (brk && g.length) { groups.push(g); g = []; }
    g.push(w);
  });
  if (g.length) groups.push(g);
  return groups;
};
const groupCache = new WeakMap();

export const Captions = ({ v, frame, fps }) => {
  const t = frame / fps;
  if (!groupCache.has(v)) groupCache.set(v, captionGroups(v.words));
  const groups = groupCache.get(v);
  const gi = groups.findIndex((g, i) => t >= g[0].start - 0.05 && t < (groups[i + 1] ? groups[i + 1][0].start - 0.05 : g[g.length - 1].end + 0.6));
  if (gi < 0) return null;
  const group = groups[gi];
  const cur = [...group].reverse().find((w) => t >= w.start - 0.03) || group[0];
  const pop = spring({ frame: frame - Math.round((group[0].start - 0.05) * fps), fps, config: { damping: 16, stiffness: 260 } });
  const chars = group.reduce((n, w) => n + w.w.length, 0);
  const fs = chars > 24 ? 58 : chars > 18 ? 66 : 74;
  return (
    <div style={{ position: 'absolute', top: 1430, width: '100%', display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - pop) * 14}px)`, opacity: Math.min(1, pop * 2), zIndex: 1000 }}>
      <div style={{ display: 'flex', gap: 12, background: '#fff', border: `6px solid ${INK}`, borderRadius: 22, padding: '14px 22px', boxShadow: `8px 8px 0 ${INK}` }}>
        {group.map((w, i) => (
          <span key={i} style={{ fontFamily: FONT, fontWeight: 800, fontSize: fs, color: INK, whiteSpace: 'nowrap', padding: '0 10px', borderRadius: 10, background: w === cur ? YELLOW : 'transparent' }}>{w.w}</span>
        ))}
      </div>
    </div>
  );
};

// ---------- sound design ----------
export const Sfx = ({ name, at, fps, volume = 0.5 }) => (
  <Sequence from={Math.max(0, Math.round(at * fps))} durationInFrames={fps * 2} layout="none">
    <Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} />
  </Sequence>
);

// confettis de la révélation
export const Confetti = ({ t, at, fps }) => {
  if (t < at || t > at + 3) return null;
  const k = t - at;
  const cols = [YELLOW, RED, '#2f7bff', '#3fbf6f', '#ff9ec4', '#fff'];
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {Array.from({ length: 70 }, (_, i) => {
        const ang = ((i * 137.5) % 360) * Math.PI / 180;
        const sp = 700 + (i % 7) * 160;
        const x = 540 + Math.cos(ang) * sp * k;
        const y = 900 + Math.sin(ang) * sp * k * 0.8 + 900 * k * k;
        return <div key={i} style={{ position: 'absolute', left: x, top: y, width: 26, height: 14, background: cols[i % cols.length], transform: `rotate(${i * 40 + k * 720}deg)`, opacity: 1 - k / 3 }} />;
      })}
    </AbsoluteFill>
  );
};

export const Ranking = ({ v, story, voice }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const mystery = isMystery(story);
  const cur = v.scenes.find((s) => t >= s.start && t < s.end) || v.scenes[v.scenes.length - 1];
  const r1 = story.ranks.find((r) => r.rank === 1);

  // quelle vue ?
  let view = 'podium';
  let cardRank = null;
  const m = /^r(\d)story$/.exec(cur.id);
  if (m) {
    cardRank = story.ranks.find((r) => r.rank === +m[1]);
    view = mystery && cardRank.rank === 1 ? 'mystory' : 'card';
  }
  if (cur.id === 'r1clues') view = 'clues';

  // moments clés
  const viewStarts = [...new Set(v.scenes.filter((s) => /story$|clues$/.test(s.id)).flatMap((s) => [s.start, s.end]))];
  const rows = podiumStops(v, story);
  const stopsAt = rows.flatMap((r) => r.stops.map((s) => s.at)).filter((x) => x < 9000);
  const firstStop = Math.min(...stopsAt);
  const fakeR = story.ranks.find((r) => r.fake);
  const notifAt = fakeR ? wordTime(v, `r${fakeR.rank}`, 'wait') : null;
  const revealAt = mystery ? wordTime(v, 'reveal', SIGNS[r1.sign].name) : null;
  const beatStarts = story.ranks.flatMap((r) => {
    const sc = sceneOf(v, `r${r.rank}story`);
    if (!sc || !r.prop?.beats) return [];
    const st = mystery && r.rank === 1 ? sc.start : sc.start + (sc.end - sc.start) * 0.42;
    return beatTimes(r.prop.beats, v.words.filter((w) => w.scene === sc.id), st, sc.end).slice(1);
  });
  const stampTimes = story.ranks.flatMap((r) => (r.prop?.beats || []).filter((b) => b.stampAt).map((b) => wordTime(v, `r${r.rank}story`, b.stampAt)));
  if (mystery) stampTimes.push(sceneOf(v, 'r1clues').start + 2.2);
  if (revealAt) stampTimes.push(revealAt + 0.5);

  // caméra : petits « coups de zoom » sur les moments forts + secousse sur les tampons
  const bumps = [...stopsAt, ...beatStarts, ...(revealAt ? [revealAt] : [])];
  let zoom = 1;
  for (const b of bumps) { const d = t - b; if (d >= 0 && d < 0.5) zoom += 0.045 * Math.exp(-d * 9) * Math.sin(Math.min(1, d * 12) * Math.PI / 2); }
  let shake = 0;
  for (const b of stampTimes) { const d = t - b; if (d >= 0 && d < 0.35) shake += 14 * (1 - d / 0.35); }
  const drift = Math.sin(t * 0.7) * 0.008;
  const camera = `scale(${zoom + drift}) translate(${Math.sin(frame * 2.1) * shake}px, ${Math.cos(frame * 1.7) * shake}px)`;

  const revealed = revealAt && t >= revealAt;
  const podiumBg = revealed ? YELLOW : PAPER;
  const dark = view === 'clues' || view === 'mystory';

  const sc2 = sceneOf(v, 'r2'); const sc1 = sceneOf(v, 'r1');
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <AbsoluteFill style={{ transform: camera }}>
        {view === 'card' && <CardView v={v} story={story} r={cardRank} frame={frame} fps={fps} />}
        {view === 'clues' && <MysteryCard v={v} story={story} r={r1} frame={frame} fps={fps} />}
        {view === 'mystory' && <MysteryStory v={v} story={story} r={r1} frame={frame} fps={fps} />}
        {view === 'podium' && (
          <AbsoluteFill>
            <Paper frame={frame} color={podiumBg} />
            <Podium v={v} story={story} frame={frame} fps={fps} />
            {sc2 && <Cta text="💬 COMMENT YOUR SIGN" from={sc2.start} to={sc2.end} t={t} fps={fps} />}
            {sc1 && <Cta text="➕ FOLLOW FOR MORE" from={sc1.start} to={sc1.end} t={t} fps={fps} color="#fff" />}
            {revealed && <Stamp text="IDENTIFIED" t={t} when={revealAt + 0.5} fps={fps} x={230} y={1210} size={96} rot={-7} />}
            {mystery && sceneOf(v, 'reveal') && t >= sceneOf(v, 'reveal').start && !revealed && <Cta text="🤔 DID YOU GUESS?" from={sceneOf(v, 'reveal').start} to={revealAt} t={t} fps={fps} />}
          </AbsoluteFill>
        )}
      </AbsoluteFill>
      <Header v={v} story={story} color={dark ? LINE : cardRank && view === 'card' ? SIGNS[cardRank.sign].ink : RED} />
      {notifAt && <Notification at={notifAt} fps={fps} frame={frame} title="CHANGE OF MIND" sub={`${SIGNS[fakeR.fake].name} → ${SIGNS[fakeR.sign].name}`} />}
      {revealAt && <Confetti t={t} at={revealAt} fps={fps} />}
      {revealAt && t >= revealAt && t < revealAt + 0.12 && <AbsoluteFill style={{ background: '#fff', opacity: 0.8 }} />}
      {viewStarts.map((c) => {
        const u = ((t - c) * fps + 7) / 14;
        if (u <= 0 || u >= 1) return null;
        return <div key={'wipe' + c} style={{ position: 'absolute', top: -200, left: 0, width: 1500, height: 2400, background: YELLOW, borderLeft: `14px solid ${INK}`, transform: `translateX(${1200 - u * 2900}px) rotate(8deg)` }} />;
      })}

      <Captions v={v} frame={frame} fps={fps} />
      <Audio src={staticFile(voice)} />
      <BgMusic v={v} story={story} />
      {[0, 1.2, 2.4].filter((x) => x < firstStop - 0.6).map((x) => <Sfx key={x} name="spin" at={x} fps={fps} volume={0.35} />)}
      {stopsAt.map((x) => <Sfx key={'s' + x} name="spin" at={x - 1.1} fps={fps} volume={0.35} />)}
      {stopsAt.map((x) => <Sfx key={'d' + x} name="ding" at={x} fps={fps} volume={0.45} />)}
      {viewStarts.map((x) => <Sfx key={'w' + x} name="whoosh" at={x - 0.15} fps={fps} volume={0.5} />)}
      {beatStarts.map((x) => <Sfx key={'b' + x} name="pop" at={x} fps={fps} volume={0.5} />)}
      {stampTimes.map((x) => <Sfx key={'st' + x} name="stamp" at={x} fps={fps} volume={0.7} />)}
      {notifAt && <Sfx name="notif" at={notifAt} fps={fps} volume={0.6} />}
      {revealAt && <Sfx name="tada" at={revealAt} fps={fps} volume={0.7} />}
      {story.ranks.filter((r) => !(mystery && r.rank === 1)).map((r) => {
        const sc = sceneOf(v, `r${r.rank}story`);
        return sc ? <Sfx key={'p' + r.rank} name="pop" at={sc.start + (sc.end - sc.start) * 0.42} fps={fps} volume={0.6} /> : null;
      })}
    </AbsoluteFill>
  );
};
