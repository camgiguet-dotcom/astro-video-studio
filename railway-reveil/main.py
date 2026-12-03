"""Réveil Railway : déclenche les publications Instagram + YouTube à l'heure pile.

GitHub lance ses créneaux programmés avec des heures de retard (compte gratuit) ; Railway, lui, est à l'heure.
Cron Railway (UTC) : 7 1,6-18,20,21 * * *  (6 vidéos/jour) → 12h07 UTC = horoscope du jour, les autres créneaux = les autres vidéos.
Variable Railway : GH_TOKEN (jeton GitHub « fine-grained », dépôt astro-video-studio, droit Actions : Read and write).
  python3 main.py          -> déclenche selon l'heure
  python3 main.py --check  -> vérifie juste le jeton (ne publie rien)
"""
import datetime as dt, json, os, sys, time, urllib.request, urllib.error

REPO = os.environ.get('REPO', 'camgiguet-dotcom/astro-video-studio')
TOKEN = os.environ['GH_TOKEN']
WORKFLOWS = ['publish-instagram.yml', 'publish-youtube.yml']
PUBLISH_HOURS = {1, 12, 16, 21}  # 4 vidéos par jour : 13h, 17h, 22h, 2h à Paris (heure d'hiver)
# fabrication : relancée plusieurs fois ; ne fait rien si tout est déjà fabriqué
RENDER_HOURS = {6, 7, 8, 9, 10, 11, 13, 15, 17, 20}


def api(method, path, body=None):
    req = urllib.request.Request(f'https://api.github.com/repos/{REPO}{path}', method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={'Authorization': f'Bearer {TOKEN}', 'Accept': 'application/vnd.github+json',
                                          'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'reveil-publication'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.status


if '--check' in sys.argv:
    for wf in WORKFLOWS + ['render.yml']:
        print(wf, '→ accès OK' if api('GET', f'/actions/workflows/{wf}') == 200 else '→ ?')
    sys.exit(0)

hour = dt.datetime.now(dt.timezone.utc).hour
kind = 'other'
jobs = []
if hour in RENDER_HOURS:
    jobs.append(('render.yml', {'ref': 'main'}))
if hour in PUBLISH_HOURS:
    jobs += [(wf, {'ref': 'main', 'inputs': {'kind': kind}}) for wf in WORKFLOWS]
errors = 0
for wf, body in jobs:
    for attempt in range(4):  # GitHub indisponible : on insiste
        try:
            api('POST', f'/actions/workflows/{wf}/dispatches', body)
            print(f'{wf} déclenché ✓ ({hour}h UTC)')
            break
        except Exception as e:
            print(f'{wf} essai {attempt + 1} raté : {e}')
            time.sleep(20 * (attempt + 1))
    else:
        errors += 1
        print(f'{wf} ÉCHEC')
sys.exit(1 if errors else 0)
