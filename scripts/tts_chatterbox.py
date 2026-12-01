"""Voix off très naturelle : anglais (Chatterbox Turbo) ou français (Chatterbox multilingue) + mots horodatés (faster-whisper).

Usage: .venv-cb/bin/python scripts/tts_chatterbox.py stories/x.json <nom_sortie> [voices/ref.wav | default]
-> public/<nom>.wav + public/<nom>.json (même format que tts_kokoro.py : words / scenes / duration)
"""
import json, sys
import numpy as np, torch, soundfile as sf
from faster_whisper import WhisperModel

GAP = 0.12
story = json.load(open(sys.argv[1]))
out = sys.argv[2]
ref = sys.argv[3] if len(sys.argv) > 3 else story.get('voice_ref', 'default')
ref = None if ref == 'default' else ref
LANG = story.get('lang', 'en')
GAP = story.get('gap', GAP)

dev = 'mps' if torch.backends.mps.is_available() else 'cpu'
if LANG == 'en':
    from chatterbox.tts_turbo import ChatterboxTurboTTS
    tts = ChatterboxTurboTTS.from_pretrained(device=dev)
    say = lambda text, first: tts.generate(text, **({'audio_prompt_path': ref} if (ref and first) else {}))
    asr = WhisperModel('base.en', device='cpu', compute_type='int8')
else:
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    tts = ChatterboxMultilingualTTS.from_pretrained(device=dev)
    if not ref or 'af_' in ref:
        ref = f'voices/{LANG}_ref.wav'
    say = lambda text, first: tts.generate(text, language_id=LANG, audio_prompt_path=ref, exaggeration=0.6, cfg_weight=0.35)
    asr = WhisperModel('base', device='cpu', compute_type='int8')
SR = tts.sr

chunks, words, scenes = [], [], []
t = 0.0
for i, sc in enumerate(story['scenes']):
    a = say(sc['text'], i == 0).squeeze(0).numpy().astype(np.float32)
    # coupe le silence de fin superflu
    nz = np.nonzero(np.abs(a) > 0.01)[0]
    if len(nz):  # coupe les silences au début et à la fin de chaque scène
        a = a[max(0, nz[0] - int(0.03 * SR)): min(len(a), nz[-1] + int(0.06 * SR))]
    tmp = f'/tmp/_cb_{out}_{i}.wav'
    sf.write(tmp, a, SR)
    segs, _ = asr.transcribe(tmp, word_timestamps=True, language=LANG, initial_prompt=sc['text'])
    for s in segs:
        for w in s.words:
            raw = w.word.strip()
            txt = raw.strip('.,!?…"\'')
            if txt and not (words and words[-1]['scene'] == sc['id'] and t + w.start < words[-1]['start']):  # jamais de retour en arrière
                words.append({'w': txt, 'start': round(t + w.start, 3), 'end': round(t + w.end, 3), 'scene': sc['id'],
                              'p': bool(raw) and raw.rstrip('"\'')[-1:] in '.!?…,'})
    start = t
    chunks += [a, np.zeros(int(GAP * SR), dtype=np.float32)]
    t += len(a) / SR + GAP
    scenes.append({'id': sc['id'], 'start': round(start, 3), 'end': round(t, 3)})
    print(sc['id'], round(len(a) / SR, 1), 's')

sf.write(f'public/{out}.wav', np.concatenate(chunks), SR)
json.dump({'words': words, 'scenes': scenes, 'duration': round(t + 0.8, 3)}, open(f'public/{out}.json', 'w'), indent=1)
print(f'{len(words)} mots, {t:.1f} s')
