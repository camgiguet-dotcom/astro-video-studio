"""Musique de fond « cosmic » pour le format Portrait : mystique, sombre, très lente, sans batterie.
100 % composée par calcul (libre de droits, 0 €). Boucle de ~64 s.
python3 scripts/music_cosmic.py  ->  public/music/cosmic.wav
"""
import os
import numpy as np
import soundfile as sf

SR = 44100
rng = np.random.default_rng(11)
os.makedirs('public/music', exist_ok=True)


def midi(n):
    return 440 * 2 ** ((n - 69) / 12)


def lp(x, cutoff):
    # passe-bas 1 pôle appliqué 3 fois (doux)
    a = np.exp(-2 * np.pi * cutoff / SR)
    for _ in range(3):
        y = np.empty_like(x); acc = 0.0
        b = 1 - a
        for i in range(0, len(x), 4096):  # vectorisé par blocs
            seg = x[i:i + 4096]
            out = np.empty_like(seg)
            for j, v in enumerate(seg):
                acc = b * v + a * acc
                out[j] = acc
            y[i:i + 4096] = out
        x = y
    return x


def lp_fast(x, cutoff):
    # passe-bas rapide par FFT
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x))


def pad(freqs, dur, bright=900):
    n = int(dur * SR); t = np.arange(n) / SR
    x = np.zeros(n)
    for f in freqs:
        for det in (-0.08, 0.0, 0.09):
            ph = rng.uniform(0, 2 * np.pi); ff = f * 2 ** (det / 12)
            x += sum(np.sin(2 * np.pi * ff * h * t + ph * h) / h ** 1.3 for h in range(1, 6))
    x = lp_fast(x, bright)
    # respiration lente du volume
    x *= 0.75 + 0.25 * np.sin(2 * np.pi * t / dur * 1.0 - np.pi / 2) ** 2
    att = np.minimum(1, t / 2.5); rel = np.minimum(1, (dur - t) / 2.5)
    return x * att * rel / (len(freqs) * 3)


def bell(f, dur=4.0):
    n = int(dur * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 3) + 0.12 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 6)
    return x * np.minimum(1, t / 0.006) * np.exp(-t / 1.4)


def add(buf, x, at):
    i = int(at * SR); j = min(len(buf), i + len(x))
    if i < len(buf):
        buf[i:j] += x[: j - i]


def reverb(x, mix=0.5):
    y = x.copy()
    for d, g in [(0.043, 0.55), (0.067, 0.5), (0.097, 0.45), (0.149, 0.4), (0.211, 0.35), (0.307, 0.3), (0.431, 0.24), (0.613, 0.18), (0.89, 0.12)]:
        k = int(d * SR); y[k:] += g * x[:-k]
    return x * (1 - mix) + lp_fast(y, 3000) * mix


BPM = 52
bar = 4 * 60 / BPM
# ré mineur : Dm(add9) - B♭maj7 - Gm7 - A(sus4)
prog = [(50, [0, 3, 7, 14]), (46, [0, 4, 7, 11]), (43, [0, 3, 7, 10]), (45, [0, 5, 7, 12])]
bars = int(round(64 / bar / len(prog))) * len(prog)
total = bars * bar
buf = np.zeros(int(total * SR) + SR * 5)
scale = [62, 65, 67, 69, 72, 74, 77]  # ré mineur pentatonique, octave haute
for b in range(bars):
    root, chord = prog[b % len(prog)]
    t0 = b * bar
    add(buf, pad([midi(root + c) for c in chord], bar + 2.5) * 0.9, t0)
    add(buf, pad([midi(root - 12), midi(root - 24)], bar + 2.5, 260) * 1.1, t0)  # bourdon grave
    for k in range(2):  # 2 cloches éparses par mesure, à des moments irréguliers
        if rng.random() < 0.8:
            add(buf, bell(midi(rng.choice(scale) + 12)) * 0.16, t0 + k * bar / 2 + rng.uniform(0, bar / 4))
# souffle cosmique (bruit filtré qui monte et descend lentement)
n = len(buf); t = np.arange(n) / SR
air = lp_fast(rng.standard_normal(n), 1800) - lp_fast(rng.standard_normal(n), 300)
buf += air * 0.018 * (0.5 + 0.5 * np.sin(2 * np.pi * t / 16) ** 2)
x = reverb(buf, 0.5)
# boucle sans couture : la queue de réverbe revient au début
L = int(total * SR)
tail = x[L:]
x = x[:L].copy(); x[:len(tail)] += tail
x = x / (np.abs(x).max() + 1e-9) * 0.9
f = int(0.05 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
sf.write('public/music/cosmic.wav', np.stack([x, np.roll(x, 140)], 1).astype(np.float32), SR)
print('cosmic', round(L / SR, 1), 's')
