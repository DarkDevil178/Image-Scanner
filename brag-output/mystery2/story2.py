# "The 9 AM Mystery" (Dad, Mom, Son): 2D cartoon cut-outs in photographed rooms. The scripts with blocking (positions,
# poses over time, camera), the cast's voices (Kokoro), and a mouth envelope per line (30 fps) so the mouths move with
# the voice. Writes work/spec-<n>.json for scene.html.
import json, os, hashlib, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
D = os.path.dirname(os.path.abspath(__file__)); os.makedirs(f'{D}/vo', exist_ok=True); os.makedirs(f'{D}/work', exist_ok=True)
VOICE = {'N': ('bm_george', .95), 'mom': ('hf_alpha', 1.0), 'dad': ('hm_omega', .96), 'son': ('am_puck', 1.06)}
PINK, WHITE = '#EE6C8E', '#F4F2EC'
# backgrounds (1242 x 2208 world; the view shows 1080 x 1920 of it at zoom 1)
ROOM_L, ROOM_R, SOFA, TABLE = 'room_v25', 'room_v62', 'sofa_v', 'table_v'
def C(id, x, y, s=1.0, **k): return dict(id=id, x=x, y=y, s=s, **k)
# Armchair framing: Dad sits in the armchair (hip at y 1420), Mom and Son stand on the rug.
P = {
 1: dict(title='The Missing Tablet', shots=[
   dict(kind='strip', pill=PINK, missing=[3, 7], text='2 tablets missing.', lines=[('N', "Two of Mom's BP tablets are missing.")]),
   dict(kind='card', kicker='the 9 am mystery', title='who took<br>mom’s tablet?', sub='part 1', lines=[('N', 'Who took them?')]),
   dict(kind='world', bg=ROOM_L, cam=dict(z=1.55, x=880, y=1520), cam2=dict(z=1.68, x=880, y=1490),
        chars=[C('mom', 880, 2050, 1.2, arms='hips', expr='angry', turn=-.2)], lines=[('mom', 'I took ONE. Who took the other one?!')]),
   dict(kind='world', bg=SOFA, cam=dict(z=1.25, x=621, y=1250),
        chars=[C('dad', 600, 1620, 1.25, legs='sit', arms='newspaper', prop='newspaper', expr='neutral', keys=[[1.2, dict(paperDown=.45, expr='smug')]])], lines=[('dad', 'Not me.')], hold=1.9, beat='deadpan'),
   dict(kind='world', bg=ROOM_R, cam=dict(z=1.55, x=560, y=1540),
        chars=[C('son', 560, 2050, 1.2, arms='phoneOut', prop='phone', expr='neutral', keys=[[.25, dict(arms='shrug', prop='none', expr='happy')]])], lines=[('son', 'Not me!')]),
   dict(kind='world', bg=ROOM_L, cam=dict(z=2.5, x=880, y=1334), snap=True,
        chars=[C('mom', 880, 2050, 1.2, arms='hips', expr='surprised', keys=[[.2, dict(expr='angry')]])], lines=[('mom', 'Then WHO?!')], sfx=['scratch']),
   dict(kind='world', bg=ROOM_L, cam=dict(z=1.0, x=621, y=1104), cam2=dict(z=1.06, x=621, y=1104),
        chars=[C('dad', 330, 1560, .92, legs='sit', arms='newspaper', prop='newspaper', paperDown=.3, expr='neutral'), C('mom', 760, 2020, 1.05, arms='hips', expr='angry', turn=-.3), C('son', 1030, 2050, .98, arms='shrug', expr='worried', turn=-.5)],
        lines=[('N', 'Two tablets. Three suspects. One very angry Mom.')]),
   dict(kind='world', bg=SOFA, cam=dict(z=1.5, x=600, y=1150), cam2=dict(z=2.1, x=600, y=990),
        chars=[C('dad', 600, 1620, 1.25, legs='sit', arms='newspaper', prop='newspaper', expr='neutral', keys=[[.2, dict(paperDown=1.1)], [.9, dict(expr='smug', turn=.35)]])], lines=[], hold=2.0, sfx=['sting']),
   dict(kind='card', kicker='to be continued', title='part 2:<br>the investigation', sub='follow so you don’t miss it', lines=[('N', 'Part two. Tomorrow.')], end=True)]),
 2: dict(title='The Investigation', shots=[
   dict(kind='strip', pill=PINK, missing=[3, 7], text='previously...', lines=[('N', 'Previously: two tablets gone. Three suspects.')]),
   dict(kind='world', bg=ROOM_R, cam=dict(z=1.55, x=560, y=1540),
        chars=[C('son', 560, 2050, 1.2, arms='rest', expr='happy', cap=0, keys=[[.5, dict(cap=1, expr='detective')], [.9, dict(arms='magnify', prop='magnifier')]])], lines=[('son', 'Detective mode. On the case!')], sfx=['pop']),
   dict(kind='world', bg=SOFA, night=True, cam=dict(z=1.3, x=621, y=1250),
        chars=[C('dad', 640, 1620, 1.2, legs='sit', arms='cup', prop='cup', expr='neutral', turn=-.3)], ots='son',
        lines=[('son', 'Dad. Where were you at nine?'), ('dad', 'Right here. Chai. My tablet. Then...')]),
   dict(kind='world', bg=SOFA, night=True, cam=dict(z=1.3, x=621, y=1250), cam2=dict(z=1.45, x=640, y=1150),
        chars=[C('dad', 640, 1620, 1.2, legs='sit', arms='cup', prop='cup', expr='sleepy', tilt=14)], ots='son', zzz=True, lines=[], hold=1.7),
   dict(kind='world', bg=SOFA, night=True, cam=dict(z=1.35, x=621, y=1550),
        chars=[C('mom', 640, 2080, 1.2, arms='rest', expr='neutral')], lines=[('mom', 'I took mine at nine. The pink one. Like always.')]),
   dict(kind='world', bg=ROOM_R, cam=dict(z=2.5, x=560, y=1360), snap=True,
        chars=[C('son', 560, 2050, 1.2, arms='magnify', prop='magnifier', expr='detective', cap=1)], lines=[('son', 'The PINK one...')], sfx=['sting']),
   dict(kind='strip', pill=WHITE, missing=[], text="dad's tablets:<br>still full.", lines=[('son', "Dad's tablets are white. And still full.")]),
   dict(kind='world', bg=ROOM_L, cam=dict(z=1.35, x=520, y=1450),
        chars=[C('dad', 330, 1560, .92, legs='sit', arms='sitRest', expr='neutral', turn=.4), C('son', 760, 2030, 1.05, arms='magnify', prop='magnifier', expr='detective', cap=1, turn=-.5)],
        lines=[('son', 'Dad, which tablet did you take?'), ('dad', 'The pink one, of course.')], keysby={'dad': [[2.4, dict(expr='smug')]]}),
   dict(kind='world', bg=ROOM_L, cam=dict(z=2.5, x=880, y=1334), snap=True,
        chars=[C('mom', 880, 2050, 1.2, arms='point', expr='surprised', keys=[[.3, dict(expr='angry')]])], lines=[('mom', 'The pink one is MINE!')], sfx=['scratch']),
   dict(kind='card', kicker='to be continued', title='part 3:<br>case closed', sub='tomorrow, 9 am. it could happen again.', lines=[('N', 'Tomorrow at nine... it could happen again.')], end=True)]),
 3: dict(title='Case Closed', shots=[
   dict(kind='strip', pill=PINK, missing=[3, 7], text='previously...', lines=[('N', "Dad took Mom's tablet. By mistake.")]),
   dict(kind='world', bg=ROOM_R, cam=dict(z=1.55, x=560, y=1540),
        chars=[C('son', 560, 2050, 1.2, arms='phoneOut', prop='phone', expr='detective', cap=1)], lines=[('son', 'This house needs a system.')]),
   dict(kind='app', img='01_today_dark', lines=[('son', 'Medi-track. A profile for Mom. A profile for Dad.')]),
   dict(kind='world', bg=ROOM_R, morning=True, cam=dict(z=1.0, x=621, y=1104), cam2=dict(z=1.08, x=640, y=1104), caption='next morning · 9:00 am',
        chars=[C('dad', 300, 2050, 1.0, legs='walk', arms='phoneOut', prop='phone', expr='happy', walkTo=620)], lines=[], hold=2.0, sfx=['clock']),
   dict(kind='world', bg=ROOM_R, morning=True, cam=dict(z=1.6, x=620, y=1530), ring=True,
        chars=[C('dad', 620, 2050, 1.15, arms='phoneOut', prop='phone', phoneRing=True, expr='surprised', keys=[[.5, dict(arms='phoneEar', prop='phoneEar')]])], lines=[('dad', 'Hello? HELLO?')], sfx=['ring']),
   dict(kind='ring', img='07_ring', ringing=True, lines=[('son', "Dad, it's not a call. It's medicine time.")]),
   dict(kind='world', bg=ROOM_R, morning=True, cam=dict(z=1.3, x=621, y=1500),
        chars=[C('dad', 400, 2050, 1.1, arms='phoneOut', prop='phone', expr='happy', turn=.4), C('mom', 860, 2060, 1.1, arms='rest', expr='surprised', turn=-.4, keys=[[1.2, dict(expr='happy')]])], lines=[('dad', 'Lakshmi! It is for you!')]),
   dict(kind='ring', img='07_ring', tap=True, lines=[('mom', 'Telmisartan. Before food. Taken.')], sfx=['ding'], music='happy'),
   dict(kind='world', bg=ROOM_R, morning=True, cam=dict(z=1.0, x=621, y=1104), cam2=dict(z=1.05, x=621, y=1104),
        chars=[C('dad', 280, 2040, .98, arms='cheer', expr='happy'), C('mom', 620, 2060, 1.0, arms='rest', expr='happy'), C('son', 960, 2060, .98, arms='cheer', expr='happy', cap=1, keys=[[.5, dict(cap=0)]], jump=True)],
        lines=[('son', 'Case closed!')], sfx=['pop']),
   dict(kind='end', lines=[('N', 'Medi-track. It rings like a call, for everyone at home. Link in bio.')], end=True)]),
}
k = Kokoro('/root/.cache/hyperframes/tts/models/kokoro-v1.0.onnx', '/root/.cache/hyperframes/tts/voices/voices-v1.0.bin')
def vo(who, text):
    v, sp = VOICE[who]; h = hashlib.md5(f'{who}|{text}'.encode()).hexdigest()[:10]; f = f'{D}/vo/{who}-{h}.wav'
    if not os.path.exists(f):
        a, sr = k.create(text, voice=v, speed=sp, lang='en-us'); sf.write(f, a, sr)
    a, sr = sf.read(f); a = a if a.ndim == 1 else a.mean(1); n = int(sr / 30)
    env = [float(np.sqrt(np.mean(a[i:i + n] ** 2))) for i in range(0, len(a), n)]; m = max(env) or 1
    env = [round(min(1, (e / m) ** .7 * 1.15), 3) for e in env]
    return f, len(a) / sr, env
for n, part in P.items():
    t = 0.0; shots = []
    for sh in part['shots']:
        lt = .25; lines = []
        for who, text in sh['lines']:
            f, d, env = vo(who, text); lines.append(dict(who=who, text=text, vo=f, t=round(t + lt, 3), d=round(d, 3), env=env)); lt += d + .18
        dur = max(lt + (.45 if sh['lines'] else 0), sh.get('hold', 1.3))
        shots.append(dict(sh, at=round(t, 3), dur=round(dur, 3), lines=lines)); t += dur
    json.dump(dict(part=n, title=part['title'], total=round(t + .6, 3), shots=shots), open(f'{D}/work/spec-{n}.json', 'w'))
    print('part', n, part['title'], round(t + .6, 2), 's,', len(shots), 'shots')
