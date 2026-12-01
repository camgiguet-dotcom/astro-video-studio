// Musique de fond très douce, qui baisse encore quand la voix parle (« ducking »).
import React from 'react';
import { Audio, staticFile, useVideoConfig } from 'remotion';

const TRACKS = ['dreamy', 'lofi', 'mystic', 'sparkle', 'cosmic'];
const BY_FORMAT = { ranking: ['mystic', 'dreamy'], tarot: ['mystic', 'dreamy'], horoscope: ['sparkle', 'dreamy'], about: ['lofi', 'sparkle'] };

const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export const pickTrack = (story) => {
  if (story.music && TRACKS.includes(story.music)) return story.music;
  const pool = BY_FORMAT[story.format || 'ranking'] || TRACKS;
  return pool[hash(JSON.stringify(story.title || story.sign || story.date || story.number || '')) % pool.length];
};

export const BgMusic = ({ v, story, base = 0.15, duck = 0.08 }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const words = v.words || [];
  const volume = (f) => {
    const t = f / fps;
    const talking = words.some((w) => t >= w.start - 0.12 && t <= w.end + 0.2);
    const fadeIn = Math.min(1, f / (fps * 0.8));
    const fadeOut = Math.min(1, (durationInFrames - f) / (fps * 1.5));
    return (talking ? duck : base) * fadeIn * Math.max(0, fadeOut);
  };
  return <Audio src={staticFile(`music/${pickTrack(story)}.mp3`)} loop volume={volume} />;
};
