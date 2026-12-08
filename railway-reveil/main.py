"""Réveil Railway : déclenche les publications Instagram + YouTube à l'heure pile.

GitHub lance ses créneaux programmés avec des heures de retard (compte gratuit) ; Railway, lui, est à l'heure.
Cron Railway (UTC) : 7 1,6-18,20,21 * * *  (6 vidéos/jour) → 12h07 UTC = horoscope du jour, les autres créneaux = les autres vidéos.
Variable Railway : GH_TOKEN (jeton GitHub « fine-grained », dépôts astro-video-studio ET kartograph-studio, droit Actions : Read and write).
Der Kartograf (kartograph-studio) : 1 Reel Instagram à 12:00, 17:00, 19:30 heure de Berlin (vidéos fabriquées la nuit).
  Le passage de l'heure d'avant lance le workflow avec at=HH:MM : il attend et publie pile à l'heure.
  YouTube n'a besoin de rien : les vidéos y sont déjà programmées à la fabrication.
  python3 main.py          -> déclenche selon l'heure
  python3 main.py --check  -> vérifie juste le jeton (ne publie rien)
"""
import datetime as dt, json, os, sys, time, urllib.request, urllib.error
from zoneinfo import ZoneInfo

REPO = os.environ.get('REPO', 'camgiguet-dotcom/astro-video-studio')
TOKEN = os.environ['GH_TOKEN']
WORKFLOWS = ['publish-instagram.yml', 'publish-youtube.yml']
PUBLISH_HOURS = {1, 12, 16, 21}  # Instagram : 4 vidéos par jour : 13h, 17h, 22h, 2h à Paris (heure d'hiver)
YT_SCHEDULE_HOURS = {12, 13, 14, 15}  # YouTube : 2 vidéos/jour envoyées après la fabrication, programmées vers 20h et 22h (Paris)
# fabrication : relancée plusieurs fois ; ne fait rien si tout est déjà fabriqué
RENDER_HOURS = {6, 7, 8, 9, 10, 11, 13, 15, 17, 20}


KARTO = 'camgiguet-dotcom/kartograph-studio'
# heure de Berlin du passage Railway -> créneau Instagram de Der Kartograf
KARTO_IG = {11: '12:00', 16: '17:00', 18: '19:30'}


def api(method, path, body=None, repo=REPO):
    req = urllib.request.Request(f'https://api.github.com/repos/{repo}{path}', method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={'Authorization': f'Bearer {TOKEN}', 'Accept': 'application/vnd.github+json',
                                          'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'reveil-publication'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.status


if '--check' in sys.argv:
    for wf in WORKFLOWS + ['render.yml']:
        print(wf, '→ accès OK' if api('GET', f'/actions/workflows/{wf}') == 200 else '→ ?')
    try:
        print('kartograph instagram.yml', '→ accès OK' if api('GET', '/actions/workflows/instagram.yml', repo=KARTO) == 200 else '→ ?')
    except Exception as e:
        print('kartograph instagram.yml → PAS D ACCÈS (ajouter le dépôt au jeton) :', e)
    sys.exit(0)

hour = dt.datetime.now(dt.timezone.utc).hour
kind = 'other'
jobs = []
if hour in RENDER_HOURS:
    jobs.append(('render.yml', {'ref': 'main'}))
if hour in PUBLISH_HOURS:
    jobs += [(wf, {'ref': 'main', 'inputs': {'kind': kind}}) for wf in WORKFLOWS if wf != 'publish-youtube.yml']
if hour in YT_SCHEDULE_HOURS:  # chaque passage programme la vidéo suivante (2 par jour), ne fait rien si c'est déjà fait
    jobs.append(('publish-youtube.yml', {'ref': 'main', 'inputs': {'kind': 'schedule'}}))
jobs = [(REPO, wf, body) for wf, body in jobs]
berlin_hour = dt.datetime.now(ZoneInfo('Europe/Berlin')).hour
if berlin_hour in KARTO_IG:
    jobs.append((KARTO, 'instagram.yml', {'ref': 'main', 'inputs': {'at': KARTO_IG[berlin_hour]}}))
errors = 0
for repo, wf, body in jobs:
    for attempt in range(4):  # GitHub indisponible : on insiste
        try:
            api('POST', f'/actions/workflows/{wf}/dispatches', body, repo=repo)
            print(f'{repo.split("/")[1]} {wf} déclenché ✓ ({hour}h UTC)')
            break
        except Exception as e:
            if repo == KARTO:  # Kartograf = simple secours (il publie tout seul) : un refus ne doit jamais faire planter l'astro
                print(f'kartograph-studio {wf} non lancé ({e}) : secours facultatif, ignoré')
                break
            print(f'{repo.split("/")[1]} {wf} essai {attempt + 1} raté : {e}')
            time.sleep(20 * (attempt + 1))
    else:
        errors += 1
        print(f'{repo.split("/")[1]} {wf} ÉCHEC')
sys.exit(1 if errors else 0)
