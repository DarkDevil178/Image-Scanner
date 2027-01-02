# Part 1 mix: voices, music bed, effects on their frames (+1 frame), loudness to -14 LUFS, true peak under -1 dBTP.
import json, os, subprocess, numpy as np, soundfile as sf
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR = 48000; N = int(42.6 * SR); F = 1 / 30
mix = np.zeros((N, 2), np.float32)
def load(p):
    a = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(a, np.float32).reshape(-1, 2).copy()
def onset(a, k=.3):
    m = np.abs(a).max(1); return int(np.argmax(m > m.max() * k))
def put(a, t, g=1.0, pan=0.0, fade_in=0.0, fade_out=.05, max_len=None, align=False):
    a = a.copy()
    if align: o = onset(a); a = a[max(0, o - int(.005 * SR)):]
    if max_len: a = a[:int(max_len * SR)]
    n = len(a); fi, fo = int(fade_in * SR), int(fade_out * SR)
    if fi: a[:fi] *= np.linspace(0, 1, fi)[:, None]
    if fo and fo < n: a[-fo:] *= np.linspace(1, 0, fo)[:, None]
    a *= g; a[:, 0] *= min(1, 1 - pan); a[:, 1] *= min(1, 1 + pan)
    s = int(t * SR); e = min(N, s + n)
    if s < N: mix[s:e] += a[:e - s]
sfx = lambda i: load(f'{D}/assets/sfx/m{i}.wav')
# music: Vertigo, from its opening, bed level; swells into the last shot, cut with the picture at 39.55
mus = load(f'{D}/assets/music/vertigo.mp3')[:N]; env = np.full(len(mus), .16, np.float32)
tt = np.arange(len(mus)) / SR; env[(tt > 33) & (tt < 39.55)] = np.interp(tt[(tt > 33) & (tt < 39.55)], [33, 39.55], [.16, .32]); env[tt >= 39.55] = 0
env[tt < .4] *= np.linspace(0, 1, (tt < .4).sum()); mix[:len(mus)] += mus * env[:, None]
# voices (Kokoro lines at the script's times); the voice-over lines get a touch of room
L = json.load(open(f'{D}/assets/vo/lines.json'))
for k, l in L.items():
    v = load(f'{D}/assets/vo/{k}.wav'); g = {'adrian': 1.0, 'caleb': 1.05, 'rourke': .95}[l['who']]
    if l['who'] == 'caleb': v = np.tanh(v * 1.6) / 1.2   # shouting through glass
    put(v, l['t'], g, fade_in=.005, fade_out=.03)
# line-up room: fluorescent hum under the police station
put(sfx(2132), 0, .10, fade_in=.3, fade_out=.25, max_len=19.0)
# Caleb lunges (whoosh) and slams the glass (two hits, +1 frame)
put(sfx(175), 5.25, .5, .2, align=True); put(sfx(2150), 5.95 + F, .9, .15, align=True); put(sfx(2182), 5.97 + F, .6, -.1, align=True)
# whip cuts
for t, i in [(3.68, 175), (10.28, 1492), (14.28, 175), (17.5, 175), (21.08, 1492), (32.88, 1492)]: put(sfx(i), t, .35, align=True)
# Caleb slides down the glass
put(sfx(2380), 17.75, .35, .1, align=True)
# the cell door slams at 19.32
put(sfx(201), 19.32 + F, 1.0, align=True); put(sfx(2901), 19.32 + F, .35, align=True, max_len=2.2, fade_out=.8)
# the newspaper lands at 21.5
put(sfx(1530), 21.5 + F, .8, align=True)
# home: keys hit the counter at 25.5
put(sfx(2839), 25.5 + F, .8, -.1, align=True)
# glasses come off (cloth move)
put(sfx(2380), 28.8, .25, .1, align=True)
# "I can see" — heartbeat hit on the cut to his eyes
put(sfx(498), 30.2 + F, .7, align=True, max_len=2.6, fade_out=.6)
# the tap: handle knock, water runs till the cut
put(sfx(2182), 33.55 + F, .35, .2, align=True); put(sfx(1875), 33.75, .5, .15, fade_in=.15, fade_out=.02, max_len=39.55 - 33.75)
# the letters: riser under the writing, final hit on the cut to black
put(sfx(790), 36.6, .45, max_len=2.95, fade_out=.05); put(sfx(2901), 39.62 + F, .85, align=True, fade_out=.6)
# end card: a heartbeat under WHO KNEW?, a tick as PART 2 NEXT wipes in
put(sfx(498), 40.2, .5, align=True, max_len=2.3, fade_out=.5); put(sfx(2182), 40.05 + F, .3, align=True)
out = f'{D}/assets/audio/mix_raw.wav'; sf.write(out, mix, SR, subtype='FLOAT')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', out, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.85:level=false', '-ar', str(SR), f'{D}/assets/audio/mix.wav'], check=True)
os.remove(out); print('mix ok')
