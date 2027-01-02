# An original phonk beat for the Medi-track reel (130 BPM, F minor, 30 s): synthesized drum-machine voices, the way an 808
# makes them. Cowbell = two square waves (~587/845 Hz ratio) through a band-pass with a short decay, pitched per note;
# 808 = a sine with a fast pitch drop and a long tail, saturated; clap = three bursts of band-passed noise; hats = high noise.
import numpy as np, soundfile as sf
SR = 48000; BPM = 130; BEAT = 60 / BPM; BAR = 4 * BEAT; S16 = BEAT / 4; TOTAL = 30.0
N = int(TOTAL * SR); rng = np.random.default_rng(130)
L = np.zeros(N); R = np.zeros(N)
def at(t, x, g=1.0, pan=0.0):
    s = int(t * SR); m = min(len(x), N - s)
    if m <= 0: return
    L[s:s + m] += x[:m] * g * (1 - max(pan, 0)); R[s:s + m] += x[:m] * g * (1 + min(pan, 0))
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 4) / np.sqrt(1 + (f / hi) ** 4); return np.fft.irfft(X, len(x))
def sq(f, n): t = np.arange(n) / SR; return np.sign(np.sin(2 * np.pi * f * t))
def cowbell(semi, dur=.22):
    n = int(dur * SR); k = 2 ** (semi / 12); t = np.arange(n) / SR
    x = .6 * sq(540 * k, n) + .4 * sq(800 * k, n); x = bp(x, 450 * k, 2600 * k)
    env = np.exp(-t / .055) * .7 + np.exp(-t / .16) * .3
    return np.tanh(x * env * 2.2) * .9
def e808(f=43.65, dur=1.1, drive=2.6):
    n = int(dur * SR); t = np.arange(n) / SR
    fr = f * (1 + 1.6 * np.exp(-t / .035)); ph = 2 * np.pi * np.cumsum(fr) / SR
    x = np.sin(ph) * (np.exp(-t / .55)) * np.minimum(1, t / .004)
    return np.tanh(x * drive) / np.tanh(drive)
def clap():
    n = int(.35 * SR); t = np.arange(n) / SR; x = bp(rng.standard_normal(n), 900, 3200); env = np.zeros(n)
    for d in (0, .011, .022): env += np.exp(-np.maximum(t - d, 0) / .008) * (t >= d)
    env += np.exp(-np.maximum(t - .03, 0) / .12) * (t >= .03) * .6
    return x * env / 3
def hat(open_=False):
    n = int((.25 if open_ else .05) * SR); t = np.arange(n) / SR; x = bp(rng.standard_normal(n), 7000, 16000)
    return x * np.exp(-t / (.08 if open_ else .012))
def kick():
    n = int(.3 * SR); t = np.arange(n) / SR; fr = 55 * (1 + 3 * np.exp(-t / .02)); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / .12)
def crash():
    n = int(2.5 * SR); t = np.arange(n) / SR; return bp(rng.standard_normal(n), 3000, 15000) * np.exp(-t / .7) * .5

RIFF = [0, None, 0, 3, None, 5, None, 3, 0, None, 0, 7, None, 5, 3, None]       # the cowbell line, 16ths
RIFF2 = [0, None, 0, 3, None, 5, None, 8, 7, None, 5, 3, None, 3, 5, None]
BASS = [(0, 0), (6, 0), (10, -2)]                                                # (16th, semitone) 808 hits per bar
def bar(i, t0, drums=True, cow=True, bass=True, hats=True, fill=False):
    rf = RIFF if i % 2 == 0 else RIFF2
    if cow:
        for k, n in enumerate(rf):
            if n is not None: at(t0 + k * S16, cowbell(n + 5), .34, pan=(.15 if k % 2 else -.15))
    if bass:
        for k, n in BASS: at(t0 + k * S16, e808(43.65 * 2 ** (n / 12)), .62)
    if drums:
        at(t0, kick(), .55); at(t0 + 10 * S16, kick(), .4)
        at(t0 + 8 * S16, clap(), .7)                                                 # half-time clap on 3
        if fill:
            for k in range(12, 16): at(t0 + k * S16, clap(), .35 + .08 * (k - 12))
    if hats:
        for k in range(16):
            if fill and k >= 12: continue
            roll = (i % 4 == 3 and k in (13, 14, 15))
            at(t0 + k * S16, hat(k == 6), .15 if k % 2 == 0 else .09, pan=.3)
            if roll:
                for r in (1, 2): at(t0 + k * S16 + r * S16 / 3, hat(), .12, pan=.3)

# arrangement on the reel's cuts: 0 hook (cowbell alone, filtered), 1.85 drop, ... 24.0 break, 25.85 back in, 27.69 the last hit
nb = int(TOTAL / BAR) + 1
for i in range(nb):
    t0 = i * BAR
    if t0 >= 27.69 - 1e-6: break
    if i == 0: bar(i, t0, drums=False, bass=False, hats=False)
    elif i == 13: bar(i, t0, drums=False, hats=False)                                # the break before the CTA
    else: bar(i, t0, fill=(i in (3, 6, 8, 10, 14)))
# the last hit: 808, clap, kick and a crash, then a filtered cowbell echo
END = 15 * BAR
at(END, e808(43.65, 2.4, 3.2), .8); at(END, clap(), .8); at(END, kick(), .7); at(END, crash(), .45)
for j, n in enumerate([0, 3, 7]): at(END + .2 + j * .23, cowbell(n + 5, .3), .22 * (.7 ** j))
mix = np.stack([L, R], 1)
# the intro bar is low-passed (it opens up on the drop); a gentle stereo room; normalise
ib = int(BAR * SR); mix[:ib] = np.stack([bp(mix[:ib, 0], 20, 1800), bp(mix[:ib, 1], 20, 1800)], 1) * 1.4
mix = mix / np.max(np.abs(mix)) * .89
sf.write('audio/music/medi_phonk_original.wav', mix.astype(np.float32), SR)
print('bar', round(BAR, 3), 's; last hit', round(END, 3))
