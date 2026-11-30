"""Autorise la chaîne YouTube une seule fois, puis range les clés dans les secrets GitHub (jamais affichées).

python3 scripts/youtube_auth.py
- lit le fichier client_secret_*.json téléchargé depuis Google Cloud (dossier Téléchargements) ;
- ouvre la page Google : choisir la chaîne « The Zodiac Report », puis Autoriser ;
- envoie YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN dans les secrets du dépôt GitHub.
"""
import glob, http.server, json, os, subprocess, sys, threading, urllib.parse, urllib.request, webbrowser

files = sorted(glob.glob(os.path.expanduser('~/Downloads/client_secret_*.json')), key=os.path.getmtime)
if not files:
    sys.exit('Fichier client_secret_*.json introuvable dans Téléchargements.')
cfg = json.load(open(files[-1]))
cfg = cfg.get('installed') or cfg.get('web')
CID, CSEC = cfg['client_id'], cfg['client_secret']
SCOPES = 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly'

got = {}


class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        got.update({k: v[0] for k, v in q.items()})
        self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.end_headers()
        self.wfile.write('<h2>C\'est bon ✅ Tu peux fermer cette page et revenir à Claude.</h2>'.encode())

    def log_message(self, *a):
        pass


srv = http.server.HTTPServer(('127.0.0.1', 0), H)
redirect = f'http://127.0.0.1:{srv.server_port}'
url = 'https://accounts.google.com/o/oauth2/v2/auth?' + urllib.parse.urlencode({
    'client_id': CID, 'redirect_uri': redirect, 'response_type': 'code', 'scope': SCOPES,
    'access_type': 'offline', 'prompt': 'consent select_account'})
threading.Thread(target=srv.handle_request, daemon=True).start()
print('Ouverture de la page Google… choisis la chaîne « The Zodiac Report » puis clique sur Autoriser.')
open('/tmp/yt_auth_url.txt', 'w').write(url)
print('Lien :', url)
webbrowser.open(url)
while 'code' not in got and 'error' not in got:
    threading.Event().wait(0.5)
if 'error' in got:
    sys.exit('Autorisation refusée : ' + got['error'])

data = urllib.parse.urlencode({'code': got['code'], 'client_id': CID, 'client_secret': CSEC,
                               'redirect_uri': redirect, 'grant_type': 'authorization_code'}).encode()
tok = json.loads(urllib.request.urlopen('https://oauth2.googleapis.com/token', data).read())
if 'refresh_token' not in tok:
    sys.exit('Pas de clé longue durée reçue, relance le script.')

# vérifie la chaîne autorisée (sans rien afficher de secret)
req = urllib.request.Request('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
                             headers={'Authorization': 'Bearer ' + tok['access_token']})
ch = json.loads(urllib.request.urlopen(req).read()).get('items', [{}])[0]
print('Chaîne autorisée :', ch.get('snippet', {}).get('title'), '| id', ch.get('id'))

gh = os.path.expanduser('~/.local/bin/gh')
for name, val in [('YT_CLIENT_ID', CID), ('YT_CLIENT_SECRET', CSEC), ('YT_REFRESH_TOKEN', tok['refresh_token'])]:
    subprocess.run([gh, 'secret', 'set', name, '--repo', 'camgiguet-dotcom/astro-video-studio'], input=val, text=True, check=True, capture_output=True)
print('✅ Clés YouTube rangées dans GitHub (YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN).')
