// Formats quotidiens en plus du classement : Horoscope du jour, Everything about [sign], Cartes de tarot.
import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { SIGNS, ORDER, G, INK, PAPER, YELLOW, RED, SYMBOL, applyLang, tr } from './zodiac.js';
import { TEXT as FONT, TEXT as MONO, CosmicBg, CosmicCaptions, Chip, PINK, CYAN } from './cosmic.jsx';
import { Sfx, IdCard } from './Ranking.jsx';
const Paper = ({ frame, color }) => <CosmicBg frame={frame} tint={color && color !== '#ffd6e4' ? color : undefined} />;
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
// 2) EVERYTHING ABOUT [SIGN]
// story: { format:'about', sign:'gemini', number:'03', traits:[3 courts], beats:{b1,b2,b3},
//          rankings:[{place:1,label:'MOST FUNNY',at:'funny'}...], match:{best:[a,b], worst:c},
//          scenes:[intro,id,b1,b2,b3,rank,match,outro] }
// =====================================================================
export const AboutCosmic = ({ v, story, voice }) => {
  applyLang(story.lang);
  const { frame, fps, t } = useT();
  const cur = curScene(v, t);
  const s = SIGNS[story.sign];
  const sc = sceneOf(v, cur.id);
  const local = frame - Math.round(sc.start * fps);
  const header = (
    <div style={{ position: 'absolute', top: 170, left: 70, right: 70, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 50, color: '#fff' }}>EVERYTHING ABOUT <span style={{ background: YELLOW, color: INK, padding: '0 14px', border: `5px solid ${INK}`, borderRadius: 10 }}>{s.name}</span></div>
      <div style={{ fontFamily: MONO, fontSize: 30, color: '#7cf7ff' }}>Nº {story.number || String(s.n).padStart(2, '0')}/12</div>
    </div>
  );
  let body;
  if (cur.id === 'intro') {
    const p = pop(t, 0.1, fps, { damping: 9, stiffness: 160 });
    body = (
      <AbsoluteFill>
        <Paper frame={frame} color={s.color} />
        <div style={{ position: 'absolute', top: 260, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 120, color: '#fff', lineHeight: 0.95, transform: `scale(${p})` }}>EVERYTHING<br />ABOUT</div>
        <div style={{ position: 'absolute', top: 500, left: 215, width: 650, height: 650, borderRadius: 60, background: '#fff', border: `10px solid ${INK}`, boxShadow: `18px 18px 0 ${INK}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `rotate(${Math.sin(frame / 10) * 3}deg) scale(${pop(t, 0.4, fps)})` }}>
          <div style={{ fontFamily: SYMBOL, fontSize: 380, color: INK, lineHeight: 1 }}>{G(s.glyph)}</div>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 120, color: INK }}>{s.name}</div>
        </div>
        <Tag text={s.dates} t={t} when={0.9} fps={fps} top={1215} />
      </AbsoluteFill>
    );
  } else if (cur.id === 'id') {
    const words = wordsOf(v, 'id');
    body = (
      <AbsoluteFill>
        <Paper frame={frame} color={s.color} />
        {header}
        <div style={{ position: 'absolute', top: 300, left: 90, width: 900, height: 600, borderRadius: 40, background: 'linear-gradient(160deg, rgba(255,255,255,0.14), rgba(255,255,255,0.04))', border: '2px solid rgba(255,255,255,0.28)', boxShadow: `0 0 60px ${s.color}66`, display: 'flex', alignItems: 'center', gap: 40, padding: '0 50px', boxSizing: 'border-box', transform: `scale(${pop(t, sc.start, fps)})` }}>
          <div style={{ position: 'relative', width: 300, height: 300, flexShrink: 0 }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `4px solid ${s.color}`, borderTopColor: 'transparent', transform: `rotate(${frame * 2}deg)` }} />
            <div style={{ position: 'absolute', inset: 24, borderRadius: '50%', border: '2px dashed rgba(255,255,255,0.4)', transform: `rotate(${-frame}deg)` }} />
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SYMBOL, fontSize: 180, color: '#fff', textShadow: `0 0 36px ${s.color}` }}>{G(s.glyph)}</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {[s.dates, `${tr('sign')} ${s.element}`, `${tr('ruled')} ${s.planet}`].map((x, i) => <Chip key={x} text={x} s={pop(t, sc.start + 0.3 + i * 0.25, fps)} glow={i === 1 ? s.color : CYAN} style={{ fontSize: 36 }} />)}
          </div>
        </div>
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
        <div style={{ position: 'absolute', top: 210, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 100, color: '#fff' }}>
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
        <div style={{ position: 'absolute', top: 210, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 90, color: '#fff' }}>💘 LOVE MATCH</div>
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
      <Kicker left="THE ZODIAC REPORT" right={`SERIES · ${story.number || String(s.n).padStart(2, '0')}/12`} color="rgba(255,255,255,0.75)" />
      {starts.map((c) => {
        const u = ((t - c) * fps + 7) / 14;
        if (u <= 0 || u >= 1) return null;
        return <div key={'wipe' + c} style={{ position: 'absolute', top: -200, left: 0, width: 1500, height: 2400, background: YELLOW, borderLeft: `14px solid ${INK}`, transform: `translateX(${1200 - u * 2900}px) rotate(8deg)` }} />;
      })}
      <CosmicCaptions v={v} frame={frame} fps={fps} />
      <Audio src={staticFile(voice)} />
      <BgMusic v={v} story={story} />
      {starts.map((x) => <Sfx key={'w' + x} name="whoosh" at={x - 0.15} fps={fps} volume={0.5} />)}
    </AbsoluteFill>
  );
};

