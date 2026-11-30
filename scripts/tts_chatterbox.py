"""Voix off anglaise très naturelle (Chatterbox Turbo, open source, local) + mots horodatés (faster-whisper).

Usage: .venv-cb/bin/python scripts/tts_chatterbox.py stories/x.json <nom_sortie> [voices/ref.wav | default]
-> public/<nom>.wav + public/<nom>.json (même format que tts_kokoro.py : words / scenes / duration)
"""
import json, sys
import numpy as np, torch, soundfile as sf
from chatterbox.tts_turbo import ChatterboxTurboTTS
from faster_whisper import WhisperModel

GAP = 0.18
story = json.load(open(sys.argv[1]))
out = sys.argv[2]
ref = sys.argv[3] if len(sys.argv) > 3 else story.get('voice_ref', 'default')
ref = None if ref == 'default' else ref

dev = 'mps' if torch.backends.mps.is_available() else 'cpu'
tts = ChatterboxTurboTTS.from_pretrained(device=dev)
SR = tts.sr
asr = WhisperModel('base.en', device='cpu', compute_type='int8')

chunks, words, scenes = [], [], []
t = 0.0
for i, sc in enumerate(story['scenes']):
    kw = {'audio_prompt_path': ref} if (ref and i == 0) else {}
    a = tts.generate(sc['text'], **kw).squeeze(0).numpy().astype(np.float32)
    # coupe le silence de fin superflu
    nz = np.nonzero(np.abs(a) > 0.01)[0]
    if len(nz):
        a = a[: min(len(a), nz[-1] + int(0.08 * SR))]
    tmp = f'/tmp/_cb_{out}_{i}.wav'
    sf.write(tmp, a, SR)
    segs, _ = asr.transcribe(tmp, word_timestamps=True, language='en', initial_prompt=sc['text'])
    for s in segs:
        for w in s.words:
            raw = w.word.strip()
            txt = raw.strip('.,!?…"\'')
            if txt:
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
