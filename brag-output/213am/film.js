// "2:13 AM" film engine: window.render(t) draws frame t (seconds) of work/spec-<n>.json. Pure function of t.
// Post chain: render -> 04 SSAO (characters excluded) -> 11 UnrealBloom on HDR emissives -> 12 ACES tone map (OutputPass) -> grade, vignette, grain.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { bedroom, hallway, kitchen, porch, car } from './envs.js';
import { cardMaterial, cardDepth, canvasTex } from './lib.js';
const S = window.STORY, W = 1080, H = 1920, Q = window.QUALITY || 1;
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W * Q, H * Q, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;   // 05 soft shadows
const camera = new THREE.PerspectiveCamera(45, W / H, .03, 120);
const composer = new EffectComposer(renderer); composer.setPixelRatio(1); composer.setSize(W * Q, H * Q);
const rpass = new RenderPass(new THREE.Scene(), camera); composer.addPass(rpass);
const ssao = new SSAOPass(new THREE.Scene(), camera, W * Q / 2, H * Q / 2); ssao.kernelRadius = .18; ssao.minDistance = .0006; ssao.maxDistance = .06; composer.addPass(ssao);
const ov = ssao.overrideVisibility.bind(ssao); ssao.overrideVisibility = function () { ov(); this.scene.traverse((o) => { if (o.userData.noAO && o.visible) { o.visible = false; this._hidden = (this._hidden || []).concat(o); } }); };
const rv = ssao.restoreVisibility.bind(ssao); ssao.restoreVisibility = function () { (this._hidden || []).forEach((o) => { o.visible = true; }); this._hidden = []; rv(); };
const bloom = new UnrealBloomPass(new THREE.Vector2(W * Q / 2, H * Q / 2), .6, .55, .85); composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, seed: { value: 0 }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) }, vig: { value: .45 }, fade: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float seed; uniform vec3 lift; uniform vec3 gain; uniform float vig; uniform float fade; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + seed) * 43758.5453); }
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; c = c * gain + lift * (1.0 - c);
      float d = distance(vUv, vec2(0.5, 0.48)); c *= 1.0 - vig * smoothstep(0.32, 0.85, d);
      c += (h(vUv * 1000.0) - 0.5) * 0.035; c *= 1.0 - fade; gl_FragColor = vec4(c, 1.0); }` });
composer.addPass(grade);
// ---------------- the sets ----------------
const SETS = {}; const set = (k) => SETS[k] || (SETS[k] = { bedroom, hallN: () => hallway(false), hallM: () => hallway(true), kitchen, porch, car }[k]());
const ENVKEY = (sh) => ({ bedroom: 'bedroom', hallway: sh.morning ? 'hallM' : 'hallN', kitchen: 'kitchen', porch: 'porch', car: 'car', bathroom: 'hallM' }[sh.env] || sh.bgEnv);
const LOOK = { bedroom: { exp: 1.15, lift: [.01, .01, .02], gain: [1.0, .98, 1.0], rim: '#8fb3ff' }, hallN: { exp: 1.0, lift: [.01, .01, .025], gain: [1.02, .98, .98], rim: '#ffb070' },
  hallM: { exp: .95, lift: [.02, .02, .02], gain: [1.0, 1.0, 1.02], rim: '#ffffff' }, kitchen: { exp: 1.0, lift: [0, .01, .03], gain: [1.0, .97, .98], rim: '#ffb070' },
  porch: { exp: .85, lift: [.02, .015, .01], gain: [1.02, 1.0, .97], rim: '#fff0d8' }, car: { exp: .95, lift: [.0, .01, .035], gain: [.95, .98, 1.08], rim: '#8fb8ff' } };
// ---------------- the characters as lit cut-out cards ----------------
const imgCache = new Map();
function svgImage(svg) { if (imgCache.has(svg)) return imgCache.get(svg); const p = new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }); imgCache.set(svg, p); if (imgCache.size > 400) imgCache.delete(imgCache.keys().next().value); return p; }
const cards = {};
function card(key, w, h) {
  if (cards[key]) return cards[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cardMaterial(tex)); m.customDepthMaterial = cardDepth(tex); m.castShadow = true; m.userData.noAO = true; m.userData.canvas = c; m.userData.tex = tex;
  return (cards[key] = m);
}
async function paint(m, svg, crop = 1) { if (m.userData.svg === svg + crop) return; const im = await svgImage(svg); const c = m.userData.canvas, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); if (im) x.drawImage(im, 0, 0, im.width, im.height * crop, 0, 0, c.width, c.height); m.userData.tex.needsUpdate = true; m.userData.svg = svg + crop; }
// ---------------- timing helpers ----------------
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (x) => 1 - Math.pow(1 - cl(x), 3), inout = (x) => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a, b, k) => a + (b - a) * k, L3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), seg = (lt, a, b) => cl((lt - a) / (b - a));
function talkOf(sh, who, t) { for (const ln of sh.lines) if (ln.who === who && ln.extra !== 'sob' && t >= ln.t && t < ln.t + ln.d) { const i = Math.floor((t - ln.t) * 30); return ln.env[Math.min(ln.env.length - 1, i)] || 0; } return 0; }
const speaking = (sh, who, t) => sh.lines.some((ln) => ln.who === who && t >= ln.t - .1 && t < ln.t + ln.d + .1);
function blink(t, seed) { const p = (t * .29 + seed * .37) % 1; return p < .035 ? Math.sin(p / .035 * Math.PI) : 0; }
// ---------------- the shots: camera + cast per key ----------------
// a cast entry: { id, kind: 'body'|'head'|'hand', p:[x,y,z], h: height in m, st, rotX, yaw (null = face the camera), crop }
const CH = { claire: 1.62, ethan: 1.74, sam: 1.7 };
const SH = {
  clock: (lt, sh) => ({ cam: { p: L3([.9, .8, -1.25], [1.02, .74, -1.45], ease(lt / 2)), l: [1.32, .6, -2.0], fov: 34 }, cast: [] }),
  hand: (lt, sh, t) => { const k = ease(seg(lt, .6, 3.2)); return { cam: { p: L3([.1, 3.0, -1.45], [.1, 2.7, -1.5], ease(lt / 5)), l: [.1, .7, -1.5], up: [0, 0, -1], fov: 50 },
    cast: [{ id: 'claire', kind: 'head', p: [.45, .76, -1.92], h: .5, rotX: -Math.PI / 2, yaw: 0, st: { eyes: lt < 2.6 ? 'closed' : 'open', expr: 'worried', blink: blink(t, 1) } },
      { id: 'claire', kind: 'hand', p: [lerp(.42, -.1, k), .79, -1.55], h: .22, w: .44, rotX: -Math.PI / 2, yaw: 0, flip: true }] }; },
  walk: (lt, sh, t) => { const z = lerp(1.1, -2.5, inout(lt / sh.dur)), ph = (1.1 - z) / .62;
    return { cam: { p: [.22, 1.32, z + 2.1], l: [-.05, 1.05, z - 2.2], fov: 50 }, cast: [{ id: 'claire', kind: 'body', p: [-.05, 0, z], st: { view: 'back', walk: ph, bob: Math.abs(Math.sin(ph * Math.PI * 2)) * 6 } }] }; },
  claireStop: (lt, sh, t) => ({ cam: { p: L3([.1, 1.4, -5.0], [.08, 1.38, -4.6], ease(lt / 1.4)), l: [-.05, 1.25, -2.5], fov: 40 },
    cast: [{ id: 'claire', kind: 'body', p: [-.05, 0, -2.5], st: { view: 'front', expr: 'shocked', blink: 0, arms: lt > .5 ? 'mouth' : 'rest' } }] }),
  bedTwo: (lt, sh, t) => { const k = ease(seg(lt, 0, 1.2)); return { cam: { p: L3([0, 1.5, .8], [0, 1.45, .55], ease(lt / 5)), l: [0, .9, -1.95], fov: 50 },
    cast: [{ id: 'claire', kind: 'head', p: [.45, .86, -1.95], h: .5, rotX: -.35, yaw: 0, st: { eyes: speaking(sh, 'claire', t) || t > sh.lines[0].t ? 'open' : 'closed', expr: 'worried', talk: talkOf(sh, 'claire', t), blink: blink(t, 2) } },
      { id: 'ethan', kind: 'head', p: [lerp(-1.05, -.45, k), lerp(.7, .86, k), -1.95], h: .5, rotX: -.35, yaw: 0, st: { expr: 'neutral', talk: talkOf(sh, 'ethan', t), blink: blink(t, 3), turn: .3 } }] }; },
  glass: (lt) => ({ cam: { p: L3([-.95, .84, -1.4], [-1.08, .76, -1.62], ease(lt / 2.6)), l: [-1.32, .64, -2.05], fov: 38 }, cast: [{ id: 'ethan', kind: 'head', p: [-.45, .86, -1.95], h: .5, rotX: -.35, yaw: .6, st: { eyes: 'closed' } }] }),
  bedWake: (lt, sh, t) => { const up = ease(seg(lt, .3, 1.2)), go = seg(lt, 1.4, 2.8);
    const cast = [{ id: 'claire', kind: 'head', p: [.45, .86, -1.95], h: .5, rotX: -.35, yaw: 0, st: { eyes: 'open', expr: 'worried', blink: 0, turn: -.6 } }];
    if (lt < .4) cast.push({ id: 'ethan', kind: 'head', p: [-.45, .86, -1.95], h: .5, rotX: -.35, yaw: 0, st: { eyes: 'closed' } });
    else cast.push({ id: 'ethan', kind: 'body', p: [lerp(-.5, -2.2, inout(go)), lerp(-.8, 0, up), lerp(-1.1, -.9, inout(go))], st: { view: go > 0 ? 'side' : 'front', dir: -1, walk: go > 0 ? go * 3 : null, expr: 'neutral', eyes: 'open' } });
    return { cam: { p: L3([0, 1.42, .7], [0, 1.36, .45], ease(lt / 2.8)), l: [0, .95, -1.95], fov: 56 }, cast }; },
  window: (lt) => ({ cam: { p: L3([-.1, 1.3, -.75], [-.4, 1.35, -.65], ease(lt / 2.2)), l: [-2.19, 1.45, -.5], fov: 44 }, cast: [] }),
  ots: (lt, sh, t) => ({ cam: { p: [-1.48, 1.44, 2.08], l: [.2, 1.18, -1.3], fov: 52 },
    cast: [{ id: 'claire', kind: 'body', p: [-1.36, -.12, 1.47], st: { view: 'back' } }, { id: 'ethan', kind: 'body', p: [.38, 0, -1.12], st: { view: 'back', arms: 'phoneEar', bob: speaking(sh, 'ethan', t) ? talkOf(sh, 'ethan', t) * 3 : 0 } }] }),
  otsClose: (lt, sh, t) => ({ cam: { p: L3([-.75, 1.55, .5], [-.62, 1.55, .3], ease(lt / 4)), l: [.38, 1.42, -1.12], fov: 40 },
    cast: [{ id: 'ethan', kind: 'body', p: [.38, 0, -1.12], st: { view: 'front', turn: -.6, arms: 'phoneEar', expr: 'worried', talk: talkOf(sh, 'ethan', t), blink: blink(t, 4) } }] }),
  ethanTurn: (lt, sh, t) => { const v = lt < .9 ? 'back' : lt < 1.45 ? 'side' : 'front';
    return { cam: { p: L3([-1.15, 1.48, 1.85], [-.75, 1.5, 1.05], ease(lt / 3)), l: [.38, 1.42, -1.12], fov: 40 },
      cast: [{ id: 'ethan', kind: 'body', p: [.38, 0, -1.12], st: { view: v, dir: -1, arms: lt < 1.6 ? 'phoneEar' : 'rest', expr: 'cold', talk: talkOf(sh, 'ethan', t), blink: blink(t, 5), screen: '#20242c' } }] }; },
  stairs: (lt, sh, t) => { const k = seg(lt, 0, 2.2), i = lerp(8, -1.2, inout(k)), x = .8 + i * .26, y = Math.max(.2, .29 + i * .24), arrived = k >= 1;
    return { cam: { p: [-1.6, 1.55, 4.0], l: [1.0, 1.45, -.4], fov: 50 },
      cast: [{ id: 'claire', kind: 'body', p: [-.5, .2, 1.16], st: { view: 'side', dir: 1, outfit: 'day', expr: 'neutral', talk: talkOf(sh, 'claire', t), blink: blink(t, 7) } },
        { id: 'sam', kind: 'body', p: [arrived ? 1.0 : x, arrived ? .2 : y, arrived ? -.3 : -.7], st: { view: arrived ? 'front' : 'side', dir: -1, walk: arrived ? null : k * 5, outfit: 'day', arms: 'mug', expr: 'smile', talk: talkOf(sh, 'sam', t), blink: blink(t, 8) } }] }; },
  samClose: (lt, sh, t) => { const after = sh.lines[0].t + sh.lines[0].d - sh.at, drop = lt > after + .5, off = seg(lt, after + 1.4, sh.dur);
    return { cam: { p: L3([-.35, 1.78, 1.5], [-.25, 1.78, 1.2], ease(lt / 3)), l: [.4, 1.68, -.2], fov: 34 },
      cast: [{ id: 'sam', kind: 'body', p: [lerp(.45, 1.8, inout(off)), .2, -.2], st: { view: off > 0 ? 'side' : 'front', dir: 1, walk: off > 0 ? off * 3 : null, outfit: 'day', arms: 'mug', expr: drop ? 'cold' : 'smile', talk: talkOf(sh, 'sam', t), blink: blink(t, 9) } }] }; },
  doorPush: (lt, sh, t) => { const k = ease(seg(lt, .2, 1.4)); return { cam: { p: [.25, 1.45, -.35], l: [-1.25, 1.15, 2.2], fov: 50 }, door: -1.45 * k,
    cast: [{ id: 'ethan', kind: 'body', p: [-1.05, 0, lerp(1.0, 1.45, k)], st: { view: 'back', arms: 'push' } }] }; },
  claireWall: (lt, sh, t) => ({ cam: { p: L3([.6, 1.32, -4.15], [.45, 1.32, -4.5], ease(lt / 4)), l: [-.6, 1.3, -5.6], fov: 42 },
    cast: [{ id: 'claire', kind: 'body', p: [-.7, 0, -5.6], st: { view: 'front', arms: 'mouth', expr: 'fear', blink: blink(t, 11) } }] }),
  bathDoor: (lt, sh, t) => ({ cam: { p: L3([.25, 1.42, .3], [.2, 1.4, .05], ease(lt / 2.2)), l: [0, 1.1, -2.8], fov: 48 },
    cast: [{ id: 'claire', kind: 'body', p: [-.18, 0, -1.85], st: { view: 'front', outfit: 'day', arms: 'holdPhone', expr: 'worried', blink: blink(t, 12), screen: '#d8ecff' } }] }),
  bathDoor2: (lt, sh, t) => { const put = lt > 1.0; return { cam: { p: [-.05, 1.38, -.3], l: [.05, 1.2, -2.8], fov: 46 },
    cast: [{ id: 'claire', kind: 'body', p: [-.2, 0, -1.85], st: { view: lt > 1.6 ? 'side' : 'front', dir: 1, outfit: 'day', arms: put ? 'rest' : 'reach', expr: lt > 1.6 ? 'smile' : 'fear', blink: blink(t, 13) } }], phoneOnDresser: put }; },
  porchTwo: (lt, sh, t) => ({ cam: { p: [-.08, 1.5, 3.2], l: [-.08, 1.42, 0], fov: 46 },
    cast: [{ id: 'claire', kind: 'body', p: [-.45, .2, .2], st: { view: 'front', outfit: 'day', arms: 'palm', expr: 'worried', talk: talkOf(sh, 'claire', t), blink: blink(t, 14) } },
      { id: 'sam', kind: 'body', p: [.3, .2, -.1], st: { view: 'front', outfit: 'day', expr: speaking(sh, 'sam', t) ? 'worried' : 'cold', talk: talkOf(sh, 'sam', t), blink: lt < 2 ? 0 : blink(t, 15) } }] }),
  porchTwo2: (lt, sh, t) => ({ cam: { p: L3([-1.05, 1.62, 1.7], [-.95, 1.62, 1.5], ease(lt / 4)), l: [.4, 1.62, -.1], fov: 36 },
    cast: [{ id: 'claire', kind: 'body', p: [-.58, .2, .8], st: { view: 'back', outfit: 'day' } },
      { id: 'sam', kind: 'body', p: [.4, .2, -.1], st: { view: 'front', outfit: 'day', expr: speaking(sh, 'sam', t) ? 'sad' : 'neutral', talk: talkOf(sh, 'sam', t), blink: blink(t, 16) } }] }),
  carDial: (lt, sh, t) => ({ cam: { p: [1.2, .98, .05], l: [-.38, .72, .28], fov: 44 },
    cast: [{ id: 'claire', kind: 'body', p: [-.38, .02, .28], crop: .62, st: { view: 'front', outfit: 'day', arms: lt < 1 ? 'holdPhone' : 'phoneEar', expr: 'fear', blink: blink(t, 17), screen: '#bfe2ff' } }] }),
  carClose: (lt, sh, t) => ({ cam: { p: L3([.75, .95, .12], [.62, .94, .14], ease(lt / 5)), l: [-.38, .82, .28], fov: 46 },
    cast: [{ id: 'claire', kind: 'body', p: [-.38, .02, .28], crop: .62, st: { view: 'front', outfit: 'day', arms: 'phoneEar', expr: 'fear', blink: blink(t, 18) } }] }),
  carDrain: (lt, sh, t) => ({ cam: { p: L3([.65, .94, .16], [.52, .93, .18], ease(lt / 3.4)), l: [-.38, .84, .28], fov: 44 },
    cast: [{ id: 'claire', kind: 'body', p: [-.38, .02, .28], crop: .62, st: { view: 'front', outfit: 'day', arms: 'holdPhone', expr: lt < 1.2 ? 'shocked' : 'sad', pale: ease(seg(lt, .2, 2.6)), blink: 0, screen: '#ffffff' } }] }),
};
const BG = { phone: { calllog: 'hallM', callerid: 'car' }, palm: 'hallM' };
const BGCAM = { hallM: { p: [.1, 1.4, -.6], l: [0, 1.2, -3], fov: 48 }, car: { p: [1.0, .95, .1], l: [-.38, .8, .28], fov: 46 } };
// ---------------- overlays ----------------
const subEl = document.getElementById('sub'), endEl = document.getElementById('end'), uiEl = document.getElementById('ui'), titleEl = document.getElementById('title');
function chunks(text) { const w = text.split(' '); if (w.length <= 6) return [text]; const out = []; let cur = []; w.forEach((x, i) => { cur.push(x); const left = w.length - i - 1; if ((cur.length >= 4 && /[,.?!]$/.test(x) && left >= 2) || cur.length >= 6 && left >= 2) { out.push(cur.join(' ')); cur = []; } }); if (cur.length) out.push(cur.join(' ')); return out; }
function subtitle(sh, t) {
  for (const ln of sh.lines) { if (t < ln.t - .05 || t > ln.t + ln.d + .2) continue;
    if (ln.extra === 'sob') return '<i class="cue">(a woman sobbing)</i>';
    const cs = chunks(ln.text), k = Math.max(0, Math.min(cs.length - 1, Math.floor((t - ln.t) / ln.d * cs.length))); return (ln.extra === 'os' || ln.extra === 'phone' ? '<span class="os">' : '<span>') + cs[k] + '</span>'; }
  return '';
}
function phoneUI(kind, lt) {
  if (kind === 'calllog') { const rows = [['Today', '2:13 AM'], ['Yesterday', '2:13 AM'], ['Thursday', '2:13 AM'], ['Wednesday', '2:13 AM'], ['Tuesday', '2:13 AM'], ['Monday', '2:13 AM']];
    const scroll = ease(seg(lt, .3, 2.2)) * 120, hl = lt > 1.4;
    return `<div class="phone"><div class="ph-top"><b>Recents</b><span>All&nbsp;&nbsp;Missed</span></div><div class="ph-list" style="transform:translateY(${-scroll}px)">
      <div class="row"><div><b>Sam</b><small>mobile</small></div><em>9:12 PM</em></div>
      ${rows.map(([d, tm], i) => `<div class="row ${hl ? 'hl' : ''}" style="opacity:${cl((lt - .1 - i * .12) * 4)}"><div><b>+1 (555) 014-2213</b><small>outgoing · 4 min</small></div><em>${d}<br>${tm}</em></div>`).join('')}
      <div class="row"><div><b>Work</b><small>mobile</small></div><em>Monday</em></div></div></div>`; }
  if (kind === 'callerid') { const typed = '+1 (555) 014-2213'.slice(0, Math.round(17 * ease(seg(lt, 0, 1.2)))), spin = lt > 1.3 && lt < 3.0, found = lt >= 3.0, f = ease(seg(lt, 3.0, 3.5));
    return `<div class="phone"><div class="ph-top"><b>Caller ID</b><span>Lookup</span></div><div class="search">${typed}<i style="opacity:${lt < 1.3 ? (Math.floor(lt * 3) % 2) : 0}">|</i></div>
      ${spin ? `<div class="spin" style="transform:rotate(${lt * 400}deg)"></div><div class="muted">Searching...</div>` : ''}
      ${found ? `<div class="hit" style="opacity:${f};transform:translateY(${(1 - f) * 30}px)"><div class="av"><img src="${window.LILY}"/></div><div class="nm">Lily Carter</div><div class="muted">+1 (555) 014-2213</div></div>` : ''}</div>`; }
  return '';
}
// ---------------- render(t) ----------------
let lastEnv = null;
window.render = async function (t) {
  const sh = S.shots.find((s) => t >= s.at && t < s.at + s.dur) || S.shots[S.shots.length - 1], lt = t - sh.at;
  subEl.innerHTML = subtitle(sh, t); endEl.style.opacity = 0; uiEl.innerHTML = ''; uiEl.style.opacity = 0;
  titleEl.style.opacity = sh.sig ? cl(lt * 3) * cl((sh.dur - lt) * 3) : 0;
  if (sh.env === 'black') { const k = ease(seg(lt, .4, 1.2)); endEl.innerHTML = sh.text; endEl.style.opacity = k; endEl.style.transform = `scale(${1.04 - .04 * k})`; canvas.style.opacity = 0; return; }
  canvas.style.opacity = 1;
  const flat = sh.env === 'phone' || sh.env === 'palm', ek = flat ? (sh.env === 'phone' ? BG.phone[sh.ui] : BG.palm) : ENVKEY(sh), E = set(ek), lk = LOOK[ek];
  // clear previous cards
  Object.values(cards).forEach((m) => { if (m.parent) m.parent.remove(m); });
  const plan = flat ? { cam: BGCAM[ek], cast: [] } : SH[sh.cam](lt, sh, t);
  const c = plan.cam; camera.up.set(...(c.up || [0, 1, 0])); camera.fov = c.fov; camera.position.set(...c.p); camera.lookAt(...c.l); camera.updateProjectionMatrix();
  if (E.set && sh.clock) E.set(sh.clock.includes('>') ? (lt < .9 ? sh.clock.split('>')[0] : sh.clock.split('>')[1]) : sh.clock);
  if (E.doorPivot) E.doorPivot.rotation.y = plan.door != null ? plan.door : (sh.cam === 'ots' ? -1.0 : sh.cam === 'ethanTurn' ? -1.0 : 0);
  if (E.photo && !E.photo.map) { E.photo.map = new THREE.CanvasTexture(await svgImage(window.LILY_SVG)); E.photo.map.colorSpace = THREE.SRGBColorSpace; E.photo.needsUpdate = true; }
  if (E.phoneLight) E.phoneLight.intensity = sh.cam === 'carDrain' ? .5 : .22;
  E.update && E.update(t, sh, lt);
  // the cast
  const jobs = plan.cast.map(async (a, i) => {
    const C = window.CHARS; let svg, w, h, cw, chh;
    if (a.kind === 'body') { svg = C.sprite(a.id, a.st); h = CH[a.id] * (a.crop || 1); w = CH[a.id] * 400 / 900; cw = 800; chh = Math.round(1800 * (a.crop || 1)); }
    else if (a.kind === 'head') { svg = C.headSprite(a.id, a.st); h = a.h; w = a.h * 400 / 420; cw = 800; chh = 840; }
    else { svg = C.handSprite(); h = a.h; w = a.w; cw = 600; chh = 300; }
    const m = card(`${a.id}-${a.kind}-${i}-${chh}`, cw, chh); await paint(m, svg, a.crop || 1);
    m.scale.set(w, h, 1); m.rotation.set(0, 0, 0, 'YXZ'); m.rotation.order = 'YXZ';
    const yaw = a.yaw != null ? a.yaw : Math.atan2(camera.position.x - a.p[0], camera.position.z - a.p[2]);
    m.rotation.y = yaw; m.rotation.x = a.rotX || 0; if (a.flip) m.scale.x *= -1;
    if (a.kind === 'body') m.position.set(a.p[0], a.p[1] + h / 2 - (a.crop ? 0 : CH[a.id] * 10 / 900), a.p[2]); else m.position.set(...a.p);
    m.material.userData.rim.value.set(lk.rim); m.material.emissiveIntensity = ek === 'porch' || ek === 'hallM' ? .28 : ek === 'car' ? .38 : .5;
    E.scene.add(m);
  });
  await Promise.all(jobs);
  if (E.dresserPhone === undefined && ek === 'hallM') { E.dresserPhone = new THREE.Mesh(new THREE.BoxGeometry(.075, .008, .15), new THREE.MeshStandardMaterial({ color: '#1d2027', roughness: .3 })); E.dresserPhone.position.set(-.6, .805, -2.1); E.dresserPhone.castShadow = true; E.scene.add(E.dresserPhone); }
  if (E.dresserPhone) E.dresserPhone.visible = sh.cam === 'bathDoor2' && !!plan.phoneOnDresser;
  renderer.toneMappingExposure = lk.exp; grade.uniforms.lift.value.set(...lk.lift); grade.uniforms.gain.value.set(...lk.gain); grade.uniforms.seed.value = (t * 30) % 97;
  const nx = S.shots[S.shots.indexOf(sh) + 1]; grade.uniforms.fade.value = nx && nx.env === 'black' ? cl(1 - (sh.at + sh.dur - t) / .3) : 0;
  rpass.scene = E.scene; ssao.scene = E.scene;
  composer.render();
  canvas.style.filter = flat ? 'blur(18px) brightness(.55)' : 'none';
  if (flat) { uiEl.style.opacity = 1; uiEl.innerHTML = sh.env === 'phone' ? phoneUI(sh.ui, lt) : `<div class="palm">${window.CHARS.palmSprite(ease(seg(lt, .2, 2.0)))}</div>`; }
  lastEnv = ek;
};
window.ready = true;
