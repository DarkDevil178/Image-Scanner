# Shared mix tools for every part: load/put recordings, synthesized foley (creaks, heels, locks, buzz, wind, whistle), loudness finish.
import json, os, subprocess, numpy as np, soundfile as sf
SR = 48000; F = 1 / 30
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(7)
class Mix:
    def __init__(s, dur): s.N = int(dur * SR); s.a = np.zeros((s.N, 2), np.float32)
    def put(s, a, t, g=1.0, pan=0.0, fade_in=0.0, fade_out=.05, max_len=None, align=False):
        a = (np.stack([a, a], 1) if a.ndim == 1 else a).astype(np.float32).copy()
        if align: m = np.abs(a).max(1); o = int(np.argmax(m > m.max() * .3)); a = a[max(0, o - int(.005 * SR)):]
        if max_len: a = a[:int(max_len * SR)]
        n = len(a); fi, fo = int(fade_in * SR), int(fade_out * SR)
        if fi: a[:fi] *= np.linspace(0, 1, fi)[:, None]
        if fo and fo < n: a[-fo:] *= np.linspace(1, 0, fo)[:, None]
        a *= g; a[:, 0] *= min(1, 1 - pan); a[:, 1] *= min(1, 1 + pan)
        st = int(t * SR); e = min(s.N, st + n)
        if 0 <= st < s.N: s.a[st:e] += a[:e - st]
    def finish(s, out):
        raw = out + '.raw.wav'; sf.write(raw, s.a, SR, subtype='FLOAT')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.85:level=false', '-ar', str(SR), out], check=True); os.remove(raw)
def load(p):
    a = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(a, np.float32).reshape(-1, 2).copy()
sfx = lambda i: load(f'{D}/assets/sfx/m{i}.wav')
music = lambda: load(f'{D}/assets/music/vertigo.mp3')
def filt(x, lo=None, hi=None):   # FFT band-limit
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR); m = np.ones_like(f)
    if lo: m *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi: m *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * (m[:, None] if x.ndim > 1 else m), n=len(x), axis=0)
def room(x, rt=.5, wet=.3):   # cheap exponential-noise reverb
    n = int(rt * SR); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / (rt * SR / 6.9)); ir = filt(ir, 200, 5000); ir /= np.abs(ir).sum() ** .5 * 6
    L = len(x) + n - 1; y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L); z = np.zeros(len(y)); z[:len(x)] = x; return z * (1 - wet) + y * wet
def env(n, a=.002, d=.08): t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / d)
def heel(bright=1.0):   # one high-heel step on a hard floor: a sharp click and a low thud
    n = int(.35 * SR); c = filt(rng.standard_normal(n), 1800, 7000) * env(n, .0005, .012) * bright; th = np.sin(2 * np.pi * 120 * np.arange(n) / SR) * env(n, .001, .03) * .5
    return room(c + th, .45, .35)
def click(freqs=(3100, 4700, 6900), d=.05):   # metallic lock click: transient + ringing partials
    n = int(.25 * SR); t = np.arange(n) / SR; x = filt(rng.standard_normal(n), 2000, None) * env(n, .0003, .004)
    for i, f in enumerate(freqs): x += np.sin(2 * np.pi * f * t) * env(n, .0005, d / (i + 1)) * .3
    return room(x, .3, .25)
def creak(dur, f0=28, f1=55, seed=1):   # stick-slip friction: a varying-rate pulse train through wood resonances
    r = np.random.default_rng(seed); n = int(dur * SR); t = np.arange(n) / SR; rate = f0 + (f1 - f0) * (.5 + .5 * np.sin(2 * np.pi * t / dur * 1.3 + 1)) + r.standard_normal(n).cumsum() * .002
    ph = np.cumsum(rate / SR); pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float) * (.6 + .4 * r.random(n))
    x = np.zeros(n)
    for f, q in [(640, .012), (1280, .008), (2350, .005), (3900, .003)]: k = np.arange(int(.03 * SR)) / SR; h = np.sin(2 * np.pi * f * k) * np.exp(-k / q); Lc = n + len(h) - 1; x += np.fft.irfft(np.fft.rfft(pulses, Lc) * np.fft.rfft(h, Lc), Lc)[:n]
    x *= np.minimum(1, t / .08) * np.minimum(1, (dur - t) / .15); return room(x / np.abs(x).max(), .5, .3)
def buzz(gate_fn, dur):   # fluorescent/bulb buzz gated by the flicker: 100 Hz harmonics + crackle
    n = int(dur * SR); t = np.arange(n) / SR; g = np.array([gate_fn(x) for x in t[::48]]); g = np.repeat(g, 48)[:n]
    x = sum(np.sin(2 * np.pi * 100 * h * t) / h for h in range(1, 12)) * .25; cr = filt(rng.standard_normal(n), 2000, 9000) * (rng.random(n) < .002) * 3
    return (x + cr) * np.convolve(g, np.ones(240) / 240, 'same')
def wind(dur, seed=3):
    r = np.random.default_rng(seed); n = int(dur * SR); x = filt(r.standard_normal((n, 2)), 120, 900); t = np.arange(n) / SR
    m = .6 + .4 * np.sin(2 * np.pi * t * .13) * np.sin(2 * np.pi * t * .071 + 1); return x * m[:, None] / np.abs(x).max()
def whistle(notes, dur=.32, gap=.06):   # a human two-note whistle: breathy sine with vibrato
    out = []
    for f in notes:
        n = int(dur * SR); t = np.arange(n) / SR; vib = 1 + .006 * np.sin(2 * np.pi * 5.5 * t); ph = np.cumsum(2 * np.pi * f * vib / SR)
        a = np.minimum(1, t / .04) * np.minimum(1, (dur - t) / .06); x = np.sin(ph) * a + filt(rng.standard_normal(n), f * .8, f * 1.3) * a * .12; out += [x, np.zeros(int(gap * SR))]
    return room(np.concatenate(out), .8, .35)
def vo(P, mixer, who_gain=None, tweak=None):
    L = json.load(open(f'{P}/assets/vo/lines.json'))
    for k, l in L.items():
        v = load(f'{P}/assets/vo/{k}.wav');
        if tweak: v = tweak(l['who'], v)
        mixer.put(v, l['t'], (who_gain or {}).get(l['who'], 1.0), fade_in=.005, fade_out=.03)
    return L
