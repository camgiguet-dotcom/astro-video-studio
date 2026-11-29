"""Bruitages générés par calcul (0 €, aucun fichier externe) : tick de machine à sous, ding, whoosh, pop."""
import numpy as np, soundfile as sf

SR = 44100
rng = np.random.default_rng(1)


def env(n, a=0.002, d=0.08):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)


def save(name, x):
    x = x / (np.abs(x).max() + 1e-9) * 0.8
    sf.write(f'public/sfx/{name}.wav', x.astype(np.float32), SR)


import os
os.makedirs('public/sfx', exist_ok=True)

# spin: 1.2 s of fast clicks
n = int(1.2 * SR)
spin = np.zeros(n)
click_n = int(0.012 * SR)
click = rng.standard_normal(click_n) * env(click_n, 0.0005, 0.003) + np.sin(2 * np.pi * 2400 * np.arange(click_n) / SR) * env(click_n, 0.0005, 0.004)
for i in range(0, n - click_n, int(0.045 * SR)):
    spin[i:i + click_n] += click * rng.uniform(0.6, 1)
save('spin', spin)

# ding (stop)
n = int(0.9 * SR); t = np.arange(n) / SR
ding = sum(np.sin(2 * np.pi * f * t) * w for f, w in [(1318.5, 1), (1975.5, .5), (2637, .25)]) * env(n, 0.002, 0.25)
save('ding', ding)

# whoosh (transition)
n = int(0.45 * SR); t = np.arange(n) / SR
noise = rng.standard_normal(n)
k = np.ones(40) / 40
wh = np.convolve(noise, k, 'same') * np.sin(np.pi * t / t[-1]) ** 2
save('whoosh', wh)

# pop (elements appear)
n = int(0.12 * SR); t = np.arange(n) / SR
f = 900 * np.exp(-t * 18) + 250
pop = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.04)
save('pop', pop)

# notification (2 notes)
n = int(0.5 * SR); t = np.arange(n) / SR
no = np.sin(2 * np.pi * 1046.5 * t) * env(n, 0.002, 0.08)
no[int(0.12 * SR):] += (np.sin(2 * np.pi * 1568 * t) * env(n, 0.002, 0.12))[: n - int(0.12 * SR)]
save('notif', no)
print('sfx ok')

# stamp (tampon : impact sourd + claquement)
n = int(0.35 * SR); t = np.arange(n) / SR
thump = np.sin(2 * np.pi * (140 * np.exp(-t * 20) + 55) * t) * env(n, 0.001, 0.09)
clack = rng.standard_normal(n) * env(n, 0.0005, 0.012)
save('stamp', thump + 0.5 * clack)

# tada (révélation : arpège montant)
n = int(1.2 * SR); t = np.arange(n) / SR
tada = np.zeros(n)
for i, f in enumerate([523.25, 659.25, 783.99, 1046.5]):
    o = int(i * 0.08 * SR)
    seg = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(n, 0.003, 0.5)
    tada[o:] += seg[: n - o]
save('tada', tada)
print('sfx+ ok')
