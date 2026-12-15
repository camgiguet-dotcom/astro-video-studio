"""Concepts du jour : 4 vidéos, objectif n°1 = gagner des ABONNÉS (Camille, 2026-12-07).

Séries en 2 parties, la partie 2 sort le LENDEMAIN de la partie 1 :
  - each-sign : partie 1 = aries→virgo, partie 2 = libra→pisces (même thème)
  - mystery   : partie 1 = n°3 et n°2 (le n°1 est gardé secret), partie 2 = le n°1 (machine à sous)
Jour « partie 1 » : each-sign P1 + mystery P1 + pov + portrait (month arrêté le 2026-12-15)
Jour « partie 2 » : each-sign P2 + mystery P2 + pov + portrait
Si la partie 1 d'hier n'existe pas (jour raté), on recommence une partie 1.
Usage : python3 scripts/pick_concepts.py [AAAA-MM-JJ]"""
import datetime as dt, glob, json, os, random, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']
day = sys.argv[1] if len(sys.argv) > 1 else dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%d')
if os.path.exists(os.path.join(ROOT, 'stories', 'written', day + '.txt')):
    print(f'{day} : ALL DONE, the stories of today are already written. Write nothing and stop.')
    raise SystemExit(0)
yesterday = (dt.date.fromisoformat(day) - dt.timedelta(days=1)).isoformat()


def stories():
    for f in sorted(glob.glob(os.path.join(ROOT, 'stories', 'done', '*.json')) + glob.glob(os.path.join(ROOT, 'stories', 'queue', '*.json'))):
        try:
            yield f, json.load(open(f))
        except Exception:
            pass


def part1_of_yesterday(variant):
    for f, s in stories():
        if s.get('variant') == variant and s.get('part') == 1 and s.get('date') == yesterday:
            return os.path.relpath(f, ROOT), s
    return None, None


def pov_sign(d):
    """Signe du POV d'un jour donné : on tourne dans l'ordre du zodiaque (permet d'annoncer celui de demain)."""
    return SIGNS[(dt.date.fromisoformat(d).toordinal() + 4) % 12]  # 08/12 = libra (suite du pov virgo du 07/12)


lines = []
es_file, es = part1_of_yesterday('each-sign')
my_file, my = part1_of_yesterday('ranking')
p2_day = bool(es_file or my_file)

if es_file:
    lines.append(f'each-sign PART 2 : continue {es_file} (same theme « {es.get("series")} »), signs libra→pisces, "part": 2')
else:
    lines.append('each-sign PART 1 : new theme, signs aries→virgo only, "part": 1, finale teases part two')
if my_file:
    rv = my.get('reveal') or {}
    lines.append(f'mystery PART 2 : continue {my_file} (same theme « {my.get("series")} »), number one = {rv.get("sign")}, fake = {rv.get("fake")}, '
                 f'yesterday number three = {my.get("rank3")}, number two = {my.get("rank2")}, "part": 2')
else:
    lines.append('mystery PART 1 : new theme, signs from pick_signs.py, reveal number three and number two ONLY, keep number one secret in "reveal", "part": 1')
lines.append(f'pov : sign = {pov_sign(day)} ; finale teases tomorrow\'s sign = {pov_sign((dt.date.fromisoformat(day) + dt.timedelta(days=1)).isoformat())}')
# 2026-12-15 : « month babies » arrêté (stats IG : 60-73 % de swipe, 3-7 s regardées, le pire format) -> portrait tous les jours
lines.append('portrait : sign from pick_signs.py (rank1)')

head, tail = lines[:2], lines[2:]
random.Random(day).shuffle(tail)
picked = head + tail
plan = os.path.join(ROOT, 'stories', 'plan', day + '.txt')
if os.path.exists(plan):  # planning imposé pour ce jour
    picked = [l.strip() for l in open(plan) if l.strip() and not l.startswith('#')]
print(f'{day} : NO horoscope. Goal = FOLLOWERS. Every story has "date": "{day}" at the root.')
for i, c in enumerate(picked, 1):
    print(f'video {i}: {c}')
