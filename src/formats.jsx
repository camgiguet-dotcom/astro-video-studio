// Formats quotidiens en plus du classement : Horoscope du jour, Everything about [sign], Cartes de tarot.
import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { SIGNS, ORDER, G, INK, PAPER, YELLOW, RED, FONT, MONO, SYMBOL } from './zodiac.js';
import { Paper, Captions, Sfx, IdCard, DarkBg, Confetti, Cta } from './Ranking.jsx';
import { Beats, Stamp, LINE, at as atWord } from './lineart.jsx';
import { Prop } from './props.jsx';
import { BgMusic } from './music.jsx';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const sceneOf = (v, id) => v.scenes.find((s) => s.id === id);
const wordsOf = (v, id) => v.words.filter((w) => w.scene === id);
const wordAt = (v, id, w, fb) => atWord(wordsOf(v, id), w, fb);
const useT = () => { const frame = useCurrentFrame(); const { fps } = useVideoConfig(); return { frame, fps, t: frame / fps }; };
const curScene = (v, t) => v.scenes.find((s) => t >= s.start && t < s.end) || v.scenes[v.scenes.length - 1];
const pop = (t, when, fps, cfg = { damping: 11, stiffness: 220 }) => (t < when ? 0 : spring({ frame: Math.round((t - when) * fps), fps, config: cfg }));

// ---------- roue du zodiaque ----------
export const Wheel = ({ size = 760, rot = 0, hi = null, center = null, dim = false }) => {
  const r = size / 2;
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} viewBox={`${-r} ${-r} ${size} ${size}`} style={{ transform: `rotate(${rot}deg)` }}>
        {ORDER.map((k, i) => {
          const a0 = ((i * 30 - 90 - 15) * Math.PI) / 180, a1 = ((i * 30 - 90 + 15) * Math.PI) / 180;
          const R = r - 8, rr = r * 0.52;
          const p = `M${Math.cos(a0) * rr} ${Math.sin(a0) * rr} L${Math.cos(a0) * R} ${Math.sin(a0) * R} A${R} ${R} 0 0 1 ${Math.cos(a1) * R} ${Math.sin(a1) * R} L${Math.cos(a1) * rr} ${Math.sin(a1) * rr} A${rr} ${rr} 0 0 0 ${Math.cos(a0) * rr} ${Math.sin(a0) * rr}Z`;
          const on = hi === k;
          return <path key={k} d={p} fill={dim && !on ? '#3a3640' : SIGNS[k].color} stroke={INK} strokeWidth={on ? 12 : 7} />;
        })}
        {ORDER.map((k, i) => {
          const a = ((i * 30 - 90) * Math.PI) / 180, R = r * 0.76;
          return (
            <text key={k} x={Math.cos(a) * R} y={Math.sin(a) * R} fontFamily={SYMBOL} fontSize={size * 0.085} textAnchor="middle" dominantBaseline="central"
              fill={dim && hi !== k ? '#777' : SIGNS[k].ink} transform={`rotate(${-rot} ${Math.cos(a) * R} ${Math.sin(a) * R})`}>{G(SIGNS[k].glyph)}</text>
          );
        })}
      </svg>
      {center && <div style={{ position: 'absolute', inset: size * 0.25, borderRadius: '50%', background: center.bg || YELLOW, border: `8px solid ${INK}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', boxSizing: 'border-box' }}>{center.node}</div>}
    </div>
  );
};
// angle pour amener un signe en haut
const angleFor = (k) => -ORDER.indexOf(k) * 30;

const Tag = ({ text, t, when, fps, top = 330, color = YELLOW, rot = -3 }) => {
  const s = pop(t, when, fps, { damping: 9, stiffness: 230 });
  if (!s) return null;
  return (
    <div style={{ position: 'absolute', top, width: '100%', display: 'flex', justifyContent: 'center' }}>
      <div style={{ transform: `scale(${s}) rotate(${rot}deg)`, background: color, border: `6px solid ${INK}`, borderRadius: 14, boxShadow: `8px 8px 0 ${INK}`, padding: '10px 34px', fontFamily: FONT, fontWeight: 800, fontSize: 66, color: INK, whiteSpace: 'nowrap' }}>{text}</div>
    </div>
  );
};

const SignTitle = ({ sign, t, from, fps, right = null, top = 200 }) => {
  const s = SIGNS[sign];
  const p = pop(t, from, fps, { damping: 12, stiffness: 200 });
  return (
    <div style={{ position: 'absolute', top, left: 80, right: 80, display: 'flex', alignItems: 'center', justifyContent: 'space-between', transform: `scale(${0.6 + 0.4 * p})`, opacity: p }}>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 120, color: s.ink, display: 'flex', alignItems: 'center', gap: 22 }}>
        <span style={{ fontFamily: SYMBOL, fontSize: 110 }}>{G(s.glyph)}</span>{s.name}
      </div>
      {right}
    </div>
  );
};

// écran sombre qui accueille les mini-scènes
const Screen = ({ children, top = 470, h = 900 }) => (
  <div style={{ position: 'absolute', left: 40, top, width: 1000, height: h, background: '#17151c', border: `6px solid ${INK}`, borderRadius: 40, boxShadow: `14px 14px 0 ${INK}`, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: -40, top: 0, width: 1080, height: 900 }}>{children}</div>
  </div>
);

const BeatScreen = ({ beat, v, sid, t, frame, fps, top, h }) => {
  const sc = sceneOf(v, sid);
  if (!sc || !beat) return null;
  const beats = beat.beats || [beat];
  const words = wordsOf(v, sid);
  return (
    <Screen top={top} h={h}>
      <Beats beats={beats} t={t} fps={fps} frame={frame} words={words} start={sc.start + 0.3} end={sc.end}
        Fallback={({ p, from }) => <Prop name={p} frame={frame - Math.round(from * fps)} fps={fps} t={t} words={words} />} />
    </Screen>
  );
};

const Kicker = ({ left, right, color = RED }) => (
  <div style={{ position: 'absolute', top: 120, width: '100%', display: 'flex', justifyContent: 'space-between', padding: '0 70px', boxSizing: 'border-box', fontFamily: MONO, fontSize: 26, color, letterSpacing: 3 }}>
    <span>{left}</span><span>{right}</span>
  </div>
);

// caméra commune : petits zooms aux moments clés
const camera = (t, bumps, frame) => {
  let z = 1 + Math.sin(t * 0.7) * 0.008;
  for (const b of bumps) { const d = t - b; if (d >= 0 && d < 0.5) z += 0.045 * Math.exp(-d * 9) * Math.sin(Math.min(1, d * 12) * Math.PI / 2); }
  return `scale(${z})`;
};

// =====================================================================
// 1) HOROSCOPE DU JOUR : roue + 6 signes (partie 1 ou 2)
// story: { format:'horoscope', date:'MONDAY · NOV 30', part:1, sky:'🌙 MOON → VIRGO',
//          signs:[{sign, tag, beat}] x6, scenes:[intro, s1..s6, outro] }
// =====================================================================
export const Horoscope = ({ v, story, voice }) => {
  const { frame, fps, t } = useT();
  const cur = curScene(v, t);
  const idx = /^s(\d)$/.exec(cur.id) ? +cur.id.slice(1) - 1 : -1;
  const starts = story.signs.map((_, i) => sceneOf(v, `s${i + 1}`)?.start).filter((x) => x !== undefined);
  const intro = sceneOf(v, 'intro');
  let body;
  if (cur.id === 'intro') {
    const spin = interpolate(t, [0, intro.end], [0, 200], clamp);
    const p = pop(t, 0.1, fps, { damping: 12, stiffness: 160 });
    body = (
      <AbsoluteFill style={{ background: RED }}>
        <Paper frame={frame} color={RED} />
        <div style={{ position: 'absolute', left: 160, top: 430, transform: `scale(${p})` }}>
          <Wheel size={760} rot={spin} center={{ node: <>
            <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 62, color: INK, lineHeight: 0.95 }}>YOUR<br />HOROSCOPE</div>
            <div style={{ fontFamily: MONO, fontSize: 24, color: INK, marginTop: 8 }}>{story.date}</div>
          </> }} />
        </div>
        <Tag text={story.sky || 'TODAY'} t={t} when={0.8} fps={fps} top={260} color="#fff" />
        <Tag text={`PART ${story.part || 1}/2`} t={t} when={1.2} fps={fps} top={1230} rot={3} />
      </AbsoluteFill>
    );
  } else if (idx >= 0) {
    const it = story.signs[idx];
    const sc = sceneOf(v, cur.id);
    const s = SIGNS[it.sign];
    // roue de transition : tourne jusqu'au signe pendant 0,8 s
    const u = (t - sc.start) / 0.8;
    const prevSign = idx > 0 ? story.signs[idx - 1].sign : ORDER[0];
    body = (
      <AbsoluteFill>
        <Paper frame={frame} color={s.color} />
        <SignTitle sign={it.sign} t={t} from={sc.start + 0.6} fps={fps} top={175} />
        <Tag text={it.tag} t={t} when={sc.start + 0.9} fps={fps} top={375} />
        {t > sc.start + 0.7 && <BeatScreen beat={it.beat} v={v} sid={cur.id} t={t} frame={frame} fps={fps} top={530} h={830} />}
        {u < 1 && (
          <AbsoluteFill style={{ background: s.color, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: interpolate(u, [0.75, 1], [1, 0], clamp) }}>
            <Wheel size={820} rot={interpolate(u, [0, 0.7], [angleFor(prevSign) + 90, angleFor(it.sign)], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) })} hi={it.sign} dim />
          </AbsoluteFill>
        )}
      </AbsoluteFill>
    );
  } else {
    const sc = sceneOf(v, 'outro');
    body = (
      <AbsoluteFill>
        <DarkBg frame={frame} />
        <div style={{ position: 'absolute', top: 300, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 96, color: '#fff', lineHeight: 1 }}>YOUR SIGN<br />ISN'T HERE?</div>
        <div style={{ position: 'absolute', left: 190, top: 560 }}><Wheel size={700} rot={frame * 0.6} /></div>
        <Tag text={`PART ${(story.part || 1) === 1 ? 2 : 1} TOMORROW`} t={t} when={sc.start + 0.4} fps={fps} top={1290} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <AbsoluteFill style={{ transform: camera(t, starts, frame) }}>{body}</AbsoluteFill>
      <Kicker left="THE ZODIAC REPORT" right={`HOROSCOPE · ${story.date}`} color={cur.id === 'outro' ? LINE : idx >= 0 ? SIGNS[story.signs[idx].sign].ink : '#fff'} />
      
      <Captions v={v} frame={frame} fps={fps} />
      <Audio src={staticFile(voice)} />
      <BgMusic v={v} story={story} />
      {starts.map((x) => <Sfx key={'sp' + x} name="spin" at={x - 0.05} fps={fps} volume={0.3} />)}
      {starts.map((x) => <Sfx key={'d' + x} name="ding" at={x + 0.6} fps={fps} volume={0.4} />)}
      {starts.map((x) => <Sfx key={'p' + x} name="pop" at={x + 0.9} fps={fps} volume={0.5} />)}
    </AbsoluteFill>
  );
};

// =====================================================================
// 2) EVERYTHING ABOUT [SIGN]
// story: { format:'about', sign:'gemini', number:'03', traits:[3 courts], beats:{b1,b2,b3},
//          rankings:[{place:1,label:'MOST FUNNY',at:'funny'}...], match:{best:[a,b], worst:c},
//          scenes:[intro,id,b1,b2,b3,rank,match,outro] }
// =====================================================================
export const About = ({ v, story, voice }) => {
  const { frame, fps, t } = useT();
  const cur = curScene(v, t);
  const s = SIGNS[story.sign];
  const sc = sceneOf(v, cur.id);
  const local = frame - Math.round(sc.start * fps);
  const header = (
    <div style={{ position: 'absolute', top: 170, left: 70, right: 70, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 56, color: s.ink }}>EVERYTHING ABOUT <span style={{ background: YELLOW, color: INK, padding: '0 14px', border: `5px solid ${INK}`, borderRadius: 10 }}>{s.name}</span></div>
      <div style={{ fontFamily: MONO, fontSize: 30, color: s.ink }}>Nº {story.number || String(s.n).padStart(2, '0')}/12</div>
    </div>
  );
  let body;
  if (cur.id === 'intro') {
    const p = pop(t, 0.1, fps, { damping: 9, stiffness: 160 });
    body = (
      <AbsoluteFill>
        <Paper frame={frame} color={s.color} />
        <div style={{ position: 'absolute', top: 260, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 120, color: s.ink, lineHeight: 0.95, transform: `scale(${p})` }}>EVERYTHING<br />ABOUT</div>
        <div style={{ position: 'absolute', top: 560, left: 190, width: 700, height: 700, borderRadius: 60, background: '#fff', border: `10px solid ${INK}`, boxShadow: `18px 18px 0 ${INK}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `rotate(${Math.sin(frame / 10) * 3}deg) scale(${pop(t, 0.4, fps)})` }}>
          <div style={{ fontFamily: SYMBOL, fontSize: 380, color: INK, lineHeight: 1 }}>{G(s.glyph)}</div>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 120, color: INK }}>{s.name}</div>
        </div>
        <Tag text={s.dates} t={t} when={0.9} fps={fps} top={1320} />
      </AbsoluteFill>
    );
  } else if (cur.id === 'id') {
    const words = wordsOf(v, 'id');
    body = (
      <AbsoluteFill>
        <Paper frame={frame} color={s.color} />
        {header}
        <div style={{ position: 'absolute', top: -170, left: 0, width: 1080, height: 1920 }}><IdCard sign={story.sign} frame={local} fps={fps} /></div>
        <div style={{ position: 'absolute', top: 930, left: 90, width: 900, display: 'flex', flexDirection: 'column', gap: 22 }}>
          {(story.traits || []).map((tr, i) => {
            const when = atWord(words, tr.split(' ')[0], sc.start + 1.2 + i * 0.9);
            const p = pop(t, when, fps);
            return <div key={i} style={{ transform: `scale(${p}) rotate(${i % 2 ? 1.5 : -1.5}deg)`, alignSelf: i % 2 ? 'flex-end' : 'flex-start', background: i === 1 ? YELLOW : '#fff', border: `6px solid ${INK}`, borderRadius: 16, boxShadow: `8px 8px 0 ${INK}`, padding: '12px 30px', fontFamily: FONT, fontWeight: 800, fontSize: 60, color: INK }}>{tr}</div>;
          })}
        </div>
      </AbsoluteFill>
    );
  } else if (/^b\d$/.test(cur.id)) {
    body = (
      <AbsoluteFill>
        <Paper frame={frame} color={s.color} />
        {header}
        <BeatScreen beat={story.beats?.[cur.id]} v={v} sid={cur.id} t={t} frame={frame} fps={fps} top={300} h={1050} />
      </AbsoluteFill>
    );
  } else if (cur.id === 'rank') {
    const words = wordsOf(v, 'rank');
    body = (
      <AbsoluteFill>
        <Paper frame={frame} />
        <div style={{ position: 'absolute', top: 210, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 110, color: INK }}>
          IN THE <span style={{ background: YELLOW, border: `7px solid ${INK}`, borderRadius: 16, padding: '0 24px', boxShadow: `10px 10px 0 ${INK}` }}>RANKINGS</span>
        </div>
        <div style={{ position: 'absolute', top: 480, left: 80, right: 80, display: 'flex', flexDirection: 'column', gap: 34 }}>
          {(story.rankings || []).map((r, i) => {
            const when = atWord(words, r.at, sc.start + 0.8 + i * 1.2);
            const p = pop(t, when, fps);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 24, transform: `translateX(${(1 - p) * -1100}px)` }}>
                <div style={{ width: 130, height: 130, borderRadius: 65, background: '#f2b71f', border: `6px solid ${INK}`, boxShadow: `0 0 0 8px #ffe48a, 8px 8px 0 8px ${INK}`, fontFamily: FONT, fontWeight: 800, fontSize: 70, display: 'flex', alignItems: 'center', justifyContent: 'center', color: INK }}>{r.place}</div>
                <div style={{ flex: 1, height: 130, background: s.color, color: s.ink, border: `6px solid ${INK}`, borderRadius: 20, boxShadow: `8px 8px 0 ${INK}`, display: 'flex', alignItems: 'center', padding: '0 30px', fontFamily: FONT, fontWeight: 800, fontSize: 64, boxSizing: 'border-box' }}>{r.label}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    );
  } else if (cur.id === 'match') {
    const words = wordsOf(v, 'match');
    const tiles = [...(story.match?.best || []).map((k) => [k, true]), ...(story.match?.worst ? [[story.match.worst, false]] : [])];
    body = (
      <AbsoluteFill>
        <Paper frame={frame} color="#ffd6e4" />
        <div style={{ position: 'absolute', top: 210, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 100, color: INK }}>💘 LOVE MATCH</div>
        <div style={{ position: 'absolute', top: 430, left: 0, right: 0, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 50 }}>
          {tiles.map(([k, good], i) => {
            const when = atWord(words, SIGNS[k].name, sc.start + 0.8 + i);
            const p = pop(t, when, fps, { damping: 9, stiffness: 200 });
            return (
              <div key={k} style={{ width: 400, height: 470, background: SIGNS[k].color, color: SIGNS[k].ink, border: `8px solid ${INK}`, borderRadius: 34, boxShadow: `12px 12px 0 ${INK}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `scale(${p}) rotate(${(i % 2 ? 3 : -3)}deg)`, position: 'relative' }}>
                <div style={{ fontFamily: SYMBOL, fontSize: 200 }}>{G(SIGNS[k].glyph)}</div>
                <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 64 }}>{SIGNS[k].name}</div>
                <div style={{ position: 'absolute', top: -40, right: -30, width: 110, height: 110, borderRadius: 55, background: good ? '#3fbf6f' : RED, border: `6px solid ${INK}`, color: '#fff', fontSize: 70, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{good ? '✓' : '✕'}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    );
  } else {
    body = (
      <AbsoluteFill>
        <Paper frame={frame} color={s.color} />
        <div style={{ position: 'absolute', top: 420, left: 240, width: 600, height: 600, borderRadius: 300, background: '#fff', border: `10px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SYMBOL, fontSize: 340, color: INK, transform: `rotate(${Math.sin(frame / 8) * 6}deg)` }}>{G(s.glyph)}</div>
        <Tag text={`TAG YOUR ${s.name} 👇`} t={t} when={sc.start + 0.3} fps={fps} top={1150} />
      </AbsoluteFill>
    );
  }
  const starts = v.scenes.map((x) => x.start).slice(1);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <AbsoluteFill style={{ transform: camera(t, starts, frame) }}>{body}</AbsoluteFill>
      <Kicker left="THE ZODIAC REPORT" right={`SERIES · ${story.number || String(s.n).padStart(2, '0')}/12`} color={['rank', 'match'].includes(cur.id) ? RED : s.ink} />
      <Captions v={v} frame={frame} fps={fps} />
      {starts.map((c) => {
        const u = ((t - c) * fps + 7) / 14;
        if (u <= 0 || u >= 1) return null;
        return <div key={'wipe' + c} style={{ position: 'absolute', top: -200, left: 0, width: 1500, height: 2400, background: YELLOW, borderLeft: `14px solid ${INK}`, transform: `translateX(${1200 - u * 2900}px) rotate(8deg)` }} />;
      })}
      <Audio src={staticFile(voice)} />
      <BgMusic v={v} story={story} />
      {starts.map((x) => <Sfx key={'w' + x} name="whoosh" at={x - 0.15} fps={fps} volume={0.5} />)}
    </AbsoluteFill>
  );
};

// =====================================================================
// 3) CARTES DE TAROT (style Skyboo) : paires de signes, n°1 mystère avec indices
// story: { format:'tarot', title:[3 lignes], picks:[{rank:3, signs:[a,b], items:[{at,text}], stamp:{at,text}}, {rank:2..}, {rank:1, ..., clues:['EARTH','WATER']}],
//          scenes:[intro, p3, p2, p1, reveal, outro] }   (p1 = indices sans dire les signes, reveal = « It's ... and ... »)
// =====================================================================
const PURPLE = '#2b1d4a';
const Stars = ({ frame }) => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 35%, #4a3275, ${PURPLE} 70%)` }}>
    {Array.from({ length: 40 }, (_, i) => (
      <div key={i} style={{ position: 'absolute', left: (i * 263) % 1080, top: (i * 419) % 1920, fontSize: 18 + (i % 4) * 8, color: '#e8c547', opacity: 0.25 + 0.35 * Math.abs(Math.sin((frame + i * 13) / 20)) }}>✦</div>
    ))}
  </AbsoluteFill>
);

const TarotCard = ({ sign, flip, w = 380, h = 600, tag, frame = 0, i = 0 }) => {
  const front = flip > 0.5;
  const sc = Math.abs(Math.cos(flip * Math.PI));
  const s = sign ? SIGNS[sign] : null;
  return (
    <div style={{ width: w, height: h, transform: `scaleX(${Math.max(0.02, sc)}) rotate(${(i ? 3 : -3) + Math.sin((frame + i * 25) / 18) * 1.5}deg)`, borderRadius: 26, border: `6px solid ${INK}`, boxShadow: `12px 12px 0 rgba(0,0,0,0.45)`, background: front ? '#fbf2dc' : '#21163b', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'visible' }}>
      {front && s ? (
        <>
          <div style={{ position: 'absolute', top: 18, left: 18, right: 18, bottom: 18, border: `4px solid ${s.color}`, borderRadius: 16 }} />
          <div style={{ width: w * 0.62, height: w * 0.62, borderRadius: '50%', background: s.color, border: `6px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SYMBOL, fontSize: w * 0.36, color: s.ink }}>{G(s.glyph)}</div>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: w * 0.16, color: INK, marginTop: 16 }}>{s.name}</div>
          <div style={{ fontFamily: MONO, fontSize: w * 0.06, color: '#7a6a4a', letterSpacing: 2 }}>{s.element} · {s.planet}</div>
        </>
      ) : (
        <div style={{ width: w * 0.76, height: h * 0.84, border: `4px solid #e8c547`, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: w * 0.4, color: '#e8c547' }}>{sign === null ? '?' : '☀︎'}</div>
      )}
      {tag && <div style={{ position: 'absolute', top: -30, left: i ? undefined : -20, right: i ? -20 : undefined, background: '#fff', border: `5px solid ${INK}`, borderRadius: 10, padding: '6px 20px', fontFamily: FONT, fontWeight: 800, fontSize: 46, color: INK, transform: `rotate(${i ? 6 : -6}deg)` }}>{tag}</div>}
    </div>
  );
};

export const Tarot = ({ v, story, voice }) => {
  const { frame, fps, t } = useT();
  const cur = curScene(v, t);
  const picks = story.picks;
  const p1 = picks.find((p) => p.rank === 1);
  const revealSc = sceneOf(v, 'reveal');
  const revealAt = revealSc ? Math.max(...p1.signs.map((k) => wordAt(v, 'reveal', SIGNS[k].name, revealSc.start + 1))) : null;
  // moment où chaque carte se retourne
  const flipAt = (pick, k) => {
    if (pick.rank === 1 && revealSc) return wordAt(v, 'reveal', SIGNS[k].name, revealSc.start + 1);
    return wordAt(v, `p${pick.rank}`, SIGNS[k].name, (sceneOf(v, `p${pick.rank}`)?.start ?? 0) + 1);
  };
  const flipOf = (pick, k) => interpolate(t, [flipAt(pick, k), flipAt(pick, k) + 0.45], [0, 1], clamp);
  const isPick = /^p\d$/.exec(cur.id) || cur.id === 'reveal';
  const pick = cur.id === 'reveal' ? p1 : isPick ? picks.find((p) => p.rank === +cur.id.slice(1)) : null;
  let body;
  if (pick) {
    const sid = cur.id;
    const sc = sceneOf(v, sid);
    const words = wordsOf(v, sid);
    const revealed = pick.signs.every((k) => t >= flipAt(pick, k) + 0.45);
    const bg = revealed ? SIGNS[pick.signs[0]].color : null;
    body = (
      <AbsoluteFill>
        {bg ? <Paper frame={frame} color={bg} /> : <Stars frame={frame} />}
        <div style={{ position: 'absolute', top: 200, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 90, color: bg ? SIGNS[pick.signs[0]].ink : '#fff' }}>
          {pick.signs.map((k) => (t >= flipAt(pick, k) + 0.2 ? SIGNS[k].name : '?')).join(' + ')}
        </div>
        {revealed && (
          <svg width="1080" height="1100" viewBox="-540 -550 1080 1100" style={{ position: 'absolute', top: 400, opacity: 0.35, transform: `rotate(${frame * 0.4}deg)` }}>
            {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M0 0 L${Math.cos((i / 16) * 6.283) * 900} ${Math.sin((i / 16) * 6.283) * 900} L${Math.cos(((i + 0.5) / 16) * 6.283) * 900} ${Math.sin(((i + 0.5) / 16) * 6.283) * 900}Z`} fill="#fff" />)}
          </svg>
        )}
        <div style={{ position: 'absolute', top: 420, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 60 }}>
          {pick.signs.map((k, i) => (
            <TarotCard key={k} sign={k} i={i} frame={frame} flip={flipOf(pick, k)} w={pick.signs.length > 1 ? 400 : 520} h={pick.signs.length > 1 ? 640 : 800}
              tag={pick.rank === 1 && pick.clues && !(t >= flipAt(pick, k)) && t >= atWord(words, pick.clues[i] || '', sc.start + 1 + i) ? pick.clues[i] : null} />
          ))}
        </div>
        {cur.id !== 'reveal' && (pick.items || []).map((it, i) => {
          const when = atWord(words, it.at, sc.start + 1.5 + i);
          const p = pop(t, when, fps);
          if (!p) return null;
          const pos = [[80, 1110], [560, 1150], [300, 360]][i % 3];
          return <div key={i} style={{ position: 'absolute', left: pos[0], top: pos[1], transform: `scale(${p}) rotate(${i % 2 ? 4 : -4}deg)`, background: '#fff', border: `5px solid ${INK}`, borderRadius: 24, boxShadow: `8px 8px 0 ${INK}`, padding: '12px 26px', fontFamily: FONT, fontWeight: 800, fontSize: 54, color: INK, whiteSpace: 'nowrap' }}>{it.text}</div>;
        })}
        {pick.stamp && cur.id !== 'reveal' && <Stamp text={pick.stamp.text} t={t} when={atWord(words, pick.stamp.at, sc.end - 1.2)} fps={fps} x={300} y={760} size={100} />}
        {revealed && pick.signs.length > 1 && <div style={{ position: 'absolute', left: 480, top: 680, fontSize: 130, transform: `scale(${1 + Math.sin(frame / 4) * 0.1})` }}>❤️</div>}
      </AbsoluteFill>
    );
  } else {
    // tableau : 3 emplacements de paires (cartes miniatures qui se remplissent)
    const tp = pop(t, 0.1, fps, { damping: 12, stiffness: 180 });
    body = (
      <AbsoluteFill>
        <Stars frame={frame} />
        <div style={{ position: 'absolute', top: 200, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, color: '#fff', lineHeight: 0.98, transform: `scale(${tp})` }}>
          {story.title.map((l, i) => <div key={i} style={{ fontSize: i === 1 ? 120 : 88, margin: i === 1 ? '8px 0' : 0 }}><span style={{ background: i === 1 ? YELLOW : 'transparent', color: i === 1 ? INK : '#fff', padding: i === 1 ? '0 24px' : 0, border: i === 1 ? `6px solid ${INK}` : 'none', borderRadius: 14 }}>{l}</span></div>)}
        </div>
        <div style={{ position: 'absolute', top: 560, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
          {[3, 2, 1].map((rank) => {
            const pk = picks.find((p) => p.rank === rank);
            if (!pk) return null;
            return (
              <div key={rank} style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
                <div style={{ width: 100, height: 100, borderRadius: 50, border: `5px solid #e8c547`, color: '#e8c547', fontFamily: FONT, fontWeight: 800, fontSize: 60, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{rank}</div>
                {pk.signs.map((k, i) => <div key={k} style={{ width: 380 * 0.42, height: 600 * 0.42, position: 'relative' }}><div style={{ position: 'absolute', left: 0, top: 0, transform: 'scale(0.42)', transformOrigin: 'top left' }}><TarotCard sign={k} i={i} frame={frame} flip={t >= flipAt(pk, k) + 0.45 ? 1 : 0} /></div></div>)}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    );
  }
  const starts = v.scenes.map((x) => x.start).slice(1);
  const flips = picks.flatMap((p) => p.signs.map((k) => flipAt(p, k)));
  return (
    <AbsoluteFill style={{ background: PURPLE }}>
      <AbsoluteFill style={{ transform: camera(t, [...starts, ...flips], frame) }}>{body}</AbsoluteFill>
      <Kicker left="THE ZODIAC REPORT" right="TAROT OF THE SIGNS" color="#e8c547" />
      {sceneOf(v, 'p2') && <Cta text="💬 COMMENT YOUR SIGN" from={sceneOf(v, 'p2').end - 1.6} to={sceneOf(v, 'p2').end} t={t} fps={fps} />}
      <Captions v={v} frame={frame} fps={fps} />
      {revealAt && <Confetti t={t} at={revealAt} fps={fps} />}
      <Audio src={staticFile(voice)} />
      <BgMusic v={v} story={story} />
      {starts.map((x) => <Sfx key={'w' + x} name="whoosh" at={x - 0.15} fps={fps} volume={0.45} />)}
      {flips.map((x, i) => <Sfx key={'f' + i} name="ding" at={x + 0.2} fps={fps} volume={0.45} />)}
      {revealAt && <Sfx name="tada" at={revealAt} fps={fps} volume={0.7} />}
    </AbsoluteFill>
  );
};
