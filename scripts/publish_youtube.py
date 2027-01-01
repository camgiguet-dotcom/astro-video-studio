"""Publie la prochaine vidéo pas encore postée sur YouTube (Short), via l'API officielle (gratuite).

Secrets : YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN ; GH_TOKEN pour lire les Releases.
  python3 scripts/publish_youtube.py --kind horoscope|other     -> publie 1 vidéo
  python3 scripts/publish_youtube.py --kind schedule            -> envoie LA vidéo du jour, PROGRAMMÉE vers 20:00
                                                                   (heure de Paris), comme les chaînes horreur et géo
  python3 scripts/publish_youtube.py --check                    -> vérifie juste l'accès
Liste des vidéos déjà publiées : posted/youtube.txt.
Tant que Google n'a pas audité le projet, YouTube force les vidéos en « privé » (à passer en public à la main).
"""
import datetime as dt, json, os, subprocess, sys, time, urllib.parse, urllib.request
from zoneinfo import ZoneInfo

REPO = os.environ.get('GITHUB_REPOSITORY', 'camgiguet-dotcom/astro-video-studio')
START = os.environ.get('START_TAG', 'videos-20261130')
POSTED = 'posted/youtube.txt'
SCHEDULED = 'posted/youtube-programmees.txt'  # « AAAA-MM-JJ nom » : vidéos programmées ce jour-là
SLOTS = [(20, 0)]  # 1 SEULE vidéo par jour (Camille, 2027-01-01 : chaîne coupée du flux Shorts depuis le 21/12). Vues normales revenues -> remettre [(20, 0), (22, 0)]
ORDER = ['pov', 'portrait', 'each-sign', 'mystery', 'horoscope', 'month', 'top3', 'flags', 'ranking', 'about', 'tarot']  # 1 par jour = le meilleur format (pov : 1 413 vues médianes) ; jamais les 2 moitiés d'each-sign au même titre
KIND = sys.argv[sys.argv.index('--kind') + 1] if '--kind' in sys.argv else 'other'
TODAY = time.strftime('%Y-%m-%d', time.gmtime())


def http(method, url, data=None, headers=None):
    req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        raise SystemExit(f'Erreur YouTube {e.code} : {e.read().decode()[:600]}')


def gh(*args):
    return subprocess.run(['gh', *args, '--repo', REPO], check=True, capture_output=True, text=True).stdout


# jeton d'accès à partir de la clé longue durée
_, _, body = http('POST', 'https://oauth2.googleapis.com/token', urllib.parse.urlencode({
    'client_id': os.environ['YT_CLIENT_ID'], 'client_secret': os.environ['YT_CLIENT_SECRET'],
    'refresh_token': os.environ['YT_REFRESH_TOKEN'], 'grant_type': 'refresh_token'}).encode())
AUTH = {'Authorization': 'Bearer ' + json.loads(body)['access_token']}

if '--check' in sys.argv:
    _, _, b = http('GET', 'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true', headers=AUTH)
    it = json.loads(b)['items'][0]
    print('Accès OK →', it['snippet']['title'], it['statistics'])
    sys.exit(0)

os.makedirs('posted', exist_ok=True)
done = set(open(POSTED).read().split()) if os.path.exists(POSTED) else set()
releases = json.loads(gh('release', 'list', '--limit', '60', '--json', 'tagName,createdAt'))
# 2 vidéos/jour seulement sur YouTube : on prend dans la fabrication la plus récente (les restes ne s'accumulent pas)
releases = sorted([r for r in releases if r['tagName'] >= START], key=lambda r: r['createdAt'], reverse=True)
def pick(kind):
    for r in releases:
        assets = json.loads(gh('release', 'view', r['tagName'], '--json', 'assets'))['assets']
        vids = sorted([a['name'][:-4] for a in assets if a['name'].endswith('.mp4')],
                      key=lambda n: next((i for i, k in enumerate(ORDER) if n.startswith(k)), 9))
        for n in vids:
            if n.startswith(('fr-', 'test-')):
                continue
            is_h = n.startswith('horoscope')
            if (kind == 'horoscope') != is_h or (is_h and TODAY not in n):
                continue
            if n not in done:
                return (r['tagName'], n)
    return None


PARIS = ZoneInfo('Europe/Paris')
publish_at = None
if KIND == 'schedule':
    # 1 passage par jour (Railway, après la fabrication) : programme la prochaine vidéo du jour au prochain créneau
    today = dt.datetime.now(PARIS).date()
    sched = [l.split() for l in open(SCHEDULED).read().splitlines() if l.strip()] if os.path.exists(SCHEDULED) else []
    n_today = sum(1 for d, _ in sched if d == today.isoformat())
    if n_today >= len(SLOTS):
        print(f'Les {len(SLOTS)} vidéos YouTube du jour sont déjà programmées.')
        sys.exit(0)
    if not releases or not releases[0]['createdAt'].startswith(time.strftime('%Y-%m-%d', time.gmtime())):
        print("Vidéos du jour pas encore fabriquées : on réessaiera au prochain passage.")
        sys.exit(0)
    releases = releases[:1]
    h, m = SLOTS[n_today]
    when = dt.datetime.combine(today + dt.timedelta(days=1 if h < 12 else 0), dt.time(h, m), PARIS)
    # heure qui varie chaque jour (jamais pile 22:00 / 02:00) : plus naturel pour YouTube
    import random
    when += dt.timedelta(minutes=random.Random(f'{today.isoformat()}-{n_today}').randint(-25, 25))
    if when < dt.datetime.now(PARIS) + dt.timedelta(minutes=20):
        print('Créneau déjà passé, rien à programmer.')
        sys.exit(0)
    publish_at = when.astimezone(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    todo = pick('other')
else:
    todo = pick(KIND) or (pick('other') if KIND == 'horoscope' else None)  # pas d'horoscope du jour : une autre vidéo
if not todo:
    print('Rien à publier sur YouTube pour ce créneau.')
    sys.exit(0)

tag, name = todo
os.makedirs('dl', exist_ok=True)
gh('release', 'download', tag, '--pattern', f'{name}.*', '--dir', 'dl', '--clobber')
caption = open(f'dl/{name}.txt').read().strip() if os.path.exists(f'dl/{name}.txt') else ''

# titre lisible à partir de l'histoire
story = {}
for p in (f'stories/done/{name}.json', f'stories/queue/{name}.json'):
    if os.path.exists(p):
        story = json.load(open(p)); break
fmt = story.get('format', name.split('-')[0])
if fmt == 'horoscope':
    title = f"Your horoscope for {story.get('date', TODAY).title().replace(' · ', ', ')} 🔮"
elif fmt == 'about':
    title = f"Everything about {story.get('sign', '').title()} ♈♉♊"[:60]
else:
    tt = story.get('title', [])
    title = (tt if isinstance(tt, str) else ' '.join(tt).capitalize()) or caption.split('\n')[0]
title = (title[:90] + ' #shorts').strip()
desc = caption + '\n\nNew zodiac Shorts every day. Comment your sign! ✨'
tags = [t.lstrip('#') for t in caption.split() if t.startswith('#')][:15] + ['astrology', 'zodiac', 'horoscope', 'shorts']

meta = json.dumps({'snippet': {'title': title, 'description': desc, 'tags': tags, 'categoryId': '24'},
                   'status': ({'privacyStatus': 'private', 'publishAt': publish_at} if publish_at else {'privacyStatus': 'public'})
                             | {'selfDeclaredMadeForKids': False}}).encode()
size = os.path.getsize(f'dl/{name}.mp4')
status, headers, _ = http('POST', 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
                          data=meta, headers={**AUTH, 'Content-Type': 'application/json; charset=UTF-8',
                                              'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': str(size)})
loc = headers.get('Location') or headers.get('location')
with open(f'dl/{name}.mp4', 'rb') as f:
    _, _, b = http('PUT', loc, data=f.read(), headers={**AUTH, 'Content-Type': 'video/mp4'})
vid = json.loads(b)
print(f"Publié sur YouTube ✓ « {title} » → https://youtube.com/shorts/{vid.get('id')} (statut : {vid.get('status', {}).get('privacyStatus')})")
with open(POSTED, 'a') as f:
    f.write(name + '\n')
if publish_at:
    print(f'  programmée : en ligne à {when:%d/%m %H:%M} (Paris)')
    with open(SCHEDULED, 'a') as f:
        f.write(f'{today.isoformat()} {name}\n')
