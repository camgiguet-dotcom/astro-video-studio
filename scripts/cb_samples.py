import torch, torchaudio as ta, time
from chatterbox.tts_turbo import ChatterboxTurboTTS
dev = 'mps' if torch.backends.mps.is_available() else 'cpu'
m = ChatterboxTurboTTS.from_pretrained(device=dev)
TXT = "Number two... Cancer? No, wait. Taurus. They say it's fine. It's not fine. They remember the date, the time, and what you were wearing."
for name, ref in [('1-defaut', None), ('2-heart', 'voices/af_heart.wav'), ('3-bella', 'voices/af_bella.wav'), ('4-sarah', 'voices/af_sarah.wav'), ('5-emma-uk', 'voices/bf_emma.wav')]:
    t = time.time()
    w = m.generate(TXT, audio_prompt_path=ref) if ref else m.generate(TXT)
    ta.save(f'out/voice-samples/{name}.wav', w, m.sr); print(name, dev, round(time.time()-t, 1), 's')
