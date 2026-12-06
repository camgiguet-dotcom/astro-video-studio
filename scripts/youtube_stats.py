"""Diagnostic YouTube (lecture seule) : vues, statut et restrictions des dernières vidéos de la chaîne.
python3 scripts/youtube_stats.py   (secrets YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN)"""
import json, os, urllib.parse, urllib.request
def get(url, data=None, h=None):
    with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=h or {}), timeout=60) as r:
        return json.loads(r.read())
tok = get('https://oauth2.googleapis.com/token', urllib.parse.urlencode({
    'client_id': os.environ['YT_CLIENT_ID'], 'client_secret': os.environ['YT_CLIENT_SECRET'],
    'refresh_token': os.environ['YT_REFRESH_TOKEN'], 'grant_type': 'refresh_token'}).encode())['access_token']
H = {'Authorization': 'Bearer ' + tok}
API = 'https://www.googleapis.com/youtube/v3/'
ch = get(API + 'channels?part=snippet,statistics,status,contentDetails,brandingSettings&mine=true', h=H)['items'][0]
print('CHAÎNE', ch['snippet']['title'], json.dumps(ch['statistics']), json.dumps(ch['status']))
up = ch['contentDetails']['relatedPlaylists']['uploads']
ids = [i['contentDetails']['videoId'] for i in get(API + f'playlistItems?part=contentDetails&maxResults=40&playlistId={up}', h=H)['items']]
vs = get(API + 'videos?part=snippet,statistics,status,contentDetails&id=' + ','.join(ids), h=H)['items']
vs.sort(key=lambda v: v['snippet']['publishedAt'])
for v in vs:
    s, st, cd = v['statistics'], v['status'], v['contentDetails']
    print(f"{v['snippet']['publishedAt'][:16]} | vues {s.get('viewCount','?'):>6} | likes {s.get('likeCount','?'):>4} | "
          f"{st.get('privacyStatus')}/{st.get('uploadStatus')} kids={st.get('madeForKids')} synth={st.get('containsSyntheticMedia')} "
          f"rejet={st.get('rejectionReason','-')} restr={json.dumps(cd.get('regionRestriction',{}))} age={cd.get('contentRating',{}).get('ytRating','-')} "
          f"dur={cd.get('duration')} | {v['snippet']['title'][:60]}")
