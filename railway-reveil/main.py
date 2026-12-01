"""Réveil Railway : déclenche les publications Instagram + YouTube à l'heure pile.

GitHub lance ses créneaux programmés avec des heures de retard (compte gratuit) ; Railway, lui, est à l'heure.
Cron Railway (UTC) : 7 1,12,14,16,18,21 * * *  (6 vidéos/jour) → 12h07 UTC = horoscope du jour, les autres créneaux = les autres vidéos.
Variable Railway : GH_TOKEN (jeton GitHub « fine-grained », dépôt astro-video-studio, droit Actions : Read and write).
  python3 main.py          -> déclenche selon l'heure
  python3 main.py --check  -> vérifie juste le jeton (ne publie rien)
"""
import datetime as dt, json, os, sys, urllib.request, urllib.error

REPO = os.environ.get('REPO', 'camgiguet-dotcom/astro-video-studio')
TOKEN = os.environ['GH_TOKEN']
WORKFLOWS = ['publish-instagram.yml', 'publish-youtube.yml']


def api(method, path, body=None):
    req = urllib.request.Request(f'https://api.github.com/repos/{REPO}{path}', method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={'Authorization': f'Bearer {TOKEN}', 'Accept': 'application/vnd.github+json',
                                          'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'reveil-publication'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.status


if '--check' in sys.argv:
    for wf in WORKFLOWS:
        print(wf, '→ accès OK' if api('GET', f'/actions/workflows/{wf}') == 200 else '→ ?')
    sys.exit(0)

hour = dt.datetime.now(dt.timezone.utc).hour
kind = 'horoscope' if hour == 12 else 'other'
errors = 0
for wf in WORKFLOWS:
    try:
        api('POST', f'/actions/workflows/{wf}/dispatches', {'ref': 'main', 'inputs': {'kind': kind}})
        print(f'{wf} déclenché ✓ ({kind}, {hour}h UTC)')
    except urllib.error.HTTPError as e:
        errors += 1
        print(f'{wf} ÉCHEC {e.code} : {e.read().decode()[:300]}')
sys.exit(1 if errors else 0)
