"""Bruitages du format Portrait (style MindLoop) : générés par calcul, 0 €, aucun fichier externe.
Sortie : public/sfx/p_<nom>.wav"""
import os
import numpy as np, soundfile as sf

SR = 44100
rng = np.random.default_rng(7)
os.makedirs('public/sfx', exist_ok=True)


def env(n, a=0.002, d=0.08):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def tone(f, dur, a=0.002, d=0.1, harm=((1, 1),)):
    n = int(dur * SR); t = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * f * k * t) * w for k, w in harm) * env(n, a, d)


def lowpass(x, k):
    return np.convolve(x, np.ones(k) / k, 'same')


def save(name, x, peak=0.8):
    x = x / (np.abs(x).max() + 1e-9) * peak
    fade = min(len(x), int(0.01 * SR))
    x[-fade:] *= np.linspace(1, 0, fade)
    sf.write(f'public/sfx/p_{name}.wav', x.astype(np.float32), SR)


# message envoyé / reçu (bulle)
m = np.zeros(int(0.35 * SR))
a = tone(1480, 0.18, d=0.05, harm=((1, 1), (2, .2)))
b = tone(1975, 0.2, d=0.06, harm=((1, 1), (2, .2)))
m[:len(a)] += a; m[int(0.07 * SR):int(0.07 * SR) + len(b)] += b
save('msg', m)

# ding cristallin (ampoule, sauvegarde, apparition importante)
save('ding', tone(2093, 0.9, d=0.22, harm=((1, 1), (2.01, .35), (3.02, .12))))

# clac d'étiquette collée : claquement sec + petit corps
n = int(0.18 * SR); t = np.arange(n) / SR
clack = rng.standard_normal(n) * env(n, 0.0003, 0.008)
body = np.sin(2 * np.pi * (420 * np.exp(-t * 30) + 180) * t) * env(n, 0.001, 0.04)
save('clack', lowpass(clack, 3) + 0.8 * body)

# boum grave (cadenas, gros moment)
n = int(0.9 * SR); t = np.arange(n) / SR
boom = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-t * 6) + 38) / SR) * env(n, 0.002, 0.28)
boom += lowpass(rng.standard_normal(n), 40) * env(n, 0.001, 0.05) * 0.6
save('boom', boom)

# clic de souris / bouton
n = int(0.06 * SR)
save('click', lowpass(rng.standard_normal(n), 2) * env(n, 0.0002, 0.004) + tone(3200, 0.06, 0.0002, 0.006) * 0.5)

# scintillement (flash, révélation, finale) : arpège de cloches + souffle aigu
n = int(1.8 * SR); sh = np.zeros(n)
for i, f in enumerate([1568, 2093, 2637, 3136, 4186, 3520, 2637]):
    s = tone(f, 1.0, 0.001, 0.25, harm=((1, 1), (2.7, .15)))
    o = int(i * 0.06 * SR); sh[o:o + len(s)] += s * (0.9 - i * 0.07)
air = rng.standard_normal(n); air = air - lowpass(air, 6)
sh += air * env(n, 0.3, 0.5) * 0.25
save('shimmer', sh)

# balayage de scanner (montée sinusoïdale douce)
n = int(1.1 * SR); t = np.arange(n) / SR
f = 300 + 1500 * (t / t[-1]) ** 2
scan = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / t[-1]) ** 2 * 0.6
scan += np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * np.sin(np.pi * t / t[-1]) ** 3 * 0.25
save('scan', scan)

# tic (frappe clavier / compteur)
n = int(0.04 * SR)
save('tick', lowpass(rng.standard_normal(n), 2) * env(n, 0.0002, 0.006) + tone(1800, 0.04, 0.0002, 0.005) * 0.4)

# souffle de transition (court, doux)
n = int(0.32 * SR); t = np.arange(n) / SR
wh = lowpass(rng.standard_normal(n), 25) * np.sin(np.pi * t / t[-1]) ** 2
save('whoosh', wh)

# pulsation grave (ondes / volume)
n = int(0.5 * SR); t = np.arange(n) / SR
save('pulse', np.sin(2 * np.pi * 70 * t) * env(n, 0.005, 0.12) + np.sin(2 * np.pi * 140 * t) * env(n, 0.005, 0.06) * 0.4)

# murmure de foule (bruit filtré modulé)
n = int(2.5 * SR); t = np.arange(n) / SR
cr = lowpass(rng.standard_normal(n), 60) - lowpass(rng.standard_normal(n), 400) * 0.5
cr *= (0.6 + 0.4 * np.sin(2 * np.pi * 3.3 * t + rng.uniform(0, 6))) * np.minimum(1, t / 0.4) * np.minimum(1, (t[-1] - t) / 0.5)
save('crowd', cr, 0.5)

# pop d'apparition
n = int(0.12 * SR); t = np.arange(n) / SR
save('pop', np.sin(2 * np.pi * np.cumsum(900 * np.exp(-t * 18) + 250) / SR) * env(n, 0.001, 0.04))
print('sfx portrait ok')
