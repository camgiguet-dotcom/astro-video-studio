// V2 « très animée » : Tarot et Horoscope (mêmes données JSON que la v1).
import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate, Easing } from 'remotion';
import { SIGNS, ORDER, G, INK, PAPER, RED, SYMBOL, applyLang, tr } from './zodiac.js';
import { TEXT as FONT, TEXT as MONO, CosmicBg, CosmicCaptions, CYAN as YELLOW } from './cosmic.jsx';
import { Sfx, Confetti } from './Ranking.jsx';
import { Beats, Stamp, at as atWord } from './lineart.jsx';
import { Prop } from './props.jsx';
import { Wheel } from './formats.jsx';
import { BgMusic } from './music.jsx';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const sceneOf = (v, id) => v.scenes.find((s) => s.id === id);
const wordsOf = (v, id) => v.words.filter((w) => w.scene === id);
const wordAt = (v, id, w, fb) => atWord(wordsOf(v, id), w, fb);
const curScene = (v, t) => v.scenes.find((s) => t >= s.start && t < s.end) || v.scenes[v.scenes.length - 1];
const sp = (t, when, fps, damping = 11, stiffness = 200) => (t < when ? 0 : spring({ frame: Math.round((t - when) * fps), fps, config: { damping, stiffness } }));
const ease = (t, a, b, from, to, e = Easing.bezier(0.22, 1, 0.36, 1)) => interpolate(t, [a, b], [from, to], { ...clamp, easing: e });
const GOLD = '#ff8fe0';
const ELEMENT_ICON = { FIRE: '🔥', EARTH: '🌿', AIR: '🌬️', WATER: '💧' };

// ---------- décor : velours violet, étoiles en 3 plans, cercle zodiacal doré qui tourne ----------
const Velvet = ({ frame, tint = '#2b1d4a' }) => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 38%, #5a3d8f, ${tint} 62%, #140c24)`, overflow: 'hidden' }}>
    <svg width="1600" height="1600" viewBox="-800 -800 1600 1600" style={{ position: 'absolute', left: -260, top: 160, opacity: 0.18, transform: `rotate(${frame * 0.15}deg)` }}>
      <circle r="720" fill="none" stroke={GOLD} strokeWidth="4" />
      <circle r="600" fill="none" stroke={GOLD} strokeWidth="2" strokeDasharray="8 14" />
      {ORDER.map((k, i) => {
        const a = (i * 30 * Math.PI) / 180;
        return (
          <g key={k}>
            <line x1={Math.cos(a) * 600} y1={Math.sin(a) * 600} x2={Math.cos(a) * 720} y2={Math.sin(a) * 720} stroke={GOLD} strokeWidth="3" />
            <text x={Math.cos(a + 0.26) * 660} y={Math.sin(a + 0.26) * 660} fill={GOLD} fontFamily={SYMBOL} fontSize="60" textAnchor="middle" dominantBaseline="central">{G(SIGNS[k].glyph)}</text>
          </g>
        );
      })}
    </svg>
    {[0.3, 0.6, 1].map((depth, L) =>
      Array.from({ length: 18 }, (_, i) => {
        const x = ((i * 397 + L * 131) % 1180) - 50;
        const y = (((i * 613 + L * 257) % 2100) - frame * depth * 0.8 + 4000) % 2100 - 90;
        return <div key={L + '-' + i} style={{ position: 'absolute', left: x, top: y, fontSize: 10 + depth * 26, color: GOLD, opacity: (0.25 + 0.5 * Math.abs(Math.sin((frame + i * 17) / (14 + L * 6)))) * depth }}>✦</div>;
      })
    )}
  </AbsoluteFill>
);

// ---------- carte de tarot 3D ----------
const Card3D = ({ sign, flip = 0, w = 400, h = 640, glow = 0, shine = 0, tag = null, tagSwing = 0, hidden = false }) => {
  const s = sign ? SIGNS[sign] : null;
  const face = { position: 'absolute', inset: 0, borderRadius: 28, border: `7px solid ${INK}`, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', overflow: 'hidden', boxSizing: 'border-box' };
  return (
    <div style={{ width: w, height: h, perspective: 1800, position: 'relative' }}>
      {glow > 0 && <div style={{ position: 'absolute', inset: -60, borderRadius: 60, background: `radial-gradient(circle, rgba(242,201,76,${0.55 * glow}), transparent 70%)` }} />}
      <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateY(${180 - flip * 180}deg)`, boxShadow: `14px 18px 0 rgba(0,0,0,0.35)`, borderRadius: 28 }}>
        {/* dos */}
        <div style={{ ...face, background: 'linear-gradient(160deg, #3a2466, #1d1236)', transform: 'rotateY(180deg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'absolute', inset: 22, border: `4px solid ${GOLD}`, borderRadius: 18 }} />
          <div style={{ position: 'absolute', inset: 38, border: `2px dashed ${GOLD}`, borderRadius: 12, opacity: 0.6 }} />
          <div style={{ fontSize: w * 0.38, color: GOLD, fontFamily: FONT, fontWeight: 800 }}>{hidden ? '?' : '☾'}</div>
        </div>
        {/* face */}
        <div style={{ ...face, background: '#fbf2dc' }}>
          {s && <>
            <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 38%, ${s.color}55, transparent 60%)` }} />
            <div style={{ position: 'absolute', inset: 16, border: `5px solid ${s.color}`, borderRadius: 18 }} />
            <div style={{ position: 'absolute', top: 26, width: '100%', textAlign: 'center', fontFamily: MONO, fontSize: w * 0.055, color: '#7a6a4a', letterSpacing: 3 }}>Nº {String(s.n).padStart(2, '0')}</div>
            <div style={{ position: 'absolute', top: h * 0.13, left: (w - w * 0.66) / 2, width: w * 0.66, height: w * 0.66, borderRadius: '50%', background: s.color, border: `7px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SYMBOL, fontSize: w * 0.4, color: s.ink, boxShadow: `inset 0 -14px 0 rgba(0,0,0,0.15)` }}>{G(s.glyph)}</div>
            <div style={{ position: 'absolute', top: h * 0.6, left: 26, right: 26, background: INK, color: '#fff', fontFamily: FONT, fontWeight: 800, fontSize: w * 0.15, textAlign: 'center', borderRadius: 12, transform: 'rotate(-2deg)' }}>{s.name}</div>
            <div style={{ position: 'absolute', bottom: 34, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: w * 0.075, color: INK }}>{ELEMENT_ICON[s.element]} {s.element} · {s.planet}</div>
          </>}
          {shine > 0 && shine < 1 && <div style={{ position: 'absolute', top: -100, bottom: -100, width: 120, left: -200 + shine * (w + 400), background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.8), transparent)', transform: 'rotate(18deg)' }} />}
        </div>
      </div>
      {tag && (
        <div style={{ position: 'absolute', top: -70, left: '50%', transformOrigin: '50% 0', transform: `translateX(-50%) rotate(${tagSwing}deg)`, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ width: 4, height: 40, background: GOLD }} />
          <div style={{ background: GOLD, border: `5px solid ${INK}`, borderRadius: 12, padding: '6px 22px', fontFamily: FONT, fontWeight: 800, fontSize: 46, color: INK, whiteSpace: 'nowrap' }}>{tag}</div>
        </div>
      )}
    </div>
  );
};

// fil doré entre deux cartes, avec un cœur qui voyage dessus
const Thread = ({ t, from, frame, x1, x2, y }) => {
  const u = ease(t, from, from + 0.6, 0, 1);
  if (u <= 0) return null;
  const k = ((frame % 45) / 45);
  const mid = (x1 + x2) / 2;
  return (
    <svg width="1080" height="400" style={{ position: 'absolute', left: 0, top: y - 200 }} viewBox="0 0 1080 400">
      <path d={`M${x1} 200 Q${mid} ${120 + Math.sin(frame / 8) * 30} ${x2} 200`} fill="none" stroke={GOLD} strokeWidth="8" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - u} />
      {u >= 1 && <text x={x1 + (x2 - x1) * k} y={200 - Math.sin(k * Math.PI) * (80 - Math.sin(frame / 8) * 30) + 0} fontSize="70" textAnchor="middle" dominantBaseline="central">❤️</text>}
    </svg>
  );
};

const Slam = ({ text, t, when, fps, size = 110, color = '#fff', bg = null, rot = 0 }) => {
  if (t < when) return null;
  const f = (t - when) * fps;
  const s = interpolate(f, [0, 4, 8, 12], [3, 0.9, 1.06, 1], clamp);
  return <span style={{ display: 'inline-block', transform: `scale(${s}) rotate(${rot}deg)`, opacity: interpolate(f, [0, 2], [0, 1], clamp), fontFamily: FONT, fontWeight: 800, fontSize: size, color, background: bg || 'transparent', border: bg ? `7px solid ${INK}` : 'none', borderRadius: 16, padding: bg ? '0 26px' : 0, boxShadow: bg ? `10px 10px 0 ${INK}` : 'none', lineHeight: 1.05 }}>{text}</span>;
};

const shakeOf = (t, times, amp = 16, dur = 0.3) => {
  let s = 0;
  for (const x of times) { const d = t - x; if (d >= 0 && d < dur) s += amp * (1 - d / dur); }
  return s;
};

// =====================================================================
// TAROT v2
// =====================================================================
export const TarotCosmic = ({ v, story, voice }) => {
  applyLang(story.lang);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const cur = curScene(v, t);
  const picks = story.picks;
  const byRank = (r) => picks.find((p) => p.rank === r);
  const p1 = byRank(1);
  const revealSc = sceneOf(v, 'reveal');
  const flipAt = (pick, k) => (pick.rank === 1 ? wordAt(v, 'reveal', SIGNS[k].name, (revealSc?.start ?? 0) + 1) : wordAt(v, `p${pick.rank}`, SIGNS[k].name, (sceneOf(v, `p${pick.rank}`)?.start ?? 0) + 1));
  const revealAt = Math.max(...p1.signs.map((k) => flipAt(p1, k)));
  const intro = sceneOf(v, 'intro');
  const sid = cur.id;
  const pick = sid === 'reveal' ? p1 : /^p\d$/.test(sid) ? byRank(+sid.slice(1)) : null;
  const flips = picks.flatMap((p) => p.signs.map((k) => flipAt(p, k)));
  const stamps = picks.filter((p) => p.stamp).map((p) => wordAt(v, `p${p.rank}`, p.stamp.at, 9999));
  // roulement de tambour avant la révélation
  const drum = sid === 'reveal' && t < revealAt ? ease(t, revealSc.start, revealAt, 0, 1) : 0;
  const shake = shakeOf(t, [...flips.map((x) => x + 0.25), ...stamps], 12) + drum * 10 * Math.abs(Math.sin(frame * 1.7));
  let zoom = 1 + Math.sin(t * 0.8) * 0.01;
  for (const x of flips) { const d = t - x; if (d > 0 && d < 0.6) zoom += 0.05 * Math.exp(-d * 7); }
  let body;
  if (!pick) {
    // ---- table : titre qui claque + jeu en éventail + distribution en arc ----
    const words = story.title;
    const dealStart = intro.start + Math.min(2.2, (intro.end - intro.start) * 0.55);
    const rows = [3, 2, 1].map((r) => byRank(r)).filter(Boolean);
    body = (
      <>
        <div style={{ position: 'absolute', top: 210, width: '100%', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          {words.map((wd, i) => <Slam key={i} text={wd} t={t} when={intro.start + 0.1 + i * 0.35} fps={fps} size={i === 1 ? 128 : 92} bg={i === 1 ? YELLOW : null} color={i === 1 ? INK : '#fff'} rot={i === 1 ? -3 : 0} />)}
        </div>
        {/* éventail du jeu en bas, qui ondule */}
        {Array.from({ length: 7 }, (_, i) => {
          const dealt = rows.length * 2;
          const idx = i;
          const target = idx < dealt ? { row: Math.floor(idx / 2), col: idx % 2 } : null;
          const st = dealStart + idx * 0.12;
          const u = target ? ease(t, st, st + 0.55, 0, 1) : 0;
          const fanA = (i - 3) * 9 + Math.sin(frame / 10 + i) * 2;
          const x0 = 540 + (i - 3) * 60, y0 = 1730;
          const pk = target ? rows[target.row] : null;
          const revealed = pk && pk.signs[target.col] && t >= flipAt(pk, pk.signs[target.col]) + 0.5;
          const x1 = 330 + target?.col * 240, y1 = 690 + (target?.row ?? 0) * 260;
          const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 260;
          const sc = 0.36 - 0.0 * u;
          const rot = fanA * (1 - u) + (target ? (target.col ? 4 : -4) : 0) * u + Math.sin(u * Math.PI) * 180;
          return (
            <div key={i} style={{ position: 'absolute', left: x - 200 * sc, top: y - 320 * sc, transform: `rotate(${rot}deg)`, transformOrigin: 'center', zIndex: 10 + i }}>
              <div style={{ transform: `scale(${sc})`, transformOrigin: 'top left' }}>
                <Card3D sign={pk ? pk.signs[target.col] : null} flip={revealed ? 1 : 0} glow={revealed ? 0.6 : 0} hidden={pk?.rank === 1} />
              </div>
            </div>
          );
        })}
        {rows.map((pk, ri) => {
          const p = sp(t, dealStart + ri * 0.24, fps);
          return <div key={pk.rank} style={{ position: 'absolute', left: 120, top: 690 + ri * 260 - 50, width: 100, height: 100, borderRadius: 50, border: `6px solid ${GOLD}`, color: GOLD, fontFamily: FONT, fontWeight: 800, fontSize: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${p})` }}>{pk.rank}</div>;
        })}
      </>
    );
  } else {
    // ---- un couple : 2 cartes en avant, retournement 3D, fil doré, notes ----
    const sc = sceneOf(v, sid);
    const words = wordsOf(v, sid);
    const enter = ease(t, sc.start, sc.start + 0.55, 0, 1);
    const n = pick.signs.length;
    const W = n > 1 ? 400 : 520, H = n > 1 ? 640 : 820;
    const xs = n > 1 ? [100, 580] : [280];
    const bothAt = Math.max(...pick.signs.map((k) => flipAt(pick, k)));
    const isMystery = pick.rank === 1;
    body = (
      <>
        {t > bothAt + 0.4 && (
          <svg width="1600" height="1600" viewBox="-800 -800 1600 1600" style={{ position: 'absolute', left: -260, top: 160, opacity: 0.25 * ease(t, bothAt + 0.4, bothAt + 0.8, 0, 1), transform: `rotate(${frame * 0.6}deg)` }}>
            {Array.from({ length: 20 }, (_, i) => <path key={i} d={`M0 0 L${Math.cos((i / 20) * 6.283) * 900} ${Math.sin((i / 20) * 6.283) * 900} L${Math.cos(((i + 0.5) / 20) * 6.283) * 900} ${Math.sin(((i + 0.5) / 20) * 6.283) * 900}Z`} fill={GOLD} />)}
          </svg>
        )}
        <div style={{ position: 'absolute', top: 200, width: '100%', textAlign: 'center' }}>
          <Slam text={`Nº ${pick.rank}`} t={t} when={sc.start + 0.1} fps={fps} size={70} color={GOLD} />
          <div style={{ marginTop: 10, display: 'flex', justifyContent: 'center', gap: 24 }}>
            {pick.signs.map((k, i) => (t >= flipAt(pick, k) + 0.15 ? <Slam key={k} text={SIGNS[k].name + (i < n - 1 ? ' +' : '')} t={t} when={flipAt(pick, k) + 0.15} fps={fps} size={92} /> : <span key={k} style={{ fontFamily: FONT, fontWeight: 800, fontSize: 92, color: '#fff', opacity: 0.4 }}>?{i < n - 1 ? ' +' : ''}</span>))}
          </div>
        </div>
        {pick.signs.map((k, i) => {
          const fa = flipAt(pick, k);
          const flip = ease(t, fa, fa + 0.55, 0, 1, Easing.bezier(0.34, 1.56, 0.64, 1));
          const lev = Math.sin(frame / 12 + i * 2) * 12;
          const clue = isMystery && pick.clues && t < fa && t >= wordAt(v, 'p1', pick.clues[i] || '', 9999) ? pick.clues[i] : null;
          return (
            <div key={k} style={{ position: 'absolute', left: xs[i], top: 430 + lev + (1 - enter) * 1200, transform: `rotate(${(i ? 1 : -1) * (5 - 5 * flip) + Math.sin(frame / 15 + i) * 1.5}deg) scale(${1 + drum * 0.05 * Math.sin(frame)})` }}>
              <Card3D sign={k} flip={Math.min(1, Math.max(0, flip))} glow={flip > 0.9 ? 0.8 : 0.25 + drum * 0.6} shine={ease(t, fa + 0.5, fa + 1.1, 0, 1)} w={W} h={H} hidden={isMystery} tag={clue} tagSwing={Math.sin(frame / 6 + i) * 8} />
            </div>
          );
        })}
        {n > 1 && <Thread t={t} from={bothAt + 0.5} frame={frame} x1={xs[0] + W - 20} x2={xs[1] + 20} y={430 + H * 0.45} />}
        {sid !== 'reveal' && (pick.items || []).map((it, i) => {
          const when = atWord(words, it.at, sc.start + 1.5 + i);
          const p = sp(t, when, fps, 8, 220);
          if (!p) return null;
          const pos = [[70, 1140], [520, 1200], [300, 1080]][i % 3];
          return <div key={i} style={{ position: 'absolute', left: pos[0], top: pos[1] + Math.sin(frame / 9 + i) * 8, transform: `scale(${p}) rotate(${(i % 2 ? 5 : -5) + Math.sin(frame / 11 + i) * 2}deg)`, background: '#fff', border: `6px solid ${INK}`, borderRadius: 26, boxShadow: `8px 8px 0 ${INK}`, padding: '14px 28px', fontFamily: FONT, fontWeight: 800, fontSize: 56, color: INK, whiteSpace: 'nowrap' }}>{it.text}</div>;
        })}
        {pick.stamp && sid !== 'reveal' && <Stamp text={pick.stamp.text} t={t} when={atWord(words, pick.stamp.at, sc.end - 1)} fps={fps} x={210} y={820} size={110} />}
        {sid === 'reveal' && t >= revealAt + 0.4 && <Stamp text="PERFECT MATCH" t={t} when={revealAt + 0.4} fps={fps} x={140} y={1180} size={96} rot={-6} color={GOLD} />}
        {sid === 'reveal' && t < revealAt && <div style={{ position: 'absolute', top: 1220, width: '100%', textAlign: 'center' }}><Slam text="🤔 DID YOU GUESS?" t={t} when={revealSc.start + 0.2} fps={fps} size={70} bg={YELLOW} color={INK} /></div>}
      </>
    );
  }
  const starts = v.scenes.map((x) => x.start).slice(1);
  return (
    <AbsoluteFill style={{ background: '#1d1236' }}>
      <AbsoluteFill style={{ transform: `scale(${zoom}) translate(${Math.sin(frame * 2.3) * shake}px, ${Math.cos(frame * 1.9) * shake}px)` }}>
        <CosmicBg frame={frame} />
        {body}
      </AbsoluteFill>
      <div style={{ position: 'absolute', top: 120, width: '100%', display: 'flex', justifyContent: 'space-between', padding: '0 70px', boxSizing: 'border-box', fontFamily: MONO, fontSize: 26, color: 'rgba(255,255,255,0.75)', letterSpacing: 3 }}><span>✦ THE ZODIAC REPORT</span><span>TAROT OF THE SIGNS</span></div>
      {t >= revealAt && t < revealAt + 0.1 && <AbsoluteFill style={{ background: '#fff', opacity: 0.85 }} />}
      <Confetti t={t} at={revealAt} fps={fps} />
      <CosmicCaptions v={v} frame={frame} fps={fps} />
      <Audio src={staticFile(voice)} />
      <BgMusic v={v} story={story} />
      {starts.map((x) => <Sfx key={'w' + x} name="whoosh" at={x - 0.15} fps={fps} volume={0.45} />)}
      {flips.map((x, i) => <Sfx key={'f' + i} name="whoosh" at={x} fps={fps} volume={0.35} />)}
      {flips.map((x, i) => <Sfx key={'d' + i} name="ding" at={x + 0.35} fps={fps} volume={0.45} />)}
      {stamps.filter((x) => x < 9000).map((x, i) => <Sfx key={'s' + i} name="stamp" at={x} fps={fps} volume={0.7} />)}
      <Sfx name="tada" at={revealAt} fps={fps} volume={0.7} />
    </AbsoluteFill>
  );
};

// =====================================================================
// HOROSCOPE v2
// =====================================================================
const SegmentZoom = ({ sign, u }) => {
  // la roue grossit vers le segment du signe jusqu'à remplir l'écran de sa couleur
  const s = SIGNS[sign];
  const scale = interpolate(u, [0, 1], [1, 7], { ...clamp, easing: Easing.in(Easing.cubic) });
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', background: '#1d1236' }}>
      <div style={{ transform: `translateY(${380 * 0.76 * scale}px) scale(${scale})` }}>
        <Wheel size={760} rot={-ORDER.indexOf(sign) * 30} hi={sign} />
      </div>
      <AbsoluteFill style={{ background: '#0b0820', opacity: interpolate(u, [0.7, 1], [0, 1], clamp) }} />
    </AbsoluteFill>
  );
};

const Mascot = ({ sign, t, from, fps, frame, size = 300 }) => {
  const s = SIGNS[sign];
  const p = sp(t, from, fps, 8, 180);
  const bounce = Math.abs(Math.sin(frame / 7)) * 22;
  const blink = (frame % 70) < 4;
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: '#fff', border: `8px solid ${INK}`, boxShadow: `10px 10px 0 ${INK}`, position: 'relative', transform: `translateY(${-bounce}px) scale(${p}) rotate(${Math.sin(frame / 9) * 6}deg)` }}>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SYMBOL, fontSize: size * 0.55, color: s.color === '#fff' ? INK : INK, marginTop: size * 0.12 }}>{G(s.glyph)}</div>
      {[-1, 1].map((d) => <div key={d} style={{ position: 'absolute', top: size * 0.18, left: size / 2 + d * size * 0.16 - 12, width: 24, height: blink ? 4 : 24, borderRadius: 12, background: INK }} />)}
    </div>
  );
};

export const HoroscopeCosmic = ({ v, story, voice }) => {
  applyLang(story.lang);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const cur = curScene(v, t);
  const intro = sceneOf(v, 'intro');
  const idx = /^s(\d)$/.test(cur.id) ? +cur.id.slice(1) - 1 : -1;
  const starts = story.signs.map((_, i) => sceneOf(v, `s${i + 1}`)?.start).filter((x) => x !== undefined);
  // signe de la Lune pour l'animation d'intro (déduit du texte « MOON → VIRGO »)
  const moonSign = ORDER.find((k) => (story.sky || '').toUpperCase().includes(SIGNS[k].name)) || null;
  let body;
  if (cur.id === 'intro') {
    const wheelIn = sp(t, 0.05, fps, 12, 120);
    const spin = interpolate(t, [0, intro.end], [-160, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
    const moonA = moonSign ? interpolate(t, [0.6, Math.min(intro.end - 0.4, 3.2)], [-200, ORDER.indexOf(moonSign) * 30 - 90], { ...clamp, easing: Easing.inOut(Easing.cubic) }) : 0;
    const R = 430;
    const landed = moonSign && t > Math.min(intro.end - 0.4, 3.2);
    body = (
      <AbsoluteFill>
        <CosmicBg frame={frame} />
        <div style={{ position: 'absolute', top: 200, width: '100%', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <Slam text={story.date} t={t} when={0.05} fps={fps} size={60} color={GOLD} />
          <Slam text={tr('horoscope')} t={t} when={0.15} fps={fps} size={92} bg={YELLOW} color={INK} rot={-2} />
        </div>
        <div style={{ position: 'absolute', left: 160, top: 560, transform: `scale(${wheelIn})` }}>
          <Wheel size={760} rot={spin + Math.sin(frame / 20) * 2} hi={landed ? moonSign : null} center={landed ? { bg: '#fff', node: <div style={{ transform: `scale(${sp(t, Math.min(intro.end - 0.4, 3.2), fps, 8, 220)})`, fontFamily: FONT, fontWeight: 800, fontSize: 56, color: INK, lineHeight: 1 }}>{story.sky}</div> } : null} />
          {moonSign && (
            <div style={{ position: 'absolute', left: 380 + Math.cos((moonA * Math.PI) / 180) * R - 55, top: 380 + Math.sin((moonA * Math.PI) / 180) * R - 55, width: 110, height: 110, fontSize: 90, display: 'flex', alignItems: 'center', justifyContent: 'center', filter: 'drop-shadow(0 0 18px #fff6)' }}>🌙</div>
          )}
        </div>
      </AbsoluteFill>
    );
  } else if (idx >= 0) {
    const it = story.signs[idx];
    const sc = sceneOf(v, cur.id);
    const s = SIGNS[it.sign];
    const u = (t - sc.start) / 0.75;
    const words = wordsOf(v, cur.id);
    const tagAt = sc.start + 0.85;
    body = (
      <AbsoluteFill>
        <CosmicBg frame={frame} tint={s.color} />
        <AbsoluteFill style={{ overflow: 'hidden', mixBlendMode: 'screen', opacity: 0.6 }}>
          {/* motif rayonnant qui tourne */}
          <svg width="2400" height="2400" viewBox="-1200 -1200 2400 2400" style={{ position: 'absolute', left: -660, top: -300, opacity: 0.12, transform: `rotate(${frame * 0.3}deg)` }}>
            {Array.from({ length: 24 }, (_, i) => <path key={i} d={`M0 0 L${Math.cos((i / 24) * 6.283) * 1300} ${Math.sin((i / 24) * 6.283) * 1300} L${Math.cos(((i + 0.5) / 24) * 6.283) * 1300} ${Math.sin(((i + 0.5) / 24) * 6.283) * 1300}Z`} fill={s.ink} />)}
          </svg>
        </AbsoluteFill>
        <div style={{ position: 'absolute', top: 175, left: 70, display: 'flex', alignItems: 'center', gap: 30 }}>
          <Mascot sign={it.sign} t={t} from={sc.start + 0.6} fps={fps} frame={frame} size={230} />
          <div>
            <Slam text={s.name} t={t} when={sc.start + 0.7} fps={fps} size={96} color="#fff" />
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 28, color: '#7cf7ff', opacity: sp(t, sc.start + 0.8, fps) }}>{s.dates}</div>
          </div>
        </div>
        <div style={{ position: 'absolute', top: 455, width: '100%', textAlign: 'center' }}><Slam text={it.tag} t={t} when={tagAt} fps={fps} size={70} bg={YELLOW} color={INK} rot={-3 + Math.sin(frame / 10) * 1.5} /></div>
        {t > sc.start + 0.9 && (
          <div style={{ position: 'absolute', left: 40, top: 600, width: 1000, height: 780, transform: `perspective(1600px) rotateX(${(1 - ease(t, sc.start + 0.9, sc.start + 1.4, 0, 1)) * 60}deg) translateY(${Math.sin(frame / 14) * 6}px)`, transformOrigin: '50% 100%', background: '#17151c', border: `7px solid ${INK}`, borderRadius: 44, boxShadow: `14px 14px 0 ${INK}`, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', left: -40, top: -40, width: 1080, height: 900 }}>
              <Beats beats={it.beat?.beats || [it.beat]} t={t} fps={fps} frame={frame} words={words} start={sc.start + 1} end={sc.end}
                Fallback={({ p, from }) => <Prop name={p} frame={frame - Math.round(from * fps)} fps={fps} t={t} words={words} />} />
            </div>
          </div>
        )}
        {/* étoiles d'énergie du jour */}
        <div style={{ position: 'absolute', top: 205, right: 70, display: 'flex', gap: 4, transform: 'rotate(4deg)' }}>
          {[0, 1, 2, 3, 4].map((k) => <span key={k} style={{ fontSize: 40, transform: `scale(${sp(t, sc.start + 1.4 + k * 0.12, fps, 7, 260)})`, filter: k < 3 + ((idx * 7) % 3) ? 'none' : 'grayscale(1) opacity(0.4)' }}>⭐</span>)}
        </div>
        {u < 1 && <SegmentZoom sign={it.sign} u={Math.max(0, u)} />}
      </AbsoluteFill>
    );
  } else {
    const sc = sceneOf(v, 'outro');
    const rest = (story.part || 1) === 1 ? ORDER.slice(6) : ORDER.slice(0, 6);
    body = (
      <AbsoluteFill>
        <CosmicBg frame={frame} />
        <div style={{ position: 'absolute', top: 230, width: '100%', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <Slam text={tr('notHere1')} t={t} when={sc.start + 0.05} fps={fps} size={110} />
          <Slam text={tr('notHere2')} t={t} when={sc.start + 0.35} fps={fps} size={110} bg={YELLOW} color={INK} rot={-3} />
        </div>
        <div style={{ position: 'absolute', top: 640, left: 0, right: 0, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 26, padding: '0 90px' }}>
          {rest.map((k, i) => {
            const p = sp(t, sc.start + 0.6 + i * 0.1, fps, 8, 220);
            return <div key={k} style={{ width: 250, height: 250, borderRadius: 40, background: SIGNS[k].color, border: `7px solid ${INK}`, boxShadow: `9px 9px 0 ${INK}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `scale(${p}) translateY(${Math.sin(frame / 8 + i) * 10}px) rotate(${Math.sin(frame / 12 + i) * 4}deg)`, color: SIGNS[k].ink }}><span style={{ fontFamily: SYMBOL, fontSize: 120 }}>{G(SIGNS[k].glyph)}</span><span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 40 }}>{SIGNS[k].name}</span></div>;
          })}
        </div>
        <div style={{ position: 'absolute', top: 1250, width: '100%', textAlign: 'center' }}><Slam text={tr('part2')} t={t} when={sc.start + 1.4} fps={fps} size={64} bg="#fff" color={INK} rot={2} /></div>
      </AbsoluteFill>
    );
  }
  let zoom = 1 + Math.sin(t * 0.7) * 0.01;
  for (const x of starts) { const d = t - x - 0.75; if (d > 0 && d < 0.6) zoom += 0.05 * Math.exp(-d * 7); }
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>{body}</AbsoluteFill>
      <div style={{ position: 'absolute', top: 120, width: '100%', display: 'flex', justifyContent: 'space-between', padding: '0 70px', boxSizing: 'border-box', fontFamily: MONO, fontSize: 26, color: 'rgba(255,255,255,0.75)', letterSpacing: 3 }}><span>✦ THE ZODIAC REPORT</span><span>{`${tr('part')} ${story.part || 1}/2`}</span></div>
      {/* barre de progression des 6 signes */}
      <div style={{ position: 'absolute', top: 160, left: 70, right: 70, display: 'flex', gap: 10 }}>
        {story.signs.map((it, i) => <div key={i} style={{ flex: 1, height: 10, borderRadius: 5, background: i < idx ? INK : i === idx ? YELLOW : 'rgba(0,0,0,0.2)', border: `2px solid ${INK}` }} />)}
      </div>
      <CosmicCaptions v={v} frame={frame} fps={fps} />
      <Audio src={staticFile(voice)} />
      <BgMusic v={v} story={story} />
      {starts.map((x) => <Sfx key={'w' + x} name="whoosh" at={x - 0.05} fps={fps} volume={0.5} />)}
      {starts.map((x) => <Sfx key={'d' + x} name="ding" at={x + 0.7} fps={fps} volume={0.4} />)}
      {starts.map((x) => <Sfx key={'p' + x} name="pop" at={x + 0.85} fps={fps} volume={0.5} />)}
    </AbsoluteFill>
  );
};
