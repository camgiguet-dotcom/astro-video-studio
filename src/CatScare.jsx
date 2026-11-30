// Court métrage brainrot « It's just the cat » : images Blender (24 i/s) + textes + voix + bande-son.
import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate, spring } from 'remotion';

const FONT = '"Cosmic Display", "Studio Condensed", sans-serif';
const stroke = (w) => ({ WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill' });
const LINES = [
  { id: 'l1', at: 1.6, text: "WHILE THEY'RE OUT PARTYING, BY THE WAY", who: 'blondie' },
  { id: 'l2', at: 5.2, text: 'WAIT... DID YOU HEAR THAT?', who: 'fishy' },
  { id: 'l3', at: 8.3, text: 'STAY BEHIND ME.', who: 'blondie' },
  { id: 'l4', at: 15.35, text: 'AAAAAAH!', who: 'fishy' },
  { id: 'l5', at: 17.0, text: "BRO. IT'S A CAT.", who: 'blondie' },
];
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };

export const CatScare = ({ frames = 480 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const bf = Math.min(frames - 1, Math.floor(t * 24));
  // zooms et secousses aux moments forts
  let z = 1.03, sx = 0, sy = 0;
  for (const [at, amp] of [[4.4, 0.1], [15.3, 0.16], [17.05, 0.22]]) {
    const d = t - at;
    if (d > 0 && d < 0.6) { z += amp * Math.exp(-d * 6); sx += Math.sin(frame * 3.1) * 30 * Math.exp(-d * 7); sy += Math.cos(frame * 2.7) * 30 * Math.exp(-d * 7); }
  }
  if (t > 17.05) z += 0.08 * Math.min(1, (t - 17.05) * 2);
  const horror = t > 4.8 && t < 15.5;
  const pulse = horror ? 0.35 + 0.25 * Math.abs(Math.sin(t * (2 + (t - 4.8) * 0.4))) : 0;
  const line = [...LINES].reverse().find((l) => t >= l.at - 0.05 && t < l.at + 2.4);
  const lp = line ? spring({ frame: frame - Math.round(line.at * fps), fps, config: { damping: 9, stiffness: 240 } }) : 0;
  const flash = interpolate(t, [15.28, 15.33, 15.6], [0, 1, 0], clamp) + interpolate(t, [4.38, 4.42, 4.7], [0, 0.6, 0], clamp);
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${z})` }}>
        <Img src={staticFile(`catscare/f_${String(bf).padStart(4, '0')}.jpg`)} style={{ width: 1080, height: 1920, objectFit: 'cover' }} />
      </AbsoluteFill>
      {horror && <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, transparent 45%, rgba(140,0,0,${pulse}) 100%)` }} />}
      {/* grain de film */}
      <AbsoluteFill style={{ opacity: 0.08, backgroundImage: `repeating-linear-gradient(${frame * 37 % 180}deg, #fff 0 1px, transparent 1px 3px)` }} />
      {/* hook */}
      {t < 1.2 && (
        <div style={{ position: 'absolute', top: 260, width: '100%', textAlign: 'center', transform: `scale(${1 + Math.sin(frame / 2) * 0.03}) rotate(-3deg)` }}>
          <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 130, color: '#ff2a2a', ...stroke(14) }}>WAIT FOR IT 💀</span>
        </div>
      )}
      {t >= 1.2 && t < 4.4 && (
        <div style={{ position: 'absolute', top: 210, width: '100%', textAlign: 'center', opacity: interpolate(t, [1.2, 1.5], [0, 1], clamp) }}>
          <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 64, color: '#fff', ...stroke(9) }}>🕒 3:07 AM</span>
        </div>
      )}
      {/* répliques */}
      {line && (
        <div style={{ position: 'absolute', top: line.who === 'fishy' ? 1250 : 1150, left: 60, right: 60, textAlign: 'center', transform: `scale(${0.5 + 0.5 * lp}) rotate(${line.who === 'fishy' ? 2 : -2}deg)` }}>
          <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: line.text.length > 22 ? 78 : 104, lineHeight: 1.1, color: line.who === 'fishy' ? '#7fe3ff' : '#ffe14d', ...stroke(14) }}>{line.text}</span>
        </div>
      )}
      {t > 17.6 && (
        <div style={{ position: 'absolute', top: 300, width: '100%', textAlign: 'center', transform: `scale(${spring({ frame: frame - Math.round(17.6 * fps), fps, config: { damping: 7, stiffness: 200 } })}) rotate(${Math.sin(t * 9) * 4}deg)` }}>
          <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 120, color: '#fff', ...stroke(16) }}>IT WAS THE CAT 💀</span>
        </div>
      )}
      {flash > 0 && <AbsoluteFill style={{ background: '#fff', opacity: flash }} />}
      <Audio src={staticFile('catscare-audio/soundtrack.wav')} volume={0.8} />
      {LINES.map((l) => (
        <Sequence key={l.id} from={Math.round(l.at * fps)} layout="none"><Audio src={staticFile(`catscare-audio/${l.id}.wav`)} volume={1.6} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};
