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
GAP = 0.18  # silence entre deux scènes (s)

story = json.load(open(sys.argv[1]))
out = sys.argv[2]
voice = sys.argv[3] if len(sys.argv) > 3 else story.get('voice', 'af_heart')
pipe = KPipeline(lang_code='a' if voice[0] == 'a' else 'b')

chunks, words, scenes = [], [], []
t = 0.0
for sc in story['scenes']:
    start = t
    for res in pipe(sc['text'], voice=voice, speed=story.get('speed', 1.0)):
        audio = res.audio.numpy() if hasattr(res.audio, 'numpy') else np.asarray(res.audio)
        for tok in (res.tokens or []):
            if not any(c.isalnum() for c in tok.text):
                if words and words[-1]['scene'] == sc['id'] and any(c in tok.text for c in '.!?…,'):
                    words[-1]['p'] = True
                continue
            if tok.start_ts is None:
                continue
            words.append({'w': tok.text, 'start': round(t + tok.start_ts, 3),
                          'end': round(t + (tok.end_ts or tok.start_ts + 0.2), 3), 'scene': sc['id']})
        chunks.append(audio)
        t += len(audio) / SR
    chunks.append(np.zeros(int(GAP * SR), dtype=np.float32))
    t += GAP
    scenes.append({'id': sc['id'], 'start': round(start, 3), 'end': round(t, 3)})

sf.write(f'public/{out}.wav', np.concatenate(chunks), SR)
json.dump({'words': words, 'scenes': scenes, 'duration': round(t + 0.8, 3)},
          open(f'public/{out}.json', 'w'), indent=1)
print(f'{len(words)} mots, {t:.1f} s, voix {voice}')
