"""Contrôle des animations : chaque mini-scène doit rester affichée assez longtemps (moteur : minimum 1,6 s).

python3 scripts/check_timing.py public/<nom>.json stories/.../<nom>.json
Reproduit le calcul du moteur et affiche la durée de chaque mini-scène ; signale ce qui reste trop court.
"""
import json, sys

MIN_BEAT = 1.6
v = json.load(open(sys.argv[1])); story = json.load(open(sys.argv[2]))
sc = {s['id']: s for s in v['scenes']}


def at(words, w, fb):
    q = (w or '').lower()
    if not q:
        return fb
    for x in words:
        t = x['w'].lower()
        if t.startswith(q) or any(p.startswith(q) for p in t.replace('’', "'").split("'")):
            return x['start']
    return fb


def times(beats, words, start, end):
    n = len(beats); m = min(MIN_BEAT, (end - start) / n)
    raw = [start if i == 0 else at(words, b.get('at'), start + (end - start) * i / n) for i, b in enumerate(beats)]
    out = [start]
    for i in range(1, n):
        lo = out[-1] + m; hi = end - m * (n - i)
        out.append(min(max(raw[i], lo), max(lo, hi)))
    return out + [end]


bad = 0
def report(label, beats, sid, start, end):
    global bad
    words = [w for w in v['words'] if w['scene'] == sid]
    ts = times(beats, words, start, end)
    durs = [round(ts[i + 1] - ts[i], 2) for i in range(len(beats))]
    low = [d for d in durs if d < 1.2]
    bad += bool(low)
    print(f"  {'⚠️' if low else '✓'} {label}: " + ', '.join(f"{b.get('type', '?')} {d}s" for b, d in zip(beats, durs)))


fmt = story.get('format', 'ranking')
if fmt == 'ranking':
    for r in story['ranks']:
        sid = f"r{r['rank']}story"; s = sc[sid]
        beats = (r.get('prop') or {}).get('beats') or [r.get('prop')]
        if story.get('mystery') and r['rank'] == 1:
            start = s['start']
        else:
            start = max(s['start'] + 1.2, min(s['start'] + (s['end'] - s['start']) * 0.42, s['end'] - len(beats) * 1.6))
        report(sid, beats, sid, start, s['end'])
elif fmt == 'horoscope':
    for i, it in enumerate(story['signs'], 1):
        s = sc[f's{i}']; b = it.get('beat') or {}
        report(f's{i}', b.get('beats') or [b], f's{i}', s['start'] + 1, s['end'])
elif fmt == 'about':
    for k, b in (story.get('beats') or {}).items():
        s = sc[k]; report(k, b.get('beats') or [b], k, s['start'] + 0.3, s['end'])
print('Contrôle animations :', 'OK' if not bad else f'{bad} scène(s) courte(s), à surveiller')
