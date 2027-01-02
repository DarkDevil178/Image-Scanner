# Part 1 voices (Kokoro): writes assets/vo/<id>.wav and assets/vo/lines.json {id: {who, text, t, d, env[30fps]}}
import json, os, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = {'adrian': ('bm_daniel', 1.08), 'caleb': ('am_adam', 1.14), 'rourke': ('bm_lewis', 1.08)}
LINES = [('l1', 'adrian', "Number three. That's the voice I heard.", 2.55),
         ('l2', 'caleb', "I loved her! I didn't do this!", 7.35),
         ('l3', 'rourke', "Are you certain?", 13.1),
         ('l4', 'adrian', "I'm blind, Inspector. My ears don't lie.", 14.75),
         ('l5', 'adrian', "He got life. I became a hero.", 21.0),
         ('l6', 'adrian', "There was one problem.", 27.2),
         ('l7', 'adrian', "I can see.", 30.35),
         ('l8', 'adrian', "And somebody knew.", 37.0)]
k = Kokoro('/root/.cache/kokoro/kokoro-v1.0.onnx', '/root/.cache/kokoro/voices-v1.0.bin'); out = {}
for i, who, text, t in LINES:
    a, sr = k.create(text, voice=V[who][0], speed=V[who][1], lang='en-gb' if V[who][0].startswith('b') else 'en-us')
    nz = np.where(np.abs(a) > .01)[0]; a = a[max(0, nz[0] - 800): nz[-1] + 2400]   # trim silence
    sf.write(f'{D}/assets/vo/{i}.wav', a, sr); n = sr // 30
    env = [float(np.sqrt(np.mean(a[j:j + n] ** 2))) for j in range(0, len(a), n)]; m = max(env)
    out[i] = dict(who=who, text=text, t=t, d=round(len(a) / sr, 3), env=[round(min(1, (e / m) ** .7 * 1.2), 2) for e in env])
    print(i, who, round(len(a) / sr, 2), 's  ends', round(t + len(a) / sr, 2))
json.dump(out, open(f'{D}/assets/vo/lines.json', 'w'))
open(f'{D}/assets/vo/lines.js', 'w').write('window.PW_LINES = ' + json.dumps(out) + ';\n')
