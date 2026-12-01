"""Voix off anglaise gratuite et naturelle (Kokoro, open source, tourne en local / CPU).

Usage: .venv-tts/bin/python scripts/tts_kokoro.py stories/x.json <nom_sortie> [voix]
-> public/<nom>.wav + public/<nom>.json (mots horodatés + début/fin de chaque scène)
Chaque scène est synthétisée à part puis concaténée : les timings de scène sont exacts.
"""
import json, sys
import numpy as np
import soundfile as sf
from kokoro import KPipeline

SR = 24000
GAP = 0.12  # silence entre deux scènes (s)

story = json.load(open(sys.argv[1]))
out = sys.argv[2]
voice = sys.argv[3] if len(sys.argv) > 3 else story.get('voice', 'af_heart')
pipe = KPipeline(lang_code='a' if voice[0] == 'a' else 'b')

tight = story.get('tight', False)   # format Portrait : on coupe les silences de début/fin de phrase
gap = story.get('gap', GAP)
chunks, words, scenes = [], [], []
t = 0.0
for sc in story['scenes']:
    start = t
    sc_audio, sc_words, local = [], [], 0.0
    for res in pipe(sc['text'], voice=voice, speed=story.get('speed', 1.0)):
        audio = res.audio.numpy() if hasattr(res.audio, 'numpy') else np.asarray(res.audio)
        for tok in (res.tokens or []):
            if not any(c.isalnum() for c in tok.text):
                if sc_words and any(c in tok.text for c in '.!?…,'):
                    sc_words[-1]['p'] = True
                continue
            if tok.start_ts is None:
                continue
            sc_words.append({'w': tok.text, 'start': local + tok.start_ts,
                             'end': local + (tok.end_ts or tok.start_ts + 0.2), 'scene': sc['id']})
        sc_audio.append(audio)
        local += len(audio) / SR
    a = np.concatenate(sc_audio)
    lead = 0.0
    if tight:
        loud = np.where(np.abs(a) > 0.02)[0]
        if len(loud):
            i0 = max(0, loud[0] - int(0.03 * SR)); i1 = min(len(a), loud[-1] + int(0.06 * SR))
            a = a[i0:i1]; lead = i0 / SR
    for w in sc_words:
        w['start'] = round(t + max(0.0, w['start'] - lead), 3); w['end'] = round(t + max(0.0, w['end'] - lead), 3)
        words.append(w)
    chunks.append(a)
    t += len(a) / SR
    chunks.append(np.zeros(int(gap * SR), dtype=np.float32))
    t += gap
    scenes.append({'id': sc['id'], 'start': round(start, 3), 'end': round(t, 3)})

sf.write(f'public/{out}.wav', np.concatenate(chunks), SR)
json.dump({'words': words, 'scenes': scenes, 'duration': round(t + 0.8, 3)},
          open(f'public/{out}.json', 'w'), indent=1)
print(f'{len(words)} mots, {t:.1f} s, voix {voice}')
