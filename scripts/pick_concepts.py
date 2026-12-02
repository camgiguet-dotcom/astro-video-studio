"""Concepts du jour (6 vidéos) : l'horoscope du jour + 5 concepts tirés au hasard, sans doublon.
Tirage fixé par la date (relancer le même jour donne le même résultat).
Usage : python3 scripts/pick_concepts.py [AAAA-MM-JJ]"""
import datetime as dt, random, sys

POOL = ['portrait', 'each-sign', 'top3', 'pov', 'mystery', 'flags', 'month']
day = sys.argv[1] if len(sys.argv) > 1 else dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%d')
import os
if os.path.exists(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'stories', 'written', day + '.txt')):
    print(f'{day} : ALL DONE, the stories of today are already written. Write nothing and stop.')
    raise SystemExit(0)
rng = random.Random(day)
picked = rng.sample(POOL, 5)
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
plan = os.path.join(ROOT, 'stories', 'plan', day + '.txt')
if os.path.exists(plan):  # planning imposé pour ce jour (ex. vidéos déjà fabriquées la veille)
    picked = [l.strip() for l in open(plan) if l.strip() and not l.startswith('#')]
if any(os.path.exists(os.path.join(ROOT, 'stories', d, f'horoscope-{day}.json')) for d in ('done', 'queue')):
    print(f'{day} : horoscope ALREADY MADE, do not write it')
    for i, c in enumerate(picked, 2):
        print(f'video {i}: {c}')
    raise SystemExit(0)
d = int(day[-2:])
part = 'part 1 (aries -> virgo)' if d % 2 == 0 else 'part 2 (libra -> pisces)'
print(f'{day} : horoscope {part}')
for i, c in enumerate(picked, 2):
    print(f'video {i}: {c}')
