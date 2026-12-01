"""Concepts du jour (6 vidéos) : l'horoscope du jour + 5 concepts tirés au hasard, sans doublon.
Tirage fixé par la date (relancer le même jour donne le même résultat).
Usage : python3 scripts/pick_concepts.py [AAAA-MM-JJ]"""
import datetime as dt, random, sys

POOL = ['portrait', 'each-sign', 'top3', 'pov', 'mystery', 'flags', 'month']
day = sys.argv[1] if len(sys.argv) > 1 else dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%d')
rng = random.Random(day)
picked = rng.sample(POOL, 5)
d = int(day[-2:])
part = 'part 1 (aries -> virgo)' if d % 2 == 0 else 'part 2 (libra -> pisces)'
print(f'{day} : horoscope {part}')
for i, c in enumerate(picked, 2):
    print(f'video {i}: {c}')
