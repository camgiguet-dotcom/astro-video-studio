"""Vérifie des histoires avant envoi : python3 scripts/validate.py stories/queue/*.json  (sortie 0 = tout est bon)."""
import json, os, re, sys
src = open(os.path.join(os.path.dirname(__file__), 'render_queue.py')).read().split('\ndef run(')[0]
src = src.replace('os.chdir(ROOT)', '')
ns = {'__file__': os.path.join(os.path.dirname(os.path.abspath(__file__)), 'render_queue.py')}
exec(src, ns)
bad = 0
for f in sys.argv[1:]:
    s = json.load(open(f))
    errs = []
    try:
        ns['check'](s, f)
    except SystemExit as e:
        errs.append(str(e))
    # mots déclencheurs présents dans le texte de leur scène
    text = {x['id']: x['text'].lower() for x in s['scenes']}
    def has(sid, w):
        toks = re.findall(r"\w+", text.get(sid, '').replace("'", ' ').replace('’', ' '))
        return not w or any(tok.startswith(w.lower()) for tok in toks)
    def scan(obj, sid):
        if isinstance(obj, dict):
            for k in ('at', 'stampAt', 'starAt', 'envelopeAt', 'circleAt'):
                if isinstance(obj.get(k), str) and not has(sid, obj[k]):
                    errs.append(f"{sid}: mot « {obj[k]} » absent du texte")
            for v in obj.values():
                scan(v, sid)
        elif isinstance(obj, list):
            for v in obj:
                scan(v, sid)
    fmt = s.get('format', 'ranking')
    if fmt == 'ranking':
        for r in s['ranks']:
            scan(r.get('prop'), f"r{r['rank']}story")
    elif fmt == 'horoscope':
        for i, it in enumerate(s['signs'], 1):
            scan(it.get('beat'), f's{i}')
    elif fmt == 'about':
        for k, b in (s.get('beats') or {}).items():
            scan(b, k)
        for r in s.get('rankings', []):
            if not has('rank', r.get('at')):
                errs.append(f"rank: mot « {r.get('at')} » absent")
    elif fmt == 'tarot':
        for p in s['picks']:
            sid = f"p{p['rank']}"
            scan(p.get('items'), sid); scan(p.get('stamp'), sid)
            for c in p.get('clues', []):
                if not has(sid, c):
                    errs.append(f"{sid}: indice « {c} » absent")
    print(('OK   ' if not errs else 'ERR  ') + f + ('' if not errs else '\n     ' + '\n     '.join(errs)))
    bad += bool(errs)
sys.exit(1 if bad else 0)
