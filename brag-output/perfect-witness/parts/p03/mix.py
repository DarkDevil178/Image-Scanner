# Part 3 mix: the blade (held breath), the flashback (shouting, sirens), the dance, three knocks, the door, the glass, the fox, 4C's lock.
import math, os, sys, numpy as np
P = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(P, '..', '..', 'tools')); from mixlib import *
DUR = 42.4; m = Mix(DUR)
mus = music()[:m.N]; tt = np.arange(len(mus)) / SR
e = np.interp(tt, [0, 6, 6.1, 13.9, 14.0, 17.2, 17.25, 19.5, 33, 39.45, 39.5], [.1, .1, .16, .16, .06, .06, 0, .14, .16, .3, 0]); m.put(mus * e[:, None], 0, 1.0, fade_in=.3)
# 0-6: the blade at his eye, a heartbeat; the kiss
m.put(sfx(498), 0.05, .55, align=True, max_len=2.6, fade_out=.5); m.put(sfx(498), 2.6, .45, align=True, max_len=2.3, fade_out=.5); m.put(sfx(2380), 4.9, .18, align=True)
# 6-14: the flashback: whoosh in, Caleb's muffled shouting, a siren wash, the tape
m.put(sfx(2919), 5.9, .45, align=True); m.put(room(filt(load(f'{P}/assets/vo/shout.wav')[:, 0], 250, 2500), .5, .3), 6.15, .35, .25)
t = np.arange(int(8 * SR)) / SR; siren = np.sin(2 * np.pi * np.cumsum(700 + 250 * np.sin(2 * np.pi * .5 * t)) / SR) * .6; m.put(room(filt(siren * np.minimum(1, t / 1.5) * np.minimum(1, (8 - t) / 1), 300, 1800), .9, .5), 6.0, .06, -.3)
m.put(sfx(1530), 7.6, .35, .3, align=True)
# 14: TWO YEARS LATER: the flash, the dance (music carries), three slow knocks
m.put(sfx(2919), 13.9, .5, align=True)
for k in (17.25, 17.75, 18.25): m.put(sfx(2182), k + F, .75, .3, align=True, max_len=.5)
# the door opens (19.3): latch + creak; the corridor hum outside
m.put(click((2200, 3400), .03), 19.3, .45, .3); m.put(creak(.7, 30, 55, 4), 19.35, .25, .3); m.put(sfx(2132), 19.4, .06, .3, fade_in=.4, max_len=20, fade_out=.5)
# the glass: drops 24.9, shatters 25.2 (a bright noise burst with ringing shards), a whoosh hit
n = int(.9 * SR); tt2 = np.arange(n) / SR; sh = filt(rng.standard_normal(n), 2500, None) * env(n, .0005, .09)
for f in (3900, 5200, 6800, 8400, 9700): sh += np.sin(2 * np.pi * f * tt2 + f) * env(n, .001, .25 * 3000 / f) * .12
m.put(room(sh, .6, .3), 25.2 + F, .8, -.1); m.put(sfx(2150), 25.2 + F, .3, align=True)
# the collar falls open (27.5); the keys close in his hand (29.4): a soft jingle from two clicks
m.put(sfx(2380), 27.45, .25, .1, align=True); m.put(click((4200, 6100, 7900), .06), 29.3, .3, -.2); m.put(click((3800, 5600, 7300), .05), 29.42, .25, -.2)
# three steps across the hall, the key in 4C, the lock turns, the door swings
for k in range(3): m.put(heel(.45), 33.2 + k * math.pi / 8, .35, .3)
m.put(click((2800, 4300, 6300), .06), 35.0, .5, .4); m.put(click((2600, 4100), .09), 35.5, .45, .4); m.put(creak(.8, 25, 45, 5), 35.8, .25, .4)
for t0 in [7.6, 11.2, 17.2, 19.6, 28.7, 33.1]: m.put(sfx(175 if int(t0) % 2 else 1492), t0 - .12, .26, align=True)
m.put(sfx(790), 36.5, .35, max_len=39.55 - 36.5, fade_out=.05)
m.put(sfx(2901), 39.6 + F, .85, align=True, fade_out=.6); m.put(sfx(498), 40.2, .5, align=True, max_len=2.2, fade_out=.5); m.put(sfx(2182), 40.03 + F, .3, align=True)
vo(P, m, {'adrian': 1.0, 'elena': .95, 'caleb': 1.0})
m.finish(f'{P}/assets/audio/mix.wav'); print('mix ok')
