# "The 9 AM Mystery": a 3-part Instagram story series starring Chubby. The scripts, the cast's voices (Kokoro), and a
# timeline per part (work/spec-<n>.json) that story.html renders. Shot lengths come from the dialogue.
import json, os, hashlib, soundfile as sf
from kokoro_onnx import Kokoro
D = os.path.dirname(os.path.abspath(__file__)); os.makedirs(f'{D}/vo', exist_ok=True); os.makedirs(f'{D}/work', exist_ok=True)
VOICE = {'N': ('bm_george', .95), 'amma': ('hf_alpha', 1.0), 'appa': ('hm_omega', .96), 'chubby': ('af_sky', 1.08)}
AMMA = ['bun', 'bindi', 'saree']; APPA = ['glasses', 'mustache', 'greybrow']; DET = ['detective', 'magnifier']
def amma(face='happy', arms='shy', x=800, s=.95, acc=()): return dict(id='amma', o=dict(arms=arms, face=face, acc=AMMA + list(acc)), x=x, s=s)
def appa(face='calm', arms='shy', x=290, s=.95, acc=('newspaper',), extras=()): return dict(id='appa', o=dict(arms=arms, face=face, acc=APPA + list(acc), extras=list(extras)), x=x, s=s)
def chub(face='happy', arms='shy', x=545, s=.72, acc=(), extras=()): return dict(id='chubby', o=dict(arms=arms, face=face, acc=list(acc), extras=list(extras)), x=x, s=s, front=True)
PINK, WHITE = '#EE6C8E', '#F4F2EC'
PARTS = {
 1: dict(title='The Missing Tablet', shots=[
   dict(kind='strip', pill=PINK, missing=[3, 7], text='2 tablets missing.', lines=[('N', "Two of Amma's BP tablets are missing.")]),
   dict(kind='card', kicker='the 9 am mystery', title='who took<br>amma’s tablet?', sub='part 1', lines=[('N', 'Who took them?')]),
   dict(kind='room', chars=[amma('surprised', 'hug')], focus='amma', lines=[('amma', 'I took ONE. Who took the other one?!')]),
   dict(kind='room', chars=[appa('calm')], focus='appa', lines=[('appa', 'Not me.')], beat='deadpan'),
   dict(kind='room', chars=[chub('shy', 'shy')], focus='chubby', lines=[('chubby', 'Not me!')]),
   dict(kind='room', chars=[amma('surprised', 'cheeks')], focus='amma', snap=True, lines=[('amma', 'Then WHO?!')], sfx=['scratch']),
   dict(kind='room', chars=[appa('calm'), amma('sad', 'hug'), chub('thinking', 'chin', extras=['q'])], focus='all', lines=[('N', 'Two tablets. Three suspects. One very angry Amma.')]),
   dict(kind='room', chars=[appa('wink')], focus='appa', push=True, lines=[], hold=1.6, sfx=['sting']),
   dict(kind='card', kicker='to be continued', title='part 2:<br>the investigation', sub='follow so you don’t miss it', lines=[('N', 'Part two. Tomorrow.')], end=True)]),
 2: dict(title='The Investigation', shots=[
   dict(kind='strip', pill=PINK, missing=[3, 7], text='previously...', lines=[('N', 'Previously: two tablets gone. Three suspects.')]),
   dict(kind='room', chars=[chub('happy', 'down', x=540, s=.95, acc=DET)], focus='chubby', lines=[('chubby', 'Detective Chubby. On the case!')], sfx=['pop']),
   dict(kind='spot', chars=[appa('calm', acc=('chai',), x=540, s=1.0)], focus='appa', lines=[('chubby', 'Appa. Where were you at nine?'), ('appa', 'Right here. Chai. My tablet. Then...')]),
   dict(kind='spot', chars=[appa('sleep', acc=('chai',), x=540, s=1.0, extras=['zzz'])], focus='appa', lines=[], hold=1.5),
   dict(kind='spot', chars=[amma('calm', 'shy', x=540, s=1.0)], focus='amma', lines=[('amma', 'I took mine at nine. The pink one. Like always.')]),
   dict(kind='room', chars=[chub('surprised', 'down', x=540, s=.95, acc=DET, extras=['bang'])], focus='chubby', snap=True, lines=[('chubby', 'The PINK one...')], sfx=['sting']),
   dict(kind='strip', pill=WHITE, missing=[], text="appa's tablets:<br>still full.", lines=[('chubby', "Appa's tablets are white. And still full.")]),
   dict(kind='room', chars=[appa('happy', acc=()), chub('thinking', 'down', acc=DET)], focus='appa', lines=[('chubby', 'Appa, which tablet did you take?'), ('appa', 'The pink one, of course.')]),
   dict(kind='room', chars=[amma('surprised', 'cheeks')], focus='amma', snap=True, lines=[('amma', 'The pink one is MINE!')], sfx=['scratch']),
   dict(kind='card', kicker='to be continued', title='part 3:<br>case closed', sub='tomorrow, 9 am. it could happen again.', lines=[('N', 'Tomorrow at nine... it could happen again.')], end=True)]),
 3: dict(title='Case Closed', shots=[
   dict(kind='strip', pill=PINK, missing=[3, 7], text='previously...', lines=[('N', "Appa took Amma's tablet. By mistake.")]),
   dict(kind='room', chars=[chub('happy', 'down', x=540, s=.95, acc=('detective', 'phone'))], focus='chubby', lines=[('chubby', 'This house needs a system.')]),
   dict(kind='app', img='01_today_dark', lines=[('chubby', 'Medi-track. A profile for Amma. A profile for Appa.')], hl='profiles'),
   dict(kind='card', kicker='next morning', title='9:00 am', sub='', lines=[], hold=1.4, sfx=['clock']),
   dict(kind='room', chars=[appa('surprised', acc=('phone',), extras=['bang'])], focus='appa', snap=True, ring=True, lines=[('appa', 'Hello? HELLO?')], sfx=['ring']),
   dict(kind='ring', img='07_ring', ringing=True, lines=[('chubby', "Appa, it's not a call. It's medicine time.")]),
   dict(kind='room', chars=[appa('happy', acc=('phone',)), amma('surprised', 'shy')], focus='appa', lines=[('appa', 'Lakshmi! It is for you!')]),
   dict(kind='ring', img='07_ring', tap=True, lines=[('amma', 'Telmisartan. Before food. Taken.')], sfx=['ding'], music='happy'),
   dict(kind='room', chars=[appa('happy', 'up', acc=()), chub('excited', 'up', acc=('detective',), extras=['spark']), amma('happy', 'cheeks')], focus='all', lines=[('chubby', 'Case closed!')], sfx=['pop']),
   dict(kind='end', lines=[('N', 'Medi-track. It rings like a call, for everyone at home. Link in bio.')], end=True)]),
}
k = Kokoro('/root/.cache/hyperframes/tts/models/kokoro-v1.0.onnx', '/root/.cache/hyperframes/tts/voices/voices-v1.0.bin')
def vo(who, text):
    v, sp = VOICE[who]; h = hashlib.md5(f'{who}|{text}'.encode()).hexdigest()[:10]; f = f'{D}/vo/{who}-{h}.wav'
    if not os.path.exists(f):
        a, sr = k.create(text, voice=v, speed=sp, lang='en-us'); sf.write(f, a, sr)
    i = sf.info(f); return f, i.frames / i.samplerate
for n, P in PARTS.items():
    t = 0.0; shots = []
    for sh in P['shots']:
        lt = .25 if sh['kind'] != 'strip' or n > 1 else .15; lines = []
        for who, text in sh['lines']:
            f, d = vo(who, text); lines.append(dict(who=who, text=text, vo=f, t=round(t + lt, 3), d=round(d, 3))); lt += d + .18
        dur = max(lt + (.45 if sh['lines'] else 0), sh.get('hold', 1.3))
        shots.append(dict(sh, at=round(t, 3), dur=round(dur, 3), lines=lines)); t += dur
    json.dump(dict(part=n, title=P['title'], total=round(t + .6, 3), shots=shots), open(f'{D}/work/spec-{n}.json', 'w'), indent=1)
    print('part', n, P['title'], 'total', round(t + .6, 2), 's,', len(shots), 'shots')
