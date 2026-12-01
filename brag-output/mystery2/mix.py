# Sound for each part of "The 9 AM Mystery": "Allure" (Mixkit) under the mystery, "Kidding Around" (Mixkit) for the
# happy ending of part 3; the cast's voices levelled to -16 dB RMS with the music ducking under them; a soft pop for every
# speech bubble; the stingers on their shots (scratch, suspense hit, pop, clock, ringtone, ding); -14 LUFS.
import json, sys, subprocess, numpy as np, soundfile as sf
M = '/home/user/Image-Scanner/brag-output/mystery2'; MA = '/home/user/Image-Scanner/brag-output/mystery'; R3 = '/home/user/Image-Scanner/brag-output/reel003'; R2 = '/home/user/Image-Scanner/brag-output/reel002'
SR = 48000
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
SFX = {'scratch': f'{R3}/audio/sfx/m703.wav', 'sting': f'{MA}/audio/sfx/m677.wav', 'pop': f'{MA}/audio/sfx/m2358.wav', 'bub': f'{MA}/audio/sfx/m2357.wav',
       'clock': f'{MA}/audio/sfx/m1063.wav', 'ring': f'{R3}/audio/sfx/m1354.wav', 'ding': f'{R2}/audio/sfx/m2867.wav'}
GAIN = {'scratch': .7, 'sting': .65, 'pop': .5, 'bub': .18, 'clock': .5, 'ring': .55, 'ding': .55}
LEN = {'ring': 3.2, 'sting': 3.0}
def part(n):
    import os; PFX = os.environ.get('SPEC', 'spec'); S = json.load(open(f'{M}/work/{PFX}-{n}.json')); T = S['total']; N = int(T * SR)
    A = load(f'{MA}/audio/music/allure_mixkit.mp3')[:N]; A = np.pad(A, ((0, N - len(A)), (0, 0)))
    happy = next((s['at'] for s in S['shots'] if s.get('music') == 'happy'), None)
    bed = A.copy()
    if happy is not None:   # cross into the happy track for the resolution
        h0 = int(happy * SR); B = load(f'{MA}/audio/music/kidding_around_mixkit.mp3')[:N - h0]; B = np.pad(B, ((0, N - h0 - len(B)), (0, 0)))
        f = int(.4 * SR); bed[h0:] *= 0; bed[h0 - f:h0] *= np.linspace(1, 0, f)[:, None]; bed[h0:] += B * 1.0; bed[h0:h0 + int(.15 * SR)] *= np.linspace(0, 1, int(.15 * SR))[:, None]
    fi = int(.3 * SR); bed[:fi] *= np.linspace(0, 1, fi)[:, None]; fo = int(1.2 * SR); bed[-fo:] *= np.linspace(1, 0, fo)[:, None]
    voice = np.zeros((N, 2), np.float32); vm = np.zeros(N, np.float32); fx = np.zeros((N, 2), np.float32)
    def put(buf, x, t, g):
        s = int(t * SR); m = min(len(x), N - s)
        if m > 0: buf[s:s + m] += x[:m] * g
    for sh in S['shots']:
        for l in sh['lines']:
            x = load(l['vo']); x *= 10 ** ((-16 - rms_db(x[np.abs(x[:, 0]) > .01])) / 20); put(voice, x, l['t'], 1); s = int(l['t'] * SR); vm[s:s + len(x)] = 1
            if l['who'] != 'N': put(fx, load(SFX['bub']) / 1.0 * GAIN['bub'], l['t'] - .02, 1)
        for e in sh.get('sfx', []):
            x = load(SFX[e]);
            if e in LEN: L = int(LEN[e] * SR); x = x[:L].copy(); f = int(.3 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]
            x = x / (np.max(np.abs(x)) + 1e-9) * GAIN[e] * .55; put(fx, x, sh['at'] + (.02 if e != 'sting' else .1), 1)
    w = int(.25 * SR); k = np.convolve(vm, np.ones(w) / w, 'same'); duck = 10 ** ((-10 * np.clip(k * 1.5, 0, 1)) / 20)
    out = bed * 10 ** (-5 / 20) * duck[:, None] + voice + fx
    sf.write(f'{M}/work/{PFX}-mix-{n}-raw.wav', out, SR)
    I = float(subprocess.run(f"ffmpeg -hide_banner -i {M}/work/{PFX}-mix-{n}-raw.wav -af ebur128 -f null - 2>&1 | grep -E '^\\s+I:' | tail -1 | awk '{{print $2}}'", shell=True, capture_output=True, text=True).stdout)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{M}/work/{PFX}-mix-{n}-raw.wav', '-af', f'volume={-14 - I:.2f}dB,alimiter=limit=0.78:level=false:attack=1:release=60', '-ar', '48000', f'{M}/work/{PFX}-mix-{n}.wav'], check=True)
    print('part', n, 'mixed', round(T, 2), 's')
for n in (sys.argv[1:] or ['1', '2', '3']): part(int(n))
