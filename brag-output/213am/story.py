# "2:13 AM" Parts 1 and 2: the timed script (from the user's 10-part script), the cast's voices (Kokoro), a mouth
# envelope per line, and work/spec-<n>.json for film.html. Shot lengths come from the dialogue and from held beats.
import json, os, hashlib, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
D = os.path.dirname(os.path.abspath(__file__)); os.makedirs(f'{D}/vo', exist_ok=True); os.makedirs(f'{D}/work', exist_ok=True)
VOICE = {'claire': ('af_bella', .98), 'ethan': ('am_michael', .95), 'sam': ('am_fenrir', .97), 'lily': ('af_nicole', .9), 'vo': ('af_bella', .94)}
# line: (who, text, extra)  extra: 'whisper' (quieter, closer), 'phone' (band-passed), 'os' (off screen)
P = {
 1: dict(title='The Whisper', shots=[
   dict(env='bedroom', cam='clock', clock='2:13', lines=[], hold=1.6, sfx=['tick'], sig=True),
   dict(env='bedroom', cam='hand', lines=[('vo', 'My husband leaves our bed every night... at two thirteen.')], hold=4.6),
   dict(env='hallway', cam='walk', claire='walk', lines=[('ethan', "Don't cry. I love you.", 'whisper')], hold=6.0, lead=3.0, sfx=['creak@1.2']),
   dict(env='hallway', cam='claireStop', claire='stop', lines=[], hold=1.4, sfx=['sting']),
   dict(env='bedroom', cam='bedTwo', beat='slideIn', lines=[('claire', 'Where were you?'), ('ethan', 'Just getting water. Go back to sleep.')], lead=1.2),
   dict(env='bedroom', cam='glass', lines=[], hold=2.6, sfx=['sting']),
   dict(env='porch', cam='stairs', beat='samDown', lines=[('sam', "Couldn't sleep, Claire?"), ('claire', 'How did you know?')], lead=1.6),
   dict(env='porch', cam='samClose', lines=[('sam', 'You look tired.')], lead=.8, hold=3.2, beat='smileDrop'),
   dict(env='bedroom', cam='clock', clock='2:12>2:13', lines=[], hold=1.8, sfx=['tick']),
   dict(env='bedroom', cam='bedWake', beat='ethanLeaves', lines=[], hold=2.8),
   dict(env='bedroom', cam='window', beat='samLit', lines=[], hold=2.2),
   dict(env='kitchen', cam='ots', beat='call', lines=[('lily', '(sob)', 'sob'), ('ethan', "I'm doing everything you asked. Just give me time.")], lead=.8, gaps=[0, .4]),
   dict(env='kitchen', cam='otsClose', lines=[('ethan', 'No. Claire must never know about you.')], lead=1.4, hold=4.0),
   dict(env='kitchen', cam='ethanTurn', beat='turn', lines=[('ethan', '...Claire?')], lead=1.6, hold=3.4, sfx=['creak@0.2']),
   dict(env='black', lines=[('lily', '(sob)', 'sob')], hold=3.8, text='Who is she?<br><span>Part 2 tomorrow.</span>', end=True)]),
 2: dict(title='The Number', shots=[
   dict(env='bedroom', cam='clock', clock='2:13', lines=[], hold=1.4, sfx=['tick'], sig=True),
   dict(env='kitchen', cam='doorPush', beat='doorPush', lines=[], hold=3.0, sfx=['door']),
   dict(env='hallway', cam='claireWall', lines=[('vo', 'He almost caught me. But I had already caught him.')], lead=.6, hold=4.4),
   dict(env='bathroom', cam='bathDoor', lines=[], hold=2.2, sfx=['shower']),
   dict(env='phone', ui='calllog', lines=[], hold=3.2),
   dict(env='palm', lines=[], hold=2.6),
   dict(env='bathroom', cam='bathDoor2', beat='putBack', lines=[('ethan', 'Claire? Have you seen my phone?', 'os')], lead=.4, hold=3.6),
   dict(env='porch', cam='porchTwo', beat='showPalm', lines=[('claire', "I'm going to ask him tonight."), ('sam', "Don't. Find out who she is first.")], lead=1.4),
   dict(env='porch', cam='porchTwo2', lines=[('claire', "You're his best friend. Why help me?"), ('sam', 'Because you deserve the truth.')], lead=.4),
   dict(env='car', cam='carDial', beat='dial', lines=[], hold=4.6, sfx=['ring@1.0', 'ring@2.4', 'ring@3.8']),
   dict(env='car', cam='carClose', lines=[('lily', '...Ethan?', 'phone'), ('lily', 'Ethan, is she asleep?', 'phone')], lead=.5, gaps=[0, 1.6], hold=5.4),
   dict(env='phone', ui='callerid', lines=[('vo', 'I knew that name.')], lead=2.6, hold=6.0),
   dict(env='car', cam='carDrain', beat='drain', lines=[('vo', 'I wore black to her funeral.')], lead=.4, hold=3.4, sfx=['sting']),
   dict(env='black', lines=[], hold=3.4, text='She died 3 years ago.<br><span>Part 3 tomorrow.</span>', end=True)]),
}
k = Kokoro('/root/.cache/kokoro/kokoro-v1.0.onnx', '/root/.cache/kokoro/voices-v1.0.bin')
def vo(who, text):
    if text == '(sob)': return f'{D}/audio/sfx/m464.wav', 3.35, [.5] * 100
    v, sp = VOICE[who]; h = hashlib.md5(f'{who}|{text}'.encode()).hexdigest()[:10]; f = f'{D}/vo/{who}-{h}.wav'
    if not os.path.exists(f):
        a, sr = k.create(text, voice=v, speed=sp, lang='en-us'); sf.write(f, a, sr)
    a, sr = sf.read(f); a = a if a.ndim == 1 else a.mean(1); n = int(sr / 30)
    env = [float(np.sqrt(np.mean(a[i:i + n] ** 2))) for i in range(0, len(a), n)]; m = max(env) or 1
    return f, len(a) / sr, [round(min(1, (e / m) ** .7 * 1.15), 3) for e in env]
for n, part in P.items():
    t = 0.0; shots = []
    for sh in part['shots']:
        lt = sh.get('lead', .3); lines = []
        for i, ln in enumerate(sh['lines']):
            who, text = ln[0], ln[1]; extra = ln[2] if len(ln) > 2 else ''
            lt += (sh.get('gaps') or [0] * 9)[i]
            f, d, env = vo(who, text); lines.append(dict(who=who, text=text, extra=extra, vo=f, t=round(t + lt, 3), d=round(d, 3), env=env)); lt += d + .25
        dur = max(lt + (.35 if sh['lines'] else 0), sh.get('hold', 1.2))
        shots.append(dict(sh, at=round(t, 3), dur=round(dur, 3), lines=lines)); t += dur
    json.dump(dict(part=n, title=part['title'], total=round(t, 3), shots=shots), open(f'{D}/work/spec-{n}.json', 'w'))
    print('part', n, part['title'], round(t, 2), 's,', len(shots), 'shots')
