# Medi-track reel sound: the original phonk beat (its last hit on the freeze frame, 27.69 s), the quick-explainer voice
# (Kokoro af_heart) levelled to -16 dB RMS with the beat ducking under it, and the picked effects on their picture cues:
# record scratch, impact hit, notification ding, whoosh; plus the phone ring when the alarm fires (it is the product).
import subprocess, numpy as np, soundfile as sf
R = '/home/user/Image-Scanner/brag-output/reel003'; J = '/home/user/Image-Scanner/brag-output/journey'; R2 = '/home/user/Image-Scanner/brag-output/reel002'
KIT = '/home/user/Image-Scanner/brag-output/film/wardrobe/audio/kit'
SR, TOTAL = 48000, 30.0
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
N = int(TOTAL * SR)
mus = load(f'{R}/audio/music/medi_phonk_original.wav')[:N]; mus = np.pad(mus, ((0, N - len(mus)), (0, 0)))
VO = [('M1', .15), ('M2', 2.3), ('M3', 4.95), ('M4', 7.55), ('M5', 13.1), ('M6', 16.75), ('M7', 20.5), ('M8', 24.25), ('M9', 26.0)]
voice = np.zeros((N, 2), np.float32); vm = np.zeros(N, np.float32)
for v, t in VO:
    x = load(f'{R}/vo/{v}.wav'); x *= 10 ** ((-16 - rms_db(x[np.abs(x[:, 0]) > .01])) / 20); s = int(t * SR); m = min(len(x), N - s); voice[s:s + m] += x[:m]; vm[s:s + m] = 1
w = int(.2 * SR); k = np.convolve(vm, np.ones(w) / w, 'same'); duck = 10 ** ((-9 * np.clip(k * 1.5, 0, 1)) / 20)
bed = mus * 10 ** (-3 / 20) * duck[:, None]
SFX = {'scratch': f'{R}/audio/sfx/m703.wav', 'scratch2': f'{R}/audio/sfx/m702.wav', 'ring': f'{R}/audio/sfx/m1354.wav', 'ding': f'{R2}/audio/sfx/m2867.wav',
       'whoosh': f'{J}/audio/sfx/m1464.wav', 'hit': f'{KIT}/real-hit_1.wav', 'tap': f'{KIT}/real-click_1.wav', 'glitch': f'{R2}/audio/sfx/m1031.wav'}
CUES = [('scratch', 0.0, .7), ('hit', .58, .7), ('glitch', 1.8, .35),
        ('ding', 2.45, .45), ('ding', 3.35, .4), ('ding', 4.25, .45), ('ding', 5.15, .4), ('hit', 5.95, .35),
        ('whoosh', 7.3, .5), ('tap', 9.1, .5), ('tap', 10.7, .5), ('whoosh', 12.85, .5), ('hit', 14.2, .4), ('hit', 15.2, .4),
        ('whoosh', 16.55, .45), ('glitch', 16.7, .3), ('tap', 17.7, .5), ('hit', 18.46, .7), ('ring', 18.46, .5, 1.8),
        ('whoosh', 20.25, .5), ('ring', 20.4, .28, 3.2), ('whoosh', 21.6, .4), ('scratch2', 22.0, .35), ('hit', 24.25, .45),
        ('whoosh', 25.7, .45), ('tap', 26.9, .5), ('ding', 27.0, .45), ('hit', 27.69, .8)]
fx = np.zeros((N, 2), np.float32)
for e in CUES:
    kind, t, gain = e[:3]; x = load(SFX[kind])
    if len(e) > 3: L = int(e[3] * SR); x = x[:L].copy(); f = min(len(x), int(.25 * SR)); x[-f:] *= np.linspace(1, 0, f)[:, None]
    x = x / (np.max(np.abs(x)) + 1e-9) * gain * .55; s = int(t * SR); m = min(len(x), N - s); fx[s:s + m] += x[:m]
g = int(.5 * SR); out = bed + voice + fx; out[-g:] *= np.linspace(1, 0, g)[:, None]
sf.write(f'{R}/work/mix-raw.wav', out, SR); print('raw written')
