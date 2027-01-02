# Build one part of The Perfect Witness as its own HyperFrames project: python3 tools/part.py parts/p02 [--voices]
# parts/pNN/part.json: title, duration, cardAt, card [question, next], lines [[id, who, text, t, [chunks]]], cuts [[t, kind, arg]], flashes [[t, o, d]]
import json, os, shutil, sys
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = os.path.join(D, sys.argv[1]); cfg = json.load(open(f'{P}/part.json'))
LIB = ['three.min.js', 'Pass.js', 'CopyShader.js', 'LuminosityHighPassShader.js', 'EffectComposer.js', 'RenderPass.js', 'ShaderPass.js', 'UnrealBloomPass.js', 'Reflector.js',
       'SimplexNoise.js', 'SSAOShader.js', 'SSAOPass.js', 'RoomEnvironment.js', 'toys.js', 'engine.js', 'sets.js']
os.makedirs(f'{P}/assets/lib', exist_ok=True); os.makedirs(f'{P}/assets/vo', exist_ok=True); os.makedirs(f'{P}/assets/audio', exist_ok=True)
for f in LIB: shutil.copy(f'{D}/assets/lib/{f}', f'{P}/assets/lib/{f}')
for f in ['hyperframes.json', 'package.json', '.gitignore']: shutil.copy(f'{D}/{f}', f'{P}/{f}')
json.dump({'id': 'perfect-witness-' + os.path.basename(P), 'name': 'The Perfect Witness ' + cfg['title']}, open(f'{P}/meta.json', 'w'))
VOICE = {'adrian': ('bm_daniel', 1.08), 'caleb': ('am_adam', 1.14), 'rourke': ('bm_lewis', 1.08), 'elena': ('bf_isabella', 1.06), 'nina': ('bf_emma', 1.08), 'hale': ('bm_george', 1.04), 'ada': ('bf_lily', .98)}
if '--voices' in sys.argv:
    import numpy as np, soundfile as sf
    from kokoro_onnx import Kokoro
    k = Kokoro('/root/.cache/kokoro/kokoro-v1.0.onnx', '/root/.cache/kokoro/voices-v1.0.bin'); out = {}
    for i, who, text, t, chunks in cfg['lines']:
        v, sp = VOICE[who]; a, sr = k.create(text, voice=v, speed=sp, lang='en-gb' if v.startswith('b') else 'en-us')
        nz = np.where(np.abs(a) > .01)[0]; a = a[max(0, nz[0] - 800): nz[-1] + 2400]; sf.write(f'{P}/assets/vo/{i}.wav', a, sr); n = sr // 30
        env = [float(np.sqrt(np.mean(a[j:j + n] ** 2))) for j in range(0, len(a), n)]; m = max(env)
        out[i] = dict(who=who, text=text, t=t, d=round(len(a) / sr, 3), env=[round(min(1, (e / m) ** .7 * 1.2), 2) for e in env])
        print(i, who, f'{t:.2f} -> {t + len(a) / sr:.2f}', text)
    json.dump(out, open(f'{P}/assets/vo/lines.json', 'w')); open(f'{P}/assets/vo/lines.js', 'w').write('window.PW_LINES = ' + json.dumps(out) + ';\n')
L = json.load(open(f'{P}/assets/vo/lines.json'))
col = {'adrian': '#FFFFFF', 'caleb': '#FFD36B', 'rourke': '#A9D2FF', 'elena': '#FF9DA6', 'nina': '#A8F0D8', 'hale': '#E8D2FF', 'ada': '#FFE3B0'}
caps = []
for i, who, text, t, chunks in cfg['lines']:
    l = L[i]; d = l['d']; w = [len(c.split()) for c in chunks]; tot = sum(w); acc = l['t']
    for j, (c, n) in enumerate(zip(chunks, w)):
        du = d * n / tot + (.25 if j == len(chunks) - 1 else 0); caps.append((f'{i}{"abcd"[j]}', round(acc, 2), round(du, 2), c, col[who])); acc += d * n / tot
capHTML = '\n'.join(f'        <div id="cap-{i}" class="clip cap" data-start="{s}" data-duration="{du}" data-track-index="3" style="--c:{c}"><span>{x}</span></div>' for i, s, du, x, c in caps)
DUR, CA = cfg['duration'], cfg['cardAt']
cuts = '\n'.join({'punch': f'      punch({t}, {a});', 'whip': f'      whip({t}, {a});', 'rack': f'      rack({t});'}[k] for t, k, a in cfg['cuts'])
flashes = '\n'.join(f'      flash({t}, {o}, {d});' for t, o, d in cfg.get('flashes', []))
t1, t2 = 'THE PERFECT WITNESS', cfg['title']
sup = cfg.get('supers', [])
supHTML = '\n'.join(f'      <div id="super-{i}" class="clip super" data-start="{s}" data-duration="{d}" data-track-index="5" data-track-kind="graphics"><span>{x}</span></div>' for i, (s, d, x) in enumerate(sup))
supAnim = '\n'.join(f'      tl.fromTo("#super-{i} span", {{ opacity: 0, scale: 1.18, filter: "blur(10px)" }}, {{ opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.5, ease: "power3.out" }}, {s});\n      tl.to("#super-{i} span", {{ opacity: 0, duration: 0.3, ease: "power2.in" }}, {round(s + d - .32, 2)});' for i, (s, d, x) in enumerate(sup))
html = open(f'{D}/tools/part_template.html').read()
for k, v in {'%DUR%': str(DUR), '%CA%': str(CA), '%CARDDUR%': str(round(DUR - CA, 2)), '%CAPEND%': str(round(CA - .02, 2)), '%CAPS%': capHTML, '%CUTS%': cuts, '%FLASHES%': flashes, '%SUPERS%': supHTML, '%SUPERANIM%': supAnim,
             '%T1%': t1, '%T2%': t2, '%Q%': cfg['card'][0], '%NX%': cfg['card'][1], '%QSIZE%': str(cfg.get('qsize', 128))}.items(): html = html.replace(k, v)
open(f'{P}/index.html', 'w').write(html); print('built', P, len(caps), 'captions')
