"""Musiques de fond composées par calcul (100 % originales, libres de droits, 0 €).

python3 scripts/music.py  ->  public/music/{dreamy,lofi,mystic,sparkle}.wav (boucles de 64 s, 44,1 kHz)
Volume volontairement doux : elles sont mixées très bas sous la voix.
"""
import os
import numpy as np
import soundfile as sf

SR = 44100
rng = np.random.default_rng(7)
os.makedirs('public/music', exist_ok=True)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def lowpass(x, cutoff):
    # filtre passe-bas simple (une pôle), appliqué deux fois pour adoucir
    a = np.exp(-2 * np.pi * cutoff / SR)
    for _ in range(2):
        y = np.empty_like(x)
        acc = 0.0
        b = 1 - a
        for i in range(0, len(x), 4096):
            seg = x[i:i + 4096]
            out = np.empty_like(seg)
            for j, v in enumerate(seg):
                acc = b * v + a * acc
                out[j] = acc
            y[i:i + 4096] = out
        x = y
    return x


def lp_fast(x, cutoff):
    # passe-bas rapide par convolution (fenêtre sinc), assez bon pour des nappes
    n = 255
    fc = cutoff / SR
    k = np.arange(n) - (n - 1) / 2
    h = np.sinc(2 * fc * k) * np.hanning(n)
    h /= h.sum()
    return np.convolve(x, h, mode='same')


def env(n, a, r):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
    return e


def pad(freqs, dur, bright=1800):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for f in freqs:
        for det in (-0.12, 0.0, 0.13):
            ph = rng.uniform(0, 2 * np.pi)
            ff = f * 2 ** (det / 12)
            # dent de scie douce (somme de 6 harmoniques)
            x += sum(np.sin(2 * np.pi * ff * h * t + ph * h) / h for h in range(1, 7))
    x = lp_fast(x, bright)
    att = np.minimum(1, t / 0.8)
    rel = np.minimum(1, (dur - t) / 0.8)
    return x * att * rel / (len(freqs) * 3)


def bell(f, dur=1.6):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 10)
    return x * env(n, 0.004, 0.55)


def pluck(f, dur=0.9):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * h * t) * (0.6 ** h) for h in range(1, 6))
    return x * env(n, 0.002, 0.22)


def kick():
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    f = 110 * np.exp(-t * 28) + 42
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.13)


def hat():
    n = int(0.06 * SR)
    x = rng.standard_normal(n)
    x = x - lp_fast(x, 6000)
    return x * env(n, 0.0005, 0.018) * 0.5


def snare():
    n = int(0.22 * SR)
    t = np.arange(n) / SR
    x = lp_fast(rng.standard_normal(n), 3500) * env(n, 0.001, 0.07) + 0.4 * np.sin(2 * np.pi * 190 * t) * env(n, 0.001, 0.05)
    return x


def add(buf, x, at):
    i = int(at * SR)
    j = min(len(buf), i + len(x))
    if i < len(buf):
        buf[i:j] += x[: j - i]


def reverb(x, mix=0.25):
    # réverbe légère : quelques échos filtrés
    y = x.copy()
    for d, g in [(0.031, 0.5), (0.047, 0.42), (0.071, 0.35), (0.113, 0.28), (0.173, 0.2), (0.257, 0.14)]:
        k = int(d * SR)
        y[k:] += g * x[:-k]
    return x * (1 - mix) + lp_fast(y, 4000) * mix


def master(x, name):
    x = x / (np.abs(x).max() + 1e-9) * 0.9
    # fondu sur 30 ms aux extrémités pour une boucle sans clic
    f = int(0.03 * SR)
    x[:f] *= np.linspace(0, 1, f)
    x[-f:] *= np.linspace(1, 0, f)
    sf.write(f'public/music/{name}.wav', np.stack([x, np.roll(x, 90)], 1).astype(np.float32), SR)
    print(name, round(len(x) / SR, 1), 's')


def song(name, bpm, prog, style):
    beat = 60 / bpm
    bar = 4 * beat
    bars = int(round(64 / bar / len(prog))) * len(prog)
    total = bars * bar
    buf = np.zeros(int(total * SR) + SR)
    for b in range(bars):
        root, chord = prog[b % len(prog)]
        t0 = b * bar
        notes = [midi(root + c) for c in chord]
        add(buf, pad(notes, bar + 0.6, 1400 if style == 'mystic' else 2000) * 0.9, t0)
        add(buf, pad([midi(root - 12)], bar + 0.3, 400) * 0.8, t0)  # basse douce
        if style in ('dreamy', 'mystic', 'sparkle'):
            arp = [0, 2, 1, 3, 2, 1] if style != 'sparkle' else [0, 1, 2, 3, 2, 1, 0, 2]
            step = bar / len(arp)
            for k, ci in enumerate(arp):
                f = midi(root + 12 + chord[ci % len(chord)])
                add(buf, (bell(f) if style != 'sparkle' else pluck(f * 2)) * (0.22 if style != 'sparkle' else 0.16), t0 + k * step)
        if style in ('lofi', 'sparkle'):
            for k in range(4):
                if k in (0,) or (k == 2 and style == 'lofi'):
                    add(buf, kick() * 0.55, t0 + k * beat)
                if k in (1, 3):
                    add(buf, snare() * 0.25, t0 + k * beat)
                for e in range(2):
                    add(buf, hat() * (0.5 if e else 0.3), t0 + k * beat + e * beat * 0.56)
            if style == 'lofi':
                for k, ci in enumerate([0, 2, 1, 2]):
                    add(buf, pluck(midi(root + 12 + chord[ci])) * 0.2, t0 + k * beat + beat * 0.5)
    buf = buf[: int(total * SR)]
    if style == 'lofi':
        buf += lp_fast(rng.standard_normal(len(buf)), 2500) * 0.004  # grain vinyle
    master(reverb(buf, 0.35), name)


# accords en demi-tons à partir de la fondamentale (MIDI)
M7 = [0, 4, 7, 11]
m7 = [0, 3, 7, 10]
add9 = [0, 4, 7, 14]
song('dreamy', 72, [(53, M7), (52, m7), (50, m7), (48, add9)], 'dreamy')       # Fmaj7 Em7 Dm7 Cadd9
song('lofi', 84, [(50, m7), (55, [0, 4, 7, 10]), (48, M7), (57, m7)], 'lofi')    # Dm7 G7 Cmaj7 Am7
song('mystic', 66, [(57, m7), (53, M7), (55, add9), (52, m7)], 'mystic')        # Am7 Fmaj7 Gadd9 Em7
song('sparkle', 96, [(48, add9), (57, m7), (53, M7), (55, add9)], 'sparkle')    # Cadd9 Am7 Fmaj7 Gadd9
