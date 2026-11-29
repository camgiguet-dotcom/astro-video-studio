// Format « classement officiel » : podium machine à sous + carte d'identité astrale + mini-scène.
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate, Easing } from 'remotion';
import { SIGNS, ORDER, G, INK, PAPER, YELLOW, RED, FONT, MONO, SYMBOL } from './zodiac.js';
import { Prop } from './props.jsx';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const ROWH = 150;
const SPIN_SPEED = 15; // signes par seconde
const EASE_T = 0.5;

// ---------- timing helpers ----------
const sceneOf = (v, id) => v.scenes.find((s) => s.id === id);
const wordTime = (v, sceneId, word) => {
  const w = v.words.find((x) => x.scene === sceneId && x.w.toLowerCase().startsWith(word.toLowerCase()));
  return w ? w.start : sceneOf(v, sceneId).end - 0.4;
};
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
const Paper = ({ color = PAPER, glyphs = true, frame }) => (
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

const SignBlock = ({ sign, width = 640, height = ROWH - 26 }) => {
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

const RankTile = ({ rank, lit }) => (
  <div style={{
    width: 128, height: ROWH - 26, background: lit ? YELLOW : '#fff', border: `6px solid ${INK}`, borderRadius: 18,
    boxShadow: `8px 8px 0 ${INK}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    fontFamily: FONT, color: INK, boxSizing: 'border-box',
  }}>
    <span style={{ fontSize: 26, fontWeight: 700, marginBottom: -12 }}>Nº</span>
    <span style={{ fontSize: 76, fontWeight: 800 }}>{rank}</span>
  </div>
);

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

const Title = ({ story, frame, fps }) => (
  <div style={{ position: 'absolute', top: 210, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, color: INK, lineHeight: 0.95 }}>
    {story.title.map((line, i) => {
      const pop = spring({ frame: frame - i * 5, fps, config: { damping: 12, stiffness: 180 } });
      const hi = i === 1;
      return (
        <div key={i} style={{ whiteSpace: 'nowrap', fontSize: Math.min(hi ? 150 : 104, Math.floor((hi ? 880 : 960) / (line.length * 0.46 + 0.4))), transform: `scale(${pop}) rotate(${hi ? -2 : 0}deg)`, margin: hi ? '10px 0' : 0 }}>
          <span style={{ background: hi ? YELLOW : 'transparent', padding: hi ? '0 26px' : 0, border: hi ? `6px solid ${INK}` : 'none', borderRadius: 16, boxShadow: hi ? `10px 10px 0 ${INK}` : 'none' }}>{line}</span>
        </div>
      );
    })}
  </div>
);

const Podium = ({ v, story, frame, fps }) => {
  const t = frame / fps;
  const rows = [1, 2, 3].map((rank) => {
    const r = story.ranks.find((x) => x.rank === rank);
    const sid = `r${rank}`;
    const stops = r.fake
      ? [{ at: wordTime(v, sid, SIGNS[r.fake].name), sign: r.fake }, { at: wordTime(v, sid, SIGNS[r.sign].name), sign: r.sign }]
      : [{ at: wordTime(v, sid, SIGNS[r.sign].name), sign: r.sign }];
    return { rank, stops };
  });
  return (
    <>
      <Title story={story} frame={frame} fps={fps} />
      <div style={{ position: 'absolute', top: 700, left: 70, display: 'flex', flexDirection: 'column', gap: 34 }}>
        {rows.map(({ rank, stops }) => {
          const lit = t >= stops[stops.length - 1].at;
          return (
            <div key={rank} style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
              <RankTile rank={rank} lit={lit} />
              <Reel t={t} stops={stops} phase={rank * 4.3} fps={fps} frame={frame} />
            </div>
          );
        })}
      </div>
    </>
  );
};

const Notification = ({ at, fps, frame, title, sub }) => {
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
const IdCard = ({ sign, rank, frame, fps }) => {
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

const Meter = ({ trait, level, frame, fps }) => {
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
          <Prop name={r.prop} frame={local - split} fps={fps} sign={s} words={v.words.filter((w) => w.scene === sc.id)} t0={sc.start} t={frame / fps} />
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------- captions ----------
const Captions = ({ v, frame, fps, dark }) => {
  const t = frame / fps;
  const idx = v.words.findIndex((w, i) => t >= w.start - 0.03 && t < (v.words[i + 1]?.start ?? w.end + 0.5) - 0.03);
  if (idx < 0) return null;
  const cur = v.words[idx];
  const sceneWords = v.words.filter((w) => w.scene === cur.scene);
  const k = sceneWords.indexOf(cur);
  const g0 = Math.floor(k / 3) * 3;
  const group = sceneWords.slice(g0, g0 + 3);
  const pop = spring({ frame: frame - Math.round(group[0].start * fps), fps, config: { damping: 13, stiffness: 240 } });
  return (
    <div style={{ position: 'absolute', top: 1420, width: '100%', display: 'flex', justifyContent: 'center', transform: `scale(${0.85 + pop * 0.15})` }}>
      <div style={{ display: 'flex', gap: 14, background: '#fff', border: `5px solid ${INK}`, borderRadius: 20, padding: '14px 22px', boxShadow: `8px 8px 0 ${INK}` }}>
        {group.map((w, i) => (
          <span key={i} style={{ fontFamily: FONT, fontWeight: 800, fontSize: 74, color: INK, padding: '0 10px', borderRadius: 10, background: w === cur ? YELLOW : 'transparent' }}>{w.w}</span>
        ))}
      </div>
    </div>
  );
};

// ---------- sound design ----------
const Sfx = ({ name, at, fps, volume = 0.5 }) => (
  <Sequence from={Math.max(0, Math.round(at * fps))} durationInFrames={fps * 2} layout="none">
    <Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} />
  </Sequence>
);

export const Ranking = ({ v, story, voice }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const story_ = story;
  const cardRank = story_.ranks.find((r) => {
    const sc = sceneOf(v, `r${r.rank}story`);
    return t >= sc.start && t < sc.end;
  });
  // transition flash/wipe at each view change
  const cuts = story_.ranks.flatMap((r) => [sceneOf(v, `r${r.rank}story`).start, sceneOf(v, `r${r.rank}story`).end]);
  const stopsAt = story_.ranks.flatMap((r) => {
    const sid = `r${r.rank}`;
    return r.fake ? [wordTime(v, sid, SIGNS[r.fake].name), wordTime(v, sid, SIGNS[r.sign].name)] : [wordTime(v, sid, SIGNS[r.sign].name)];
  });
  const firstStop = Math.min(...stopsAt);
  const fakeR = story_.ranks.find((r) => r.fake);
  const notifAt = fakeR ? wordTime(v, `r${fakeR.rank}`, 'wait') : null;
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      {cardRank ? (
        <CardView v={v} story={story_} r={cardRank} frame={frame} fps={fps} />
      ) : (
        <AbsoluteFill>
          <Paper frame={frame} />
          <Podium v={v} story={story_} frame={frame} fps={fps} />
        </AbsoluteFill>
      )}
      <Header v={v} story={story_} color={cardRank ? SIGNS[cardRank.sign].ink : RED} />
      {notifAt && <Notification at={notifAt} fps={fps} frame={frame} title="CHANGE OF MIND" sub={`${SIGNS[fakeR.fake].name} → ${SIGNS[fakeR.sign].name}`} />}
      <Captions v={v} frame={frame} fps={fps} />
      {cuts.map((c) => {
        const u = ((t - c) * fps + 7) / 14;
        if (u <= 0 || u >= 1) return null;
        return <div key={'wipe' + c} style={{ position: 'absolute', top: -200, left: 0, width: 1500, height: 2400, background: YELLOW, borderLeft: `14px solid ${INK}`, transform: `translateX(${1200 - u * 2900}px) rotate(8deg)` }} />;
      })}

      <Audio src={staticFile(voice)} />
      {[0, 1.2, 2.4].filter((x) => x < firstStop - 0.6).map((x) => <Sfx key={x} name="spin" at={x} fps={fps} volume={0.35} />)}
      {stopsAt.map((x) => <Sfx key={'s' + x} name="spin" at={x - 1.1} fps={fps} volume={0.35} />)}
      {stopsAt.map((x) => <Sfx key={'d' + x} name="ding" at={x} fps={fps} volume={0.45} />)}
      {cuts.map((x) => <Sfx key={'w' + x} name="whoosh" at={x - 0.15} fps={fps} volume={0.5} />)}
      {notifAt && <Sfx name="notif" at={notifAt} fps={fps} volume={0.6} />}
      {story_.ranks.map((r) => {
        const sc = sceneOf(v, `r${r.rank}story`);
        return <Sfx key={'p' + r.rank} name="pop" at={sc.start + (sc.end - sc.start) * 0.42} fps={fps} volume={0.6} />;
      })}
    </AbsoluteFill>
  );
};
