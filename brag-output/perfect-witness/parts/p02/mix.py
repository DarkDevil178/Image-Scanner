# Part 2 mix: the dream (wind, snow hush, the two-note whistle), the scream through the wall, the door, the bulb, heels, the lock, the knife.
import math, os, sys, numpy as np
P = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(P, '..', '..', 'tools')); from mixlib import *
DUR = 42.4; m = Mix(DUR)
# music: Vertigo, thin under the dream, in from the wake; swells into the knife; cut at the card
mus = music()[:m.N]; tt = np.arange(len(mus)) / SR; e = np.interp(tt, [0, 7.2, 7.4, 33.3, 39.45, 39.5], [.08, .08, .15, .15, .34, 0]); m.put(mus * e[:, None], 0, 1.0, fade_in=.5)
# the dream: wind in the trees, hush; the whistle (two notes) at 4.85
m.put(wind(7.4) * .22, 0, 1.0, fade_in=.6, fade_out=.3)
m.put(whistle([1568, 1175]), 4.85, .28)
# the wake: white flash and the scream through the wall (her cry, muffled by the wall), a hit
cry = load(f'{P}/assets/vo/scream.wav')[:, 0]; cry = room(filt(cry, 200, 900), .6, .3); m.put(cry, 7.28, 1.1, fade_out=.3)
m.put(sfx(2150), 7.3 + F, .5, align=True); m.put(sfx(2132), 7.3, .07, fade_in=.5, fade_out=.3, max_len=DUR - 7.6 - 3)
# his door creaks open a finger (12.9), Nina's door (20.1), his door closes (26.35)
m.put(creak(1.0, 22, 40, 1), 12.9, .32, .3); m.put(creak(.9, 30, 60, 2), 20.1, .3, .1); m.put(creak(.55, 40, 70, 3), 26.35, .28, .3); m.put(click((2300, 3600), .03), 26.9, .4, .2)
# the bulb over 4C: buzz gated by its flicker (same function as the picture)
def hsh(i, k): x = math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - math.floor(x)
def flick(t):
    if 23.0 <= t < 23.18: return 2.2
    if t >= 23.18: return .9 + .12 * math.sin(t * 50) + (-.6 if hsh(math.floor(t * 20), 4) < .06 else 0)
    k = math.floor(t * 14); return .85 if hsh(k, 2) < .32 else .25 if hsh(k, 3) < .25 else 0
b = buzz(lambda x: flick(x + 14.0), 27.2 - 14.0) * .05; m.put(b, 14.0, 1.0, .25, fade_in=.2, fade_out=.1)
m.put(sfx(2132), 23.0, .35, .2, align=True, max_len=.5, fade_out=.3)   # the buzz that lights her face
# her heels: out of 4C (walk t*7, a step every pi/7 s), into his flat (t*8)
for k in range(4): m.put(heel(.8), 20.35 + k * math.pi / 7, .35, .3)
for k in range(5): m.put(heel(1.0), 29.5 + k * math.pi / 8, .55 - k * .02, .15 - k * .05)
# the wet knife: drips on the carpet
for k in range(3): m.put(sfx(1225), 21.75 + k * .9, .25, .2, align=True, max_len=.5)
# his glasses go on (27.6), the key turns (28.8, 29.2)
m.put(sfx(2380), 27.55, .2, -.1, align=True); m.put(click(), 28.85, .6, .3); m.put(click((2600, 4100, 6100), .08), 29.2, .5, .3)
# whip cuts
for t in [1.5, 8.5, 12.6, 17.8, 27.2, 29.7]: m.put(sfx(175 if int(t) % 2 else 1492), t - .12, .28, align=True)
# the knife rises: heartbeat + riser; it stops; the final hit on the card
m.put(sfx(498), 33.3 + F, .65, align=True, max_len=2.6, fade_out=.5); m.put(sfx(790), 34.6, .4, max_len=39.55 - 34.6, fade_out=.05)
m.put(sfx(498), 36.9, .5, align=True, max_len=2.6, fade_out=.6)
m.put(sfx(2901), 39.6 + F, .85, align=True, fade_out=.6); m.put(sfx(498), 40.2, .5, align=True, max_len=2.2, fade_out=.5); m.put(sfx(2182), 40.03 + F, .3, align=True)
vo(P, m, {'adrian': 1.0, 'elena': .95})
m.finish(f'{P}/assets/audio/mix.wav'); print('mix ok')
