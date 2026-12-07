"""Fabrique toutes les histoires en attente : stories/queue/*.json -> out/videos/<nom>.mp4 (+ .txt légende).

TTS_ENGINE=chatterbox (défaut, voix la plus réelle) ou kokoro (léger, pour tester sur le Mac).
Une histoire faite est déplacée dans stories/done/.
"""
import json, os, re, shutil, subprocess, sys, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
ENGINE = os.environ.get('TTS_ENGINE', 'chatterbox')
PY = os.environ.get('TTS_PY') or ('.venv-cb/bin/python' if ENGINE == 'chatterbox' else '.venv-tts/bin/python')
SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']


FR_NAMES = {'aries': 'bélier', 'taurus': 'taureau', 'gemini': 'gémeaux', 'cancer': 'cancer', 'leo': 'lion', 'virgo': 'vierge',
            'libra': 'balance', 'scorpio': 'scorpion', 'sagittarius': 'sagittaire', 'capricorn': 'capricorne', 'aquarius': 'verseau', 'pisces': 'poissons'}


def said(story, key):
    """nom du signe tel qu'il doit être prononcé dans la langue de l'histoire"""
    return FR_NAMES[key] if story.get('lang') == 'fr' else key


COMPOSITION = {'portrait': 'Portrait', 'ranking': 'RankingCosmic', 'horoscope': 'HoroscopeCosmic', 'about': 'AboutCosmic', 'tarot': 'TarotCosmic'}


def check_other(story, name):
    fmt = story.get('format')
    ids = [s['id'] for s in story['scenes']]
    text = {s['id']: s['text'] for s in story['scenes']}
    errs = []
    def need(*xs):
        for x in xs:
            if x not in ids:
                errs.append(f'scène manquante: {x}')
    def sign_ok(k):
        if k not in SIGNS:
            errs.append(f'signe inconnu: {k}')
    if fmt == 'horoscope':
        need('intro', 'outro', *[f's{i}' for i in range(1, len(story['signs']) + 1)])
        for i, it in enumerate(story['signs'], 1):
            sign_ok(it['sign'])
            if said(story, it['sign']) not in text.get(f's{i}', '').lower():
                errs.append(f's{i}: doit prononcer « {said(story, it["sign"])} »')
    elif fmt == 'about':
        need('intro', 'id', 'b1', 'b2', 'b3', 'rank', 'match', 'outro')
        sign_ok(story['sign'])
        for k in story.get('match', {}).get('best', []) + [story.get('match', {}).get('worst')]:
            if k:
                sign_ok(k)
                if k.lower() not in text.get('match', '').lower():
                    errs.append(f'match: doit prononcer « {k} »')
    elif fmt == 'tarot':
        need('intro', 'p3', 'p2', 'p1', 'reveal', 'outro')
        for pk in story['picks']:
            for k in pk['signs']:
                sign_ok(k)
                sid = 'reveal' if pk['rank'] == 1 else f"p{pk['rank']}"
                if k.lower() not in text.get(sid, '').lower():
                    errs.append(f'{sid}: doit prononcer « {k} »')
                if pk['rank'] == 1 and k.lower() in text.get('p1', '').lower():
                    errs.append('p1: ne pas dire le signe avant la révélation')
    if errs:
        raise SystemExit(f'{name}: ' + ' ; '.join(errs))


PORTRAIT_SCENES = {'vignette', 'intro12', 'podium', 'pov', 'sky', 'slot', 'flags', 'month', 'scan', 'crowdscan', 'memory', 'labels', 'flash', 'loud', 'wheel', 'finale'}
PORTRAIT_PROPS = {'fire', 'mute', 'night', 'rain', 'fine', 'list', 'balance', 'eye', 'trip', 'work', 'block', 'playlist', 'phone', 'heart', 'door'}


def check_portrait(story, name):
    errs = []
    variant = story.get('variant', 'portrait')
    if variant not in ('portrait', 'each-sign', 'ranking', 'pov', 'horoscope', 'flags', 'month'):
        errs.append('variant inconnu')
    if variant == 'month' and story.get('month') not in ('january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'):
        errs.append('month manquant ou inconnu (en anglais, minuscules)')
    if story.get('sign') and story['sign'] not in SIGNS:
        errs.append(f"signe inconnu: {story['sign']}")
    for sc in story['scenes']:
        txt = re.sub(r"[^a-z0-9' ]", ' ', sc['text'].lower()).split()
        if sc.get('scene') not in PORTRAIT_SCENES:
            errs.append(f"{sc['id']}: scène inconnue {sc.get('scene')}")
        if sc.get('scene') == 'vignette':
            if sc.get('prop') not in PORTRAIT_PROPS:
                errs.append(f"{sc['id']}: prop inconnu {sc.get('prop')}")
            if variant != 'month' and (not (sc.get('sign') or story.get('sign')) or (sc.get('sign') or story.get('sign')) not in SIGNS):
                errs.append(f"{sc['id']}: signe manquant ou inconnu")
            if variant == 'flags' and sc.get('flag') not in ('red', 'green'):
                errs.append(f"{sc['id']}: flag doit être red ou green")
        if sc.get('scene') == 'slot':
            for k in ('sign', 'fake'):
                if sc.get(k) not in SIGNS:
                    errs.append(f"{sc['id']}: {k} manquant ou inconnu")
                elif sc[k] not in txt:
                    errs.append(f"{sc['id']}: le texte doit prononcer « {sc[k]} »")
            if 'change' not in txt:
                errs.append(f"{sc['id']}: le texte doit dire « change » (of mind)")
            if sc.get('sign') in txt and sc.get('fake') in txt and txt.index(sc['fake']) > txt.index(sc['sign']):
                errs.append(f"{sc['id']}: le faux signe doit être dit AVANT le vrai")
        for w in sc.get('beats', []) + sc.get('accent', []) + sc.get('labels', []):
            if re.sub(r"[^a-z0-9']", '', w.lower()) not in txt:
                errs.append(f"{sc['id']}: le mot « {w} » n'est pas dans le texte")
        if sc.get('scene') == 'wheel' and 'comment' not in txt:
            errs.append(f"{sc['id']}: la scène wheel doit dire « comment »")
        if sc.get('scene') == 'finale' and 'follow' not in txt:
            errs.append(f"{sc['id']}: la scène finale doit dire « follow »")
    # séries en 2 parties (objectif abonnés, 2026-12-07)
    part = story.get('part')
    if part is not None:
        if part not in (1, 2):
            errs.append('part doit valoir 1 ou 2')
        for k in ('series', 'date'):
            if not story.get(k):
                errs.append(f'{k} manquant (série en 2 parties)')
        vsigns = [sc.get('sign') for sc in story['scenes'] if sc.get('scene') == 'vignette']
        if variant == 'each-sign':
            want = SIGNS[:6] if part == 1 else SIGNS[6:]
            if vsigns != want:
                errs.append(f"each-sign partie {part} : vignettes attendues {', '.join(want)}")
        if variant == 'ranking':
            slots = [sc for sc in story['scenes'] if sc.get('scene') == 'slot']
            if part == 1:
                rv = story.get('reveal') or {}
                if slots:
                    errs.append('mystery partie 1 : pas de scène slot, le n°1 reste secret')
                if rv.get('sign') not in SIGNS or rv.get('fake') not in SIGNS:
                    errs.append('mystery partie 1 : "reveal": {"sign", "fake"} obligatoire (le n°1 de demain)')
                if story.get('rank3') not in SIGNS or story.get('rank2') not in SIGNS:
                    errs.append('mystery partie 1 : "rank3" et "rank2" obligatoires à la racine')
                if rv.get('sign') and any(rv['sign'] in re.sub(r"[^a-z ]", ' ', sc['text'].lower()).split() for sc in story['scenes']):
                    errs.append('mystery partie 1 : le n°1 ne doit PAS être prononcé')
            elif not slots:
                errs.append('mystery partie 2 : la scène slot (le n°1) est obligatoire')
        fin = ' '.join(sc['text'].lower() for sc in story['scenes'] if sc.get('scene') == 'finale')
        # Camille : on ne parle JAMAIS de partie avant la toute fin (ça fait fuir), ni dans le titre / la légende
        for sc in story['scenes']:
            if sc.get('scene') != 'finale' and re.search(r"\b(part|parts|yesterday|tomorrow|series|episode)\b", sc['text'].lower()):
                errs.append(f"{sc['id']}: ne jamais parler de partie / hier / demain avant la scène finale")
        for k in ('title', 'caption'):
            if re.search(r"\b(part|parts|series|episode)\b", str(story.get(k, '')).lower()):
                errs.append(f"{k} : ne jamais écrire « part » (ça fait fuir)")
        if True:  # toute vidéo d'une série annonce demain
            if not story.get('next') or len(story['next']) > 22:
                errs.append('"next" obligatoire en partie 1 (texte de la carte de fin, 22 caractères max, ex. « PART 2 TOMORROW »)')
            if 'tomorrow' not in fin:
                errs.append('la scène finale doit dire « tomorrow »')
    elif story.get('date'):  # nouvelles histoires (depuis 2026-12-07) : la fin annonce demain
        fin = ' '.join(sc['text'].lower() for sc in story['scenes'] if sc.get('scene') == 'finale')
        if not story.get('next') or len(story['next']) > 22:
            errs.append('"next" obligatoire (carte de fin, 22 caractères max)')
        if 'tomorrow' not in fin:
            errs.append('la scène finale doit dire « tomorrow » (raison de s\'abonner)')
    # durée visée 25-35 s : la voix finale dit ~3,1 mots/s
    nw = sum(len(re.findall(r"[A-Za-z0-9']+", sc['text'])) for sc in story['scenes'])
    if not name.startswith(('test-', 'stories/queue/test-')) and 'test-' not in name and not story.get('allow_short') and not 80 <= nw <= 115:
        errs.append(f'{nw} mots au total : il en faut 80 à 115 (vidéo de 25 à 35 s)')
    if errs:
        raise SystemExit(f'{name}: ' + ' ; '.join(errs))


def check(story, name):
    if story.get('format') == 'portrait':
        return check_portrait(story, name)
    if story.get('format', 'ranking') != 'ranking':
        return check_other(story, name)
    errs = []
    ids = [s['id'] for s in story['scenes']]
    need_ids = ['intro', 'r3', 'r3story', 'r2', 'r2story', 'r1', 'r1story', 'outro']
    if story.get('mystery'):
        need_ids += ['r1clues', 'reveal']
    for need in need_ids:
        if need not in ids:
            errs.append(f'scène manquante: {need}')
    for r in story.get('ranks', []):
        for k in ('sign', 'fake'):
            if r.get(k) and r[k] not in SIGNS:
                errs.append(f'signe inconnu: {r[k]}')
        def txt_of(sid):
            return next((s['text'] for s in story['scenes'] if s['id'] == sid), '')
        real_sid = 'reveal' if (story.get('mystery') and r['rank'] == 1) else f"r{r['rank']}"
        if said(story, r['sign']) not in txt_of(real_sid).lower():
            errs.append(f"{real_sid}: le texte doit prononcer « {said(story, r['sign'])} »")
        if r.get('fake') and said(story, r['fake']) not in txt_of(f"r{r['rank']}").lower():
            errs.append(f"r{r['rank']}: le texte doit prononcer « {said(story, r['fake'])} »")
        if story.get('mystery') and r['rank'] == 1 and said(story, r['sign']) in (txt_of('r1') + txt_of('r1clues') + txt_of('r1story')).lower():
            errs.append('mystère : le signe n°1 ne doit pas être prononcé avant la révélation')
    if len(story.get('title', [])) != 3:
        errs.append('title doit avoir 3 lignes')
    if errs:
        raise SystemExit(f'{name}: ' + ' ; '.join(errs))


def run(cmd):
    print('$', ' '.join(cmd), flush=True)
    subprocess.run(cmd, check=True)


os.makedirs('out/videos', exist_ok=True); os.makedirs('out/props', exist_ok=True); os.makedirs('stories/done', exist_ok=True)
files = sorted(glob.glob('stories/queue/*.json'))
if not files:
    print('Aucune histoire en attente.'); sys.exit(0)
def make(f):
    """Fabrique une vidéo de A à Z."""
    name = re.sub(r'[^a-z0-9-]', '-', os.path.splitext(os.path.basename(f))[0].lower())
    story = json.load(open(f))
    check(story, name)
    if ENGINE == 'chatterbox':
        run([PY, 'scripts/tts_chatterbox.py', f, name, story.get('voice_ref', 'voices/af_heart.wav')])
    else:
        run([PY, 'scripts/tts_kokoro.py', f, name])
    # accélération de la voix sans changer sa hauteur (rythme TikTok)
    tempo = float(story.get('tempo', os.environ.get('TEMPO', 1.12)))
    if abs(tempo - 1) > 0.01:
        run(['npx', 'remotion', 'ffmpeg', '-loglevel', 'error', '-y', '-i', f'public/{name}.wav', '-filter:a', f'atempo={tempo}', f'public/{name}.fast.wav'])
        os.replace(f'public/{name}.fast.wav', f'public/{name}.wav')
        vj = json.load(open(f'public/{name}.json'))
        for w in vj['words']:
            w['start'] = round(w['start'] / tempo, 3); w['end'] = round(w['end'] / tempo, 3)
        for sc in vj['scenes']:
            sc['start'] = round(sc['start'] / tempo, 3); sc['end'] = round(sc['end'] / tempo, 3)
        vj['duration'] = round((vj['duration'] - 0.8) / tempo + 0.6, 3)
        json.dump(vj, open(f'public/{name}.json', 'w'), indent=1)
    # volume de voix identique sur toutes les vidéos (norme réseaux sociaux : -14 LUFS)
    run(['npx', 'remotion', 'ffmpeg', '-loglevel', 'error', '-y', '-i', f'public/{name}.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '44100', f'public/{name}.norm.wav'])
    os.replace(f'public/{name}.norm.wav', f'public/{name}.wav')
    subprocess.run(['python3', 'scripts/check_timing.py', f'public/{name}.json', f])
    v = json.load(open(f'public/{name}.json'))
    json.dump({'v': v, 'story': story, 'voice': f'{name}.wav'}, open(f'out/props/{name}.json', 'w'))
    run(['npx', 'remotion', 'render', 'src/index.jsx', COMPOSITION.get(story.get('format', 'ranking'), 'Ranking'), f'out/videos/{name}.mp4', f'--props=out/props/{name}.json', '--concurrency=' + os.environ.get('CONCURRENCY', str(os.cpu_count() or 2))])
    if story.get('format') == 'portrait':  # couverture (miniature Instagram / TikTok)
        run(['npx', 'remotion', 'still', 'src/index.jsx', 'PortraitCover', f'out/videos/{name}.jpg', f'--props=out/props/{name}.json', '--image-format=jpeg', '--jpeg-quality=90'])
    with open(f'out/videos/{name}.txt', 'w') as o:
        o.write(story.get('caption', ' '.join(story.get('title', ['The Zodiac Report'])).title()) + '\n\n' + ' '.join(story.get('hashtags', ['#astrology', '#zodiac', '#zodiacsigns', '#horoscope'])) + '\n')
    shutil.move(f, f'stories/done/{os.path.basename(f)}')
    return name


# une vidéo ratée ne doit JAMAIS empêcher les autres : 2 essais chacune, puis on passe à la suivante
made, failed = [], []
for f in files:
    base = re.sub(r'[^a-z0-9-]', '-', os.path.splitext(os.path.basename(f))[0].lower())
    for attempt in (1, 2):
        try:
            made.append(make(f))
            break
        except (Exception, SystemExit) as e:
            print(f'ÉCHEC {base} (essai {attempt}/2) : {e}', flush=True)
            for ext in ('mp4', 'jpg', 'txt'):  # pas de vidéo à moitié faite dans la Release
                if os.path.exists(f'out/videos/{base}.{ext}'):
                    os.remove(f'out/videos/{base}.{ext}')
    else:
        failed.append(base)  # reste dans la file : la relance de secours réessaiera
print('FAIT:', ', '.join(made))
if failed:
    print('RATÉ:', ', '.join(failed))
    open('out/failed.txt', 'w').write('\n'.join(failed) + '\n')
