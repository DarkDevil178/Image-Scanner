# "The 9 AM Mystery" v3 (Dad, Mom, Son; casual openings, a fuller mystery): 2D cartoon cut-outs in photographed rooms. The scripts with blocking (positions,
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

# ---- framings (world coords of the photographed rooms) ----
SON_CAM = dict(z=1.55, x=560, y=1540); SON_CLOSE = dict(z=2.4, x=560, y=1370)
MOM_CAM = dict(z=1.55, x=880, y=1520); MOM_CLOSE = dict(z=2.5, x=880, y=1334)
DAD_SOFA = dict(z=1.25, x=621, y=1250); DAD_CLOSE = dict(z=2.0, x=600, y=1010)
def son(**k): return C('son', 560, 2050, 1.2, **{**dict(expr='happy', cap=0), **k})
def mom(**k): return C('mom', 880, 2050, 1.2, **{**dict(arms='hips', expr='angry'), **k})
def dad_sofa(**k): return C('dad', 600, 1620, 1.25, **{**dict(legs='sit', arms='newspaper', prop='newspaper', expr='neutral'), **k})
WIDE = lambda **k: [C('dad', 330, 1560, .92, legs='sit', arms='newspaper', prop='newspaper', paperDown=.3, expr='neutral'), C('mom', 760, 2020, 1.05, arms='hips', expr='angry', turn=-.3), C('son', 1030, 2050, .98, arms='shrug', expr='worried', turn=-.5, cap=k.get('cap', 0))]
P = {
 1: dict(title='The Missing Tablet', shots=[
   dict(kind='world', bg=ROOM_R, cam=SON_CAM, handheld=True, chars=[son(arms='rest', keys=[[1.4, dict(arms='shrug')]])],
        lines=[('son', 'So... my house is about to become a crime scene.'), ('son', 'Let me explain.')]),
   dict(kind='world', bg=ROOM_L, cam=dict(z=1.0, x=621, y=1104), cam2=dict(z=1.08, x=621, y=1104), caption='this morning · 9:00 am', chars=[C('mom', 760, 2020, 1.05, arms='rest', expr='neutral')], lines=[], hold=1.6, sfx=['clock']),
   dict(kind='strip', pill=PINK, missing=[3, 7], text='ten... no. eight?', lines=[('mom', 'Ten... nine... eight? EIGHT?')], sfx=['sting']),
   dict(kind='world', bg=ROOM_L, cam=MOM_CAM, cam2=dict(z=1.68, x=880, y=1490), chars=[mom(turn=-.2)], lines=[('mom', 'I took ONE this morning. So who took the other one?')]),
   dict(kind='world', bg=SOFA, cam=DAD_SOFA, beat='deadpan', chars=[dad_sofa()], lines=[('dad', 'Not me.')], hold=1.8),
   dict(kind='world', bg=ROOM_R, cam=SON_CLOSE, handheld=True, chars=[son(expr='smug', turn=.3)], lines=[('son', "He didn't even lower the newspaper.")]),
   dict(kind='world', bg=ROOM_R, cam=SON_CAM, chars=[son(arms='shrug', expr='worried')], lines=[('son', "Not me either! I don't even know where you keep them.")]),
   dict(kind='world', bg=ROOM_L, cam=MOM_CAM, chars=[mom(arms='point', expr='angry')], lines=[('mom', "Top shelf. Right next to your father's.")]),
   dict(kind='world', bg=ROOM_R, cam=SON_CLOSE, handheld=True, chars=[son(expr='detective', turn=.4)], lines=[('son', "...right next to Dad's.")], sfx=['sting']),
   dict(kind='world', bg=ROOM_L, cam=MOM_CLOSE, snap=True, chars=[mom(expr='surprised', keys=[[.2, dict(expr='angry')]])], lines=[('mom', 'Then WHO?!')], sfx=['scratch']),
   dict(kind='world', bg=ROOM_L, cam=dict(z=1.0, x=621, y=1104), cam2=dict(z=1.06, x=621, y=1104), chars=WIDE(), lines=[('N', 'Two tablets. One shelf. Three suspects.')]),
   dict(kind='world', bg=ROOM_R, cam=SON_CLOSE, handheld=True, chars=[son(expr='worried', turn=.2)], lines=[('son', 'Thing is... Dad was up at nine. Alone. With the strips.')]),
   dict(kind='world', bg=SOFA, cam=dict(z=1.5, x=600, y=1150), cam2=DAD_CLOSE, chars=[dad_sofa(keys=[[.2, dict(paperDown=1.1)], [.9, dict(expr='smug', turn=.35)]])], lines=[], hold=2.0, sfx=['sting']),
   dict(kind='card', kicker='to be continued', title='part 2:<br>the investigation', sub='follow so you don’t miss it', lines=[('N', 'Who took the tablet? Part two, tomorrow.')], end=True)]),
 2: dict(title='The Investigation', shots=[
   dict(kind='world', bg=ROOM_R, cam=SON_CAM, handheld=True, chars=[son(arms='rest', expr='happy', keys=[[2.2, dict(cap=1, expr='detective')], [2.6, dict(arms='magnify', prop='magnifier')]])],
        lines=[('son', "Okay. Update. I am now a detective. Don't ask."), ('son', 'Detective mode.')], sfx=['pop']),
   dict(kind='world', bg=SOFA, night=True, cam=dict(z=1.3, x=621, y=1250), ots='son', chars=[C('dad', 640, 1620, 1.2, legs='sit', arms='cup', prop='cup', expr='neutral', turn=-.3)],
        lines=[('son', 'Suspect number one. Dad. Where were you at nine?'), ('dad', 'Right here. Chai. Newspaper. My tablet. Then...')]),
   dict(kind='world', bg=SOFA, night=True, cam=dict(z=1.3, x=621, y=1250), cam2=dict(z=1.45, x=640, y=1150), ots='son', zzz=True, chars=[C('dad', 640, 1620, 1.2, legs='sit', arms='cup', prop='cup', expr='sleepy', tilt=14)], lines=[], hold=1.6),
   dict(kind='world', bg=ROOM_R, cam=SON_CLOSE, handheld=True, chars=[son(expr='worried', cap=1, turn=.3)], lines=[('son', 'He fell asleep. In his own interrogation.')]),
   dict(kind='world', bg=SOFA, night=True, cam=dict(z=1.35, x=621, y=1550), chars=[C('mom', 640, 2080, 1.2, arms='rest', expr='neutral')],
        lines=[('mom', 'I took mine at nine. The pink one. Like always.'), ('son', "And Dad's?"), ('mom', 'White ones. Same shelf.')]),
   dict(kind='world', bg=ROOM_R, cam=dict(z=2.5, x=560, y=1360), snap=True, chars=[son(arms='magnify', prop='magnifier', expr='detective', cap=1)], lines=[('son', 'Same... shelf.')], sfx=['sting']),
   dict(kind='strip', pill=WHITE, missing=[], text="dad's strip:<br>still full.", lines=[('son', "Dad's strip. Ten white tablets. Still full.")]),
   dict(kind='world', bg=ROOM_L, cam=dict(z=1.35, x=520, y=1450), chars=[C('dad', 330, 1560, .92, legs='sit', arms='sitRest', expr='neutral', turn=.4), C('son', 760, 2030, 1.05, arms='magnify', prop='magnifier', expr='detective', cap=1, turn=-.5)],
        lines=[('son', 'Dad. Which tablet did you take this morning?'), ('dad', "The pink one, obviously. It's my favourite colour.")], keysby={'dad': [[2.6, dict(expr='happy')]]}),
   dict(kind='world', bg=ROOM_L, cam=MOM_CLOSE, snap=True, chars=[mom(arms='point', expr='surprised', keys=[[.3, dict(expr='angry')]])], lines=[('mom', 'The pink one is MINE!')], sfx=['scratch']),
   dict(kind='world', bg=ROOM_R, cam=SON_CLOSE, handheld=True, chars=[son(expr='worried', cap=1)], lines=[('son', "So Dad skipped HIS tablet... and took Mom's.")]),
   dict(kind='card', kicker='to be continued', title='part 3:<br>case closed', sub='tomorrow, 9 am. it could happen again.', lines=[('N', 'And tomorrow at nine... it could happen again.')], end=True)]),
 3: dict(title='Case Closed', shots=[
   dict(kind='world', bg=ROOM_R, cam=SON_CAM, handheld=True, chars=[son(arms='rest', expr='happy', cap=1)],
        lines=[('son', 'Guys. We solved it.'), ('son', "Dad took Mom's tablet. And his own? Zero.")]),
   dict(kind='world', bg=SOFA, cam=DAD_SOFA, chars=[dad_sofa(arms='shrug', prop='none', expr='worried')], lines=[('dad', 'In my defence... the pink one looked nicer.')]),
   dict(kind='world', bg=ROOM_L, cam=MOM_CLOSE, chars=[mom(expr='angry')], lines=[], hold=1.1, sfx=['sting']),
   dict(kind='world', bg=ROOM_R, cam=SON_CAM, chars=[son(arms='phoneOut', prop='phone', expr='detective', cap=1)], lines=[('son', 'So I fixed it. Properly.')]),
   dict(kind='app', img='01_today_dark', labels=True, lines=[('son', 'Medi-track. One phone. A profile for Mom, and one for Dad.')]),
   dict(kind='app', img='03_medicines', lines=[('son', 'Every tablet, under the right person.')]),
   dict(kind='world', bg=ROOM_R, morning=True, cam=dict(z=1.0, x=621, y=1104), cam2=dict(z=1.08, x=640, y=1104), caption='next morning · 9:00 am', chars=[C('dad', 300, 2050, 1.0, legs='walk', arms='phoneOut', prop='phone', expr='happy', walkTo=620)], lines=[], hold=2.0, sfx=['clock']),
   dict(kind='world', bg=ROOM_R, morning=True, cam=dict(z=1.6, x=620, y=1530), ring=True, chars=[C('dad', 620, 2050, 1.15, arms='phoneOut', prop='phone', phoneRing=True, expr='surprised', keys=[[.5, dict(arms='phoneEar', prop='phoneEar')]])], lines=[('dad', 'Hello? HELLO? Who is this?')], sfx=['ring']),
   dict(kind='ring', img='07_ring', ringing=True, lines=[('son', "Dad, it's not a call. It's medicine time. It keeps ringing till someone answers.")]),
   dict(kind='world', bg=ROOM_R, morning=True, cam=dict(z=1.3, x=621, y=1500), chars=[C('dad', 400, 2050, 1.1, arms='phoneOut', prop='phone', expr='happy', turn=.4), C('mom', 860, 2060, 1.1, arms='rest', expr='surprised', turn=-.4, keys=[[1.6, dict(expr='happy')]])],
        lines=[('dad', "Time for Lakshmi's medicines... Lakshmi! It's for you!")]),
   dict(kind='ring', img='07_ring', tap=True, lines=[('mom', 'Telmisartan. Before food. Taken.')], sfx=['ding'], music='happy'),
   dict(kind='world', bg=ROOM_R, morning=True, cam=dict(z=1.0, x=621, y=1104), cam2=dict(z=1.05, x=621, y=1104),
        chars=[C('dad', 280, 2040, .98, arms='rest', expr='happy'), C('mom', 620, 2060, 1.0, arms='rest', expr='happy'), C('son', 960, 2060, .98, arms='cheer', expr='happy', cap=1, keys=[[.5, dict(cap=0)]], jump=True)],
        lines=[('son', 'Case closed!')], sfx=['pop']),
   dict(kind='world', bg=ROOM_R, morning=True, cam=dict(z=1.3, x=500, y=1500), chars=[C('dad', 400, 2050, 1.1, arms='shrug', expr='smug', turn=.4), C('mom', 860, 2060, 1.1, arms='hips', expr='angry', turn=-.4)],
        lines=[('dad', '...so can I have the pink one?'), ('mom', 'NO.')]),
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
    json.dump(dict(part=n, title=part['title'], total=round(t + .6, 3), shots=shots), open(f'{D}/work/spec3-{n}.json', 'w'))
    print('part', n, part['title'], round(t + .6, 2), 's,', len(shots), 'shots')
