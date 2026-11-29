"""Tirage au sort des signes pour les prochaines vidéos (évite de toujours retomber sur les mêmes).

Usage : python3 scripts/pick_signs.py [nombre_de_videos=5]
Pour chaque vidéo, donne n°3, n°2, faux n°2 et n°1, en favorisant les signes les MOINS utilisés récemment
(stories/done + stories/queue) et sans jamais reprendre le même trio qu'une vidéo existante.
L'écrivain d'histoires DOIT utiliser ces signes tels quels.
"""
import glob, json, random, sys, collections

SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']
n = int(sys.argv[1]) if len(sys.argv) > 1 else 5

used = collections.Counter()
trios = set()
for f in sorted(glob.glob('stories/done/*.json') + glob.glob('stories/queue/*.json') + glob.glob('stories/*.json'))[-30:]:
    try:
        s = json.load(open(f))
    except Exception:
        continue
    ranks = [r['sign'] for r in s.get('ranks', [])]
    used.update(ranks)
    if len(ranks) == 3:
        trios.add(frozenset(ranks))

rng = random.SystemRandom()
out = []
for i in range(n):
    for _ in range(500):
        # poids : plus un signe a servi, moins il a de chances d'être tiré
        pool = SIGNS[:]
        weights = [1 / (1 + used[s] + 2 * sum(s in o['signs'] for o in out)) for s in pool]
        pick = []
        while len(pick) < 3:
            s = rng.choices(pool, weights)[0]
            if s not in pick:
                pick.append(s)
        if frozenset(pick) in trios:
            continue
        fake = rng.choice([s for s in SIGNS if s not in pick])
        break
    trios.add(frozenset(pick))
    used.update(pick)
    out.append({'signs': pick, 'r3': pick[0], 'r2': pick[1], 'r2_fake': fake, 'r1': pick[2]})

for i, o in enumerate(out, 1):
    print(f"video {i}: rank3={o['r3']}  rank2={o['r2']} (fake: {o['r2_fake']})  rank1={o['r1']}")
