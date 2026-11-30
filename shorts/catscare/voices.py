"""Répliques du court métrage avec la voix réaliste (Chatterbox Turbo), une voix par personnage."""
import numpy as np, soundfile as sf, torch
from chatterbox.tts_turbo import ChatterboxTurboTTS
D = 'shorts/catscare/'
m = ChatterboxTurboTTS.from_pretrained(device='cpu')
LINES = [('l1', 'ref_am_adam.wav', "While they're out partying, by the way."),
         ('l2', 'ref_am_puck.wav', "Wait... did you hear that?"),
         ('l3', 'ref_am_adam.wav', "Stay behind me."),
         ('l4', 'ref_am_puck.wav', "AAAAAH!"),
         ('l5', 'ref_am_adam.wav', "Bro. It's a cat.")]
for name, ref, text in LINES:
    a = m.generate(text, audio_prompt_path=D + ref).squeeze(0).numpy().astype(np.float32)
    nz = np.nonzero(np.abs(a) > 0.01)[0]
    a = a[max(0, nz[0] - 600): nz[-1] + 2400] if len(nz) else a
    sf.write(D + name + '.wav', a / (np.abs(a).max() + 1e-9) * 0.9, m.sr)
    print(name, round(len(a) / m.sr, 2), 's')
