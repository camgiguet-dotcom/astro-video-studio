"""Programme les vidéos du jour sur TikTok via l'API de Buffer (plan gratuit : 10 posts en attente max par chaîne).

Secret : BUFFER_API_KEY. GH_TOKEN pour lire les Releases (dépôt public : les vidéos ont une URL publique).
  python3 scripts/publish_tiktok_buffer.py            -> programme toutes les vidéos pas encore envoyées à Buffer
  python3 scripts/publish_tiktok_buffer.py --check    -> vérifie la clé et trouve la chaîne TikTok
  python3 scripts/publish_tiktok_buffer.py --test     -> programme 1 seule vidéo dans 3 minutes
Horaires (UTC) : horoscope 12h (7h New York) ; les autres 17h, 21h, 1h. Suivi : posted/tiktok.txt.
"""
import datetime as dt, json, os, subprocess, sys, urllib.request

KEY = os.environ['BUFFER_API_KEY']
REPO = os.environ.get('GITHUB_REPOSITORY', 'camgiguet-dotcom/astro-video-studio')
START = os.environ.get('START_TAG', 'videos-20261130')
POSTED = 'posted/tiktok.txt'
ORDER = ['horoscope', 'portrait', 'each-sign', 'mystery', 'top3', 'pov', 'flags', 'month', 'ranking', 'about', 'tarot']
SLOTS = {'horoscope': [12], 'other': [14, 16, 18, 21, 25]}  # 25 = 1h le lendemain (6 vidéos/jour)


def gql(query, variables=None):
    req = urllib.request.Request('https://api.buffer.com', data=json.dumps({'query': query, 'variables': variables or {}}).encode(),
                                 headers={'Authorization': f'Bearer {KEY}', 'Content-Type': 'application/json'})
    try:
        out = json.loads(urllib.request.urlopen(req, timeout=60).read())
    except urllib.error.HTTPError as e:
        raise SystemExit(f'Erreur Buffer {e.code} : {e.read().decode()[:500]}')
    if out.get('errors'):
        raise SystemExit(f'Erreur Buffer : {out["errors"]}')
    return out['data']


def gh(*args):
    return subprocess.run(['gh', *args, '--repo', REPO], check=True, capture_output=True, text=True).stdout


orgs = gql('query { account { organizations { id name } } }')['account']['organizations']
channel = None
for o in orgs:
    chans = gql('query($id: OrganizationId!) { channels(input: { organizationId: $id }) { id name service isDisconnected } }', {'id': o['id']})['channels']
    for c in chans:
        if 'tiktok' in str(c.get('service', '')).lower() and not c.get('isDisconnected'):
            channel = c
if not channel:
    raise SystemExit('Aucune chaîne TikTok connectée dans Buffer.')
print('Chaîne TikTok Buffer :', channel['name'])
if '--check' in sys.argv:
    sys.exit(0)
if '--status' in sys.argv:  # état réel des derniers posts TikTok (envoyé, erreur, lien)
    org = next(o['id'] for o in orgs)
    q = '''query($org: OrganizationId!, $ch: ChannelId!) { posts(input: { organizationId: $org, filter: { channelIds: [$ch] } }, first: 20) {
        edges { node { id status dueAt sentAt externalLink error { message } } } } }'''
    try:
        for e in gql(q, {'org': org, 'ch': channel['id']})['posts']['edges']:
            print(json.dumps(e['node'], ensure_ascii=False))
    except SystemExit as err:
        print('Requête posts refusée :', err)
    sys.exit(0)

os.makedirs('posted', exist_ok=True)
done = set(open(POSTED).read().split()) if os.path.exists(POSTED) else set()
releases = sorted([r for r in json.loads(gh('release', 'list', '--limit', '30', '--json', 'tagName,createdAt')) if r['tagName'] >= START],
                  key=lambda r: r['createdAt'])
now = dt.datetime.now(dt.timezone.utc)
today = now.strftime('%Y-%m-%d')
todo = []
for r in releases:
    assets = json.loads(gh('release', 'view', r['tagName'], '--json', 'assets'))['assets']
    names = sorted([a['name'][:-4] for a in assets if a['name'].endswith('.mp4')],
                   key=lambda n: next((i for i, k in enumerate(ORDER) if n.startswith(k)), 9))
    for n in names:
        if n.startswith(('fr-', 'test-')) or n in done:
            continue
        if n.startswith('horoscope') and today not in n:  # un horoscope n'est valable que le jour même
            continue
        todo.append((r['tagName'], n))
if '--test' in sys.argv:
    todo = [t for t in todo if not t[1].startswith('horoscope')][:1]

base = now.replace(hour=0, minute=0, second=0, microsecond=0)
other_h = [float(x) for x in os.environ['OTHER_SLOTS'].split(',')] if os.environ.get('OTHER_SLOTS') else \
    (SLOTS['other'] if any(n.startswith('horoscope') for _, n in todo) else [12] + SLOTS['other'])
free_other = [base + dt.timedelta(hours=h) for h in other_h if base + dt.timedelta(hours=h) > now + dt.timedelta(minutes=10)]
for tag, name in todo:
    if '--test' in sys.argv:
        due = now + dt.timedelta(minutes=3)
    elif name.startswith('horoscope'):
        due = base + dt.timedelta(hours=12)
        if due < now + dt.timedelta(minutes=10):
            due = now + dt.timedelta(minutes=10)  # en retard : on le publie tout de suite
    else:
        if not free_other:
            print('Plus de créneau aujourd\'hui pour', name, '→ demain'); continue
        due = free_other.pop(0)
    txt = gh('release', 'download', tag, '--pattern', f'{name}.txt', '--output', '-')
    url = f'https://github.com/{REPO}/releases/download/{tag}/{name}.mp4'
    res = gql('''mutation($input: CreatePostInput!) { createPost(input: $input) {
        ... on PostActionSuccess { post { id dueAt } } ... on MutationError { message } } }''',
              {'input': {'channelId': channel['id'], 'text': txt.strip()[:2100], 'schedulingType': 'automatic', 'mode': 'customScheduled',
                         'dueAt': due.strftime('%Y-%m-%dT%H:%M:%S.000Z'),
                         'assets': [{'video': {'url': url, 'metadata': {'thumbnailOffset': 1500}}}],
                         'metadata': {'tiktok': {'isAiGenerated': False}}}})['createPost']
    if res.get('message'):
        raise SystemExit(f'Buffer a refusé {name} : {res["message"]}')
    print(f'Programmé sur TikTok ✓ {name} pour {due:%Y-%m-%d %H:%M} UTC')
    with open(POSTED, 'a') as f:
        f.write(name + '\n')
