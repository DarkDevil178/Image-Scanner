# The sound of a part: voices on their lines (whisper, off-screen and phone treatments), the sob, recorded effects on
# their picture events, a licensed drone bed, then -14 LUFS / -1.5 dBTP. Writes work/mix-<n>.wav.  python3 mix.py <n>
import json, os, subprocess, sys, numpy as np, soundfile as sf
D = os.path.dirname(os.path.abspath(__file__)); n = sys.argv[1]; SR = 48000
spec = json.load(open(f'{D}/work/spec-{n}.json')); total = spec['total']; out = np.zeros((int((total + .5) * SR), 2))
def load(f, filt=None):
    cmd = ['ffmpeg', '-v', 'error', '-i', f] + (['-af', filt] if filt else []) + ['-ac', '2', '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32).reshape(-1, 2).astype(np.float64)
def put(a, t, g=1.0, fade_out=0.0, max_len=None):
    if max_len: a = a[:int(max_len * SR)].copy()
    if fade_out and len(a): k = min(len(a), int(fade_out * SR)); a[-k:] *= np.linspace(1, 0, k)[:, None]
    i = int(t * SR); j = min(len(out), i + len(a)); out[i:j] += a[:j - i] * g
rms = lambda a: np.sqrt(np.mean(a ** 2)) + 1e-9
FX = {'tick': 'm1063.wav', 'creak': 'm337.wav', 'sting': 'm1152.wav', 'door': 'm195.wav', 'ring': 'm1350.wav', 'shower': 'm1870.wav'}
TREAT = {'whisper': 'highpass=f=180,lowpass=f=6500,aecho=0.6:0.5:40:0.25', 'os': 'lowpass=f=4200,aecho=0.7:0.6:55:0.3',
         'phone': 'highpass=f=320,lowpass=f=3300,acompressor=threshold=0.1:ratio=6,volume=1.6', '': None}
for sh in spec['shots']:
    for ln in sh['lines']:
        if ln['extra'] == 'sob': a = load(ln['vo'], 'highpass=f=250,lowpass=f=3400,aecho=0.6:0.5:30:0.2'); put(a / rms(a) * .05, ln['t'], fade_out=.4); continue
        a = load(ln['vo'], TREAT.get(ln['extra'])); lvl = {'whisper': .07, 'phone': .085, 'os': .08}.get(ln['extra'], .1); put(a / rms(a) * lvl, ln['t'])
    for fx in sh.get('sfx', []):
        name, _, at = fx.partition('@'); at = float(at or 0)
        a = load(f'{D}/audio/sfx/{FX[name]}'); g = {'tick': .35, 'creak': .8, 'sting': .45, 'door': .6, 'ring': .3, 'shower': .25}[name]
        if name == 'shower': a = np.tile(a, (4, 1)); put(a, sh['at'], g, fade_out=.3, max_len=sh['dur'] + (3.6 if n == '2' else 0)); continue
        put(a, sh['at'] + at, g, fade_out=.15 if name == 'tick' else 0, max_len=sh['dur'] - at + 1)
    if sh['env'] == 'car': put(load(f'{D}/audio/sfx/m1248.wav'), sh['at'], .22, fade_out=.3, max_len=sh['dur'])
    if sh.get('end'): put(load(f'{D}/audio/sfx/m1152.wav'), sh['at'], .5)
# the bed: the drone from its quiet start, faded in, rung out under the end card
bed = load(f'{D}/audio/music/echoes_mixkit.mp3')[: len(out)]
env = np.ones(len(bed)); fi = int(1.5 * SR); env[:fi] = np.linspace(0, 1, fi); fo = int(2.5 * SR); env[-fo:] = np.linspace(1, 0, fo)
out[:len(bed)] += bed * env[:, None] / rms(bed) * .045
sf.write(f'{D}/work/premix-{n}.wav', out.astype(np.float32), SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{D}/work/premix-{n}.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11,volume=1.5dB,alimiter=limit=0.84:level=false:attack=2:release=80', '-ar', str(SR), f'{D}/work/mix-{n}.wav'], check=True)
print('mix', n, round(total, 2), 's')
