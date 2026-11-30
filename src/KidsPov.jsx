// Chaîne enfants « Why it's horrible to be… » : fond 3D Blender + gros sous-titres + titre qui rebondit.
import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { captionGroups } from './Ranking.jsx';

const BFPS = 24; // images Blender par seconde
const FONT = '"Cosmic Display", "Studio Condensed", sans-serif';
const stroke = (w, c = '#1b1020') => ({ WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill' });
const Sfx = ({ name, at, fps, volume = 0.5 }) => (
  <Sequence from={Math.max(0, Math.round(at * fps))} durationInFrames={fps * 2} layout="none"><Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} /></Sequence>
);
const cache = new WeakMap();

export const KidsPov = ({ v, title, voice, frames, sets }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const bf = Math.min(frames - 1, Math.floor(t * BFPS));
  const cuts = v.scenes.slice(1).map((s) => s.start);
  const sceneIdx = v.scenes.findIndex((s) => t >= s.start && t < s.end);
  const cur = v.scenes[sceneIdx] || v.scenes[v.scenes.length - 1];
  // petit zoom « punch » à chaque changement de scène
  let z = 1.02 + Math.sin(t * 1.3) * 0.01;
  for (const c of cuts) { const d = t - c; if (d > 0 && d < 0.4) z += 0.08 * Math.exp(-d * 10); }
  // sous-titres : 1 à 2 mots, gros, blancs, contour noir
  if (!cache.has(v)) cache.set(v, captionGroups(v.words).flatMap((g) => g.length > 2 ? [g.slice(0, 2), g.slice(2)] : [g]));
  const groups = cache.get(v);
  const gi = groups.findIndex((g, i) => t >= g[0].start - 0.03 && t < (groups[i + 1] ? groups[i + 1][0].start - 0.03 : g[g.length - 1].end + 0.4));
  const g = gi >= 0 ? groups[gi] : null;
  const gp = g ? spring({ frame: frame - Math.round(g[0].start * fps), fps, config: { damping: 9, stiffness: 260 } }) : 0;
  const photo = sets[sceneIdx] === 'photo';
  const photoStart = photo ? cur.start : 0;
  const flash = photo ? interpolate(t - photoStart, [0.05, 0.12, 0.45], [0, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const voiceEnd = v.scenes[v.scenes.length - 1].end;
  const endCard = t > voiceEnd;
  const ec = endCard ? spring({ frame: frame - Math.round(voiceEnd * fps), fps, config: { damping: 8, stiffness: 160 } }) : 0;
  const titleP = spring({ frame, fps, config: { damping: 8, stiffness: 140 } });
  const titleOut = interpolate(t, [v.scenes[0].end - 0.3, v.scenes[0].end], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: '#ffe9dc', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${z})` }}>
        <Img src={staticFile(`kids/f_${String(bf).padStart(4, '0')}.jpg`)} style={{ width: 1080, height: 1920, objectFit: 'cover' }} />
      </AbsoluteFill>
      {/* titre d'accroche */}
      {titleOut > 0 && (
        <div style={{ position: 'absolute', top: 150, width: '100%', textAlign: 'center', transform: `scale(${titleP * titleOut}) rotate(${-3 + Math.sin(t * 6) * 1.5}deg)` }}>
          <div style={{ display: 'inline-block', background: '#fff', borderRadius: 36, padding: '26px 40px', border: '8px solid #1b1020', boxShadow: '0 12px 0 #1b1020' }}>
            {title.map((l, i) => <div key={i} style={{ fontFamily: FONT, fontWeight: 900, fontSize: i === title.length - 1 ? 104 : 62, lineHeight: 1.05, color: i === title.length - 1 ? '#ff5a3c' : '#1b1020' }}>{l}</div>)}
          </div>
        </div>
      )}
      {/* cadre polaroïd + flash pour la photo de famille */}
      {photo && (
        <AbsoluteFill style={{ border: '46px solid #fff', borderBottomWidth: 220, boxSizing: 'border-box', boxShadow: 'inset 0 0 0 6px #1b1020' }}>
          <div style={{ position: 'absolute', bottom: -190, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 70, color: '#1b1020' }}>📸 FAMILY 2026</div>
        </AbsoluteFill>
      )}
      {flash > 0 && <AbsoluteFill style={{ background: '#fff', opacity: flash }} />}
      {/* sous-titres */}
      {g && !endCard && (
        <div style={{ position: 'absolute', top: 1180, width: '100%', textAlign: 'center', transform: `scale(${0.6 + 0.4 * gp}) rotate(${(gi % 2 ? 2 : -2)}deg)` }}>
          <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 118, color: '#fff', textTransform: 'uppercase', ...stroke(14), textShadow: '0 10px 0 rgba(27,16,32,0.35)' }}>
            {g.map((w) => w.w).join(' ')}
          </span>
        </div>
      )}
      {/* carte de fin */}
      {endCard && (
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', background: `rgba(255,233,220,${0.55 * ec})` }}>
          <div style={{ transform: `scale(${ec}) rotate(${Math.sin(t * 5) * 3}deg)`, textAlign: 'center' }}>
            <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 96, color: '#fff', ...stroke(14), lineHeight: 1.1 }}>ARE YOU<br />THE YOUNGEST?</div>
            <div style={{ marginTop: 50, display: 'inline-block', background: '#ff3b5c', color: '#fff', fontFamily: FONT, fontWeight: 900, fontSize: 64, padding: '26px 60px', borderRadius: 80, border: '8px solid #1b1020', boxShadow: '0 12px 0 #1b1020', transform: `scale(${1 + Math.sin(t * 8) * 0.05})` }}>FOLLOW FOR MORE ✨</div>
          </div>
        </AbsoluteFill>
      )}
      <Audio src={staticFile(voice)} />
      <Audio src={staticFile('music/sparkle.mp3')} volume={(f) => (f < durationInFrames - 20 ? 0.12 : 0.12 * (durationInFrames - f) / 20)} loop />
      <Sfx name="pop" at={0.05} fps={fps} volume={0.6} />
      {cuts.map((c) => <Sfx key={c} name="whoosh" at={c - 0.1} fps={fps} volume={0.5} />)}
      {photo && <Sfx name="stamp" at={photoStart + 0.05} fps={fps} volume={0.5} />}
      <Sfx name="tada" at={voiceEnd} fps={fps} volume={0.6} />
    </AbsoluteFill>
  );
};
