"""Concepts du jour : 6 vidéos, 6 concepts différents tirés au hasard (plus d'horoscope depuis le 2026-12-03).
Tirage fixé par la date (relancer le même jour donne le même résultat).
Usage : python3 scripts/pick_concepts.py [AAAA-MM-JJ]"""
import datetime as dt, os, random, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
POOL = ['portrait', 'each-sign', 'top3', 'pov', 'mystery', 'flags', 'month']
day = sys.argv[1] if len(sys.argv) > 1 else dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%d')
if os.path.exists(os.path.join(ROOT, 'stories', 'written', day + '.txt')):
    print(f'{day} : ALL DONE, the stories of today are already written. Write nothing and stop.')
    raise SystemExit(0)
picked = random.Random(day).sample(POOL, 6)
plan = os.path.join(ROOT, 'stories', 'plan', day + '.txt')
if os.path.exists(plan):  # planning imposé pour ce jour
    picked = [l.strip() for l in open(plan) if l.strip() and not l.startswith('#')]
print(f'{day} : NO horoscope')
for i, c in enumerate(picked, 1):
    print(f'video {i}: {c}')
