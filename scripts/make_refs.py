# Clips de référence (~10 s) faits avec Kokoro : ils donnent juste le timbre à Chatterbox.
import sys, numpy as np, soundfile as sf
from kokoro import KPipeline
TXT = "Okay so, listen. I have been reading charts for years, and honestly? Some signs just cannot help themselves. You know exactly who you are."
for v in sys.argv[1:]:
    pipe = KPipeline(lang_code='a' if v[0] == 'a' else 'b')
    a = np.concatenate([r.audio.numpy() for r in pipe(TXT, voice=v)])
    sf.write(f'voices/{v}.wav', a, 24000); print(v, len(a)/24000)
