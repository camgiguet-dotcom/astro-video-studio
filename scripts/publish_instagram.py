"""Publie la prochaine vidéo pas encore postée sur Instagram (Reel), via l'API officielle de Meta.

Variables : IG_TOKEN (secret GitHub), IG_USER_ID, GH_TOKEN (pour lire les Releases).
  python3 scripts/publish_instagram.py            -> publie 1 vidéo
  python3 scripts/publish_instagram.py --check    -> vérifie juste la clé (ne publie rien)
La liste des vidéos déjà publiées est tenue dans posted/instagram.txt.
Envoi direct du fichier (« resumable upload ») : pas besoin de lien public.
"""
import json, os, subprocess, sys, time, urllib.parse, urllib.request

API = 'https://graph.facebook.com/' + os.environ.get('GRAPH_VERSION', 'v24.0')
TOKEN = os.environ['IG_TOKEN']
IG = os.environ.get('IG_USER_ID', '17841461971774064')
REPO = os.environ.get('GITHUB_REPOSITORY', 'camgiguet-dotcom/astro-video-studio')
START = os.environ.get('START_TAG', 'videos-20261130')  # rien d'antérieur n'est publié
POSTED = 'posted/instagram.txt'
ORDER = ['horoscope', 'portrait', 'mystery', 'top3', 'pov', 'flags', 'month', 'each-sign', 'ranking', 'about', 'tarot']
# --kind horoscope : seulement l'horoscope DU JOUR (jamais un ancien) ; --kind other : tout sauf les horoscopes
KIND = sys.argv[sys.argv.index('--kind') + 1] if '--kind' in sys.argv else 'other'
TODAY = time.strftime('%Y-%m-%d', time.gmtime())


def call(method, url, params=None, data=None, headers=None):
    if params:
        url += ('&' if '?' in url else '?') + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        raise SystemExit(f'Erreur API {e.code} : {e.read().decode()[:600]}')


def gh(*args):
    return subprocess.run(['gh', *args, '--repo', REPO], check=True, capture_output=True, text=True).stdout


if '--check' in sys.argv:
    me = call('GET', f'{API}/{IG}', {'fields': 'username,followers_count,media_count', 'access_token': TOKEN})
    print('Clé OK →', me)
    sys.exit(0)

os.makedirs('posted', exist_ok=True)
done = set(open(POSTED).read().split()) if os.path.exists(POSTED) else set()

# vidéos disponibles : Releases, de la plus ancienne à la plus récente, dans l'ordre horoscope > classement > about > tarot
releases = json.loads(gh('release', 'list', '--limit', '60', '--json', 'tagName,createdAt'))
releases = sorted([r for r in releases if r['tagName'] >= START], key=lambda r: r['createdAt'])
def pick(kind):
    for r in releases:
        assets = json.loads(gh('release', 'view', r['tagName'], '--json', 'assets'))['assets']
        vids = [a['name'][:-4] for a in assets if a['name'].endswith('.mp4')]
        vids.sort(key=lambda n: next((i for i, k in enumerate(ORDER) if n.startswith(k)), 9))
        for n in vids:
            if n.startswith(('fr-', 'test-')):  # Instagram = anglais uniquement, jamais les tests
                continue
            is_h = n.startswith('horoscope')
            if kind == 'horoscope' and not (is_h and TODAY in n):
                continue
            if kind != 'horoscope' and is_h:
                continue
            if n not in done:
                return (r['tagName'], n)
    return None


todo = pick(KIND) or (pick('other') if KIND == 'horoscope' else None)  # pas d'horoscope du jour : une autre vidéo
if not todo:
    print('Rien à publier : toutes les vidéos sont déjà en ligne.')
    sys.exit(0)

tag, name = todo
os.makedirs('dl', exist_ok=True)
gh('release', 'download', tag, '--pattern', f'{name}.*', '--dir', 'dl', '--clobber')
video = f'dl/{name}.mp4'
caption = open(f'dl/{name}.txt').read().strip() if os.path.exists(f'dl/{name}.txt') else ''
size = os.path.getsize(video)
print(f'Publication de {name} ({size / 1e6:.1f} Mo) depuis {tag}')

def try_call(*a, **k):
    try:
        return call(*a, **k)
    except SystemExit as e:
        print('  échec :', e)
        return None


# 1) + 2) conteneur Reel en envoi direct (3 essais), sinon Instagram va chercher la vidéo sur l'URL publique de la Release
cid = None
# miniature : la couverture fabriquée avec la vidéo si elle existe, sinon l'image à 1,5 s (pas l'écran noir du début)
cover = {'cover_url': f'https://github.com/{REPO}/releases/download/{tag}/{name}.jpg'} if os.path.exists(f'dl/{name}.jpg') else {'thumb_offset': '1500'}
print('Miniature :', cover)
with open(video, 'rb') as f:
    data = f.read()
for attempt in range(3):
    c = call('POST', f'{API}/{IG}/media', {'media_type': 'REELS', 'upload_type': 'resumable', 'caption': caption,
                                            'share_to_feed': 'true', 'access_token': TOKEN, **cover})
    upload_uri = c.get('uri') or f'https://rupload.facebook.com/ig-api-upload/{API.rsplit("/", 1)[1]}/{c["id"]}'
    up = try_call('POST', upload_uri, data=data, headers={'Authorization': f'OAuth {TOKEN}', 'offset': '0', 'file_size': str(size)})
    if up is not None:
        cid = c['id']
        print('Envoi :', up)
        break
    time.sleep(20)
if not cid:
    url = f'https://github.com/{REPO}/releases/download/{tag}/{name}.mp4'
    print('Envoi direct refusé 3 fois → Instagram récupère la vidéo depuis', url)
    cid = call('POST', f'{API}/{IG}/media', {'media_type': 'REELS', 'video_url': url, 'caption': caption,
                                              'share_to_feed': 'true', 'access_token': TOKEN, **cover})['id']
# 3) attente du traitement par Instagram
for _ in range(60):
    st = call('GET', f'{API}/{cid}', {'fields': 'status_code,status', 'access_token': TOKEN})
    if st.get('status_code') == 'FINISHED':
        break
    if st.get('status_code') in ('ERROR', 'EXPIRED'):
        raise SystemExit(f'Traitement refusé : {st}')
    time.sleep(10)
else:
    raise SystemExit('Traitement trop long, on réessaiera au prochain créneau.')
# 4) publication
pub = call('POST', f'{API}/{IG}/media_publish', {'creation_id': cid, 'access_token': TOKEN})
print('Publié ✓ id', pub.get('id'))
with open(POSTED, 'a') as f:
    f.write(name + '\n')
