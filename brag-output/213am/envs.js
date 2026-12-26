// The sets of "2:13 AM", built in three.js: every surface from procedural textures (noise -> normal + roughness maps),
// lit by real sources with soft shadows; moonlight and doorway spill as volumetric shafts; caustics from the glass of water
// and the shower; a planar reflection on the hallway and kitchen floors; translucent lampshade and curtains; bloom-ready emissives.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { TEX, pbr, addRim, translucent, shaft, caustics, box, rbox, canvasTex, fbm } from './lib.js';
const C = (h) => new THREE.Color(h);
function room(scene, w, d, h, floorTex, wallTex, o = {}) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), pbr(floorTex, o.floor || {})); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wm = pbr(wallTex, o.wall || {});
  const mk = (W, H, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wm); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); return m; };
  const walls = { back: mk(w, h, 0, h / 2, -d / 2, 0), left: mk(d, h, -w / 2, h / 2, 0, Math.PI / 2), right: mk(d, h, w / 2, h / 2, 0, -Math.PI / 2), front: mk(w, h, 0, h / 2, d / 2, Math.PI) };
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), pbr(TEX.plaster([200, 200, 204]))); ceil.rotation.x = Math.PI / 2; ceil.position.y = h; scene.add(ceil);
  const base = pbr(TEX.plaster([230, 230, 232]), { roughness: .6 });
  [[w, 0, -d / 2 + .01, 0], [w, 0, d / 2 - .01, 0], [d, -w / 2 + .01, 0, Math.PI / 2], [d, w / 2 - .01, 0, Math.PI / 2]].forEach(([L, x, z, r]) => { const b = box(L, .1, .02, base, x, .05, z); b.rotation.y = r; scene.add(b); });
  return { floor, walls };
}
function shadowLight(l, size = 1024, near = .1, far = 20, r = 6) { l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.radius = r; l.shadow.bias = -.0004; l.shadow.normalBias = .02; if (l.shadow.camera.near !== undefined) { l.shadow.camera.near = near; l.shadow.camera.far = far; } return l; }
function shaftMesh(scene, from, to, w0, w1, color, op) {   // a quad frustum from an opening to where the light lands
  const g = new THREE.BufferGeometry(), a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), dir = b.clone().sub(a), side = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
  const up = dir.clone().cross(side).normalize(), P = [];
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([s, t]) => P.push(a.clone().addScaledVector(side, s * w0 / 2).addScaledVector(up, t * w0 / 2)));
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([s, t]) => P.push(b.clone().addScaledVector(side, s * w1 / 2).addScaledVector(up, t * w1 / 2)));
  const pos = [], uv = []; const quad = (i, j, k, l, u0, u1) => { [[i, u0, 0], [j, u1, 0], [k, u1, 1], [i, u0, 0], [k, u1, 1], [l, u0, 1]].forEach(([n, u, v]) => { pos.push(P[n].x, P[n].y, P[n].z); uv.push(u, v); }); };
  quad(0, 1, 5, 4, 0, 1); quad(1, 2, 6, 5, 0, 1); quad(2, 3, 7, 6, 0, 1); quad(3, 0, 4, 7, 0, 1);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, shaft(color, op)); scene.add(m); return m;
}
function reflectFloor(scene, w, d, y, tint, opacity) {   // 07 planar reflection, blended over the floor
  const r = new Reflector(new THREE.PlaneGeometry(w, d), { textureWidth: 540, textureHeight: 960, color: C(tint), clipBias: .003 });
  r.rotation.x = -Math.PI / 2; r.position.y = y; r.material.transparent = true;
  r.material.onBeforeCompile = () => {};
  r.material.fragmentShader = r.material.fragmentShader.replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );', `gl_FragColor = vec4( blendOverlay( base.rgb, color ), ${opacity.toFixed(2)} );`);
  scene.add(r); return r;
}
function windowView(w, h, night, samLit) {   // what is outside a window: sky, the house across, Sam's window
  return canvasTex(512, 512, (x, W, H) => {
    const g = x.createLinearGradient(0, 0, 0, H); if (night) { g.addColorStop(0, '#16233f'); g.addColorStop(1, '#3a4c70'); } else { g.addColorStop(0, '#9fc4e8'); g.addColorStop(1, '#f2e6cf'); }
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (night) for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,255,255,${.2 + .5 * ((i * 37) % 10) / 10})`; x.fillRect((i * 97) % W, (i * 53) % (H * .4), 1.5, 1.5); }
    x.fillStyle = night ? '#0a0f1a' : '#7d8794'; x.fillRect(W * .1, H * .38, W * .8, H * .7); x.beginPath(); x.moveTo(W * .05, H * .4); x.lineTo(W * .5, H * .2); x.lineTo(W * .95, H * .4); x.fill();
    [[.22, .52], [.62, .52], [.22, .74], [.62, .74]].forEach(([u, v], i) => { const lit = samLit && i === 1; x.fillStyle = lit ? '#ffcf7a' : (night ? '#1a2234' : '#c9d6e2'); x.fillRect(W * u, H * v, W * .16, H * .13); });
  });
}
function rainMat() {   // rain on glass: moving procedural streaks
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float t; varying vec2 vUv; float h(float n){ return fract(sin(n)*43758.5453); }
      void main(){ float a = 0.0; for (int i = 0; i < 3; i++) { float s = float(i)+1.0; vec2 uv = vUv*vec2(26.0*s, 3.0); float col = floor(uv.x); float sp = 0.4 + h(col*7.0+s)*0.8;
        float y = fract(uv.y*0.33 + t*sp*0.6 + h(col)*3.0); float w = abs(fract(uv.x)-0.5); a += smoothstep(0.06,0.0,w) * smoothstep(0.0,0.12,y) * smoothstep(0.5,0.12,y) * 0.5; }
        float drops = step(0.985, h(floor(vUv.x*90.0)*13.0 + floor(vUv.y*120.0)*7.0)); gl_FragColor = vec4(vec3(0.75,0.82,0.95), clamp(a*0.22 + drops*0.3, 0.0, 0.35)); }` });
}
function clockTex(str) { return canvasTex(512, 200, (x, W, H) => { x.fillStyle = '#060606'; x.fillRect(0, 0, W, H); x.font = '700 150px "Share Tech Mono", monospace'; x.fillStyle = '#ff2a2a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#ff2a2a'; x.shadowBlur = 18; x.fillText(str, W / 2, H / 2 + 6); }); }
// ---------------- BEDROOM (night) ----------------
export function bedroom() {
  const s = new THREE.Scene(); s.background = C('#05070c'); s.fog = new THREE.FogExp2('#10141f', .045);
  const R = room(s, 4.4, 4.8, 2.7, TEX.wood([3, 3], [110, 80, 58]), TEX.plaster([150, 146, 140]));
  s.add(new THREE.HemisphereLight('#56607a', '#1a120c', .5));
  // window on the left wall, the house across, rain
  const win = new THREE.Group(); win.position.set(-2.19, 1.5, -.5); win.rotation.y = Math.PI / 2; s.add(win);
  const view = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.4), new THREE.MeshBasicMaterial({ map: windowView(1.3, 1.4, true, false), fog: false })); view.position.z = .012; win.add(view);
  const viewLit = new THREE.Mesh(new THREE.PlaneGeometry(.2, .17), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc870').multiplyScalar(4), fog: false })); viewLit.position.set(.26, -.13, .016); viewLit.visible = false; win.add(viewLit);
  const rain = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.4), rainMat()); rain.position.z = .022; win.add(rain);
  const frameM = pbr(TEX.plaster([220, 220, 222]), { roughness: .5 }); [[1.42, .08, 0, .74], [1.42, .08, 0, -.74], [.08, 1.5, -.69, 0], [.08, 1.5, .69, 0], [1.42, .05, 0, 0]].forEach(([w, h, x, y]) => win.add(box(w, h, .08, frameM, x, y, 0)));
  const curtM = translucent('#7d8fb0', { transmission: .45 }); [-.95, .95].forEach((x) => { const c = new THREE.Mesh(new THREE.PlaneGeometry(.55, 2.1, 12, 1), curtM); const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 22) * .04); c.geometry.computeVertexNormals(); c.position.set(x, .05, .1); c.castShadow = true; win.add(c); });
  const moon = shadowLight(new THREE.DirectionalLight('#a8b8ff', 1.5), 1024, .5, 12, 5); moon.position.set(-5, 4.2, -.2); moon.target.position.set(.2, .5, -1.2); s.add(moon, moon.target);
  moon.shadow.camera.left = -3; moon.shadow.camera.right = 3; moon.shadow.camera.top = 3; moon.shadow.camera.bottom = -3;
  const sh1 = shaftMesh(s, [-2.15, 1.55, -.5], [.1, .62, -1.1], 1.2, 2.2, '#8fa8ff', .16);
  // the bed
  const wood = pbr(TEX.wood([1, 1], [74, 52, 38]), { roughness: .5 });
  s.add(box(2.0, 1.1, .08, wood, 0, .55, -2.36));   // headboard
  s.add(box(1.96, .28, 2.2, wood, 0, .22, -1.25));
  const mat = rbox(1.86, .22, 2.1, .06, pbr(TEX.fabric([230, 232, 238]))); mat.position.set(0, .47, -1.25); s.add(mat);
  const duv = rbox(1.9, .14, 1.6, .07, pbr(TEX.fabric([120, 140, 178], [5, 5]))); duv.position.set(0, .63, -.92); s.add(duv);
  { const g = new THREE.PlaneGeometry(1.98, 1.66, 90, 80); g.rotateX(-Math.PI / 2); const p = g.attributes.position;   // 01 noise -> folds in the duvet
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), edge = Math.max(Math.abs(x) / .99, Math.abs(z) / .83);
      const fold = fbm(x * 2.2 + 3, z * 2.6, 4, 5) * .09 + Math.sin(x * 9 + z * 3) * .008, droop = edge > .94 ? (edge - .94) / .06 * -.12 : 0;
      p.setY(i, fold + droop + (x < 0 && z < -.3 ? -.03 : 0)); }
    g.computeVertexNormals(); const cover = new THREE.Mesh(g, pbr(TEX.fabric([126, 146, 186], [6, 6]), { side: THREE.DoubleSide })); cover.position.set(0, .66, -.92); cover.castShadow = cover.receiveShadow = true; s.add(cover); }
  const pill = pbr(TEX.fabric([238, 240, 244], [3, 3])); const pL = rbox(.66, .14, .42, .07, pill), pR = rbox(.66, .14, .42, .07, pill); pL.position.set(-.45, .66, -2.0); pR.position.set(.45, .66, -2.0); s.add(pL, pR);
  // nightstands, the clock (Claire's side), the glass of water (Ethan's side)
  [-1.32, 1.32].forEach((x) => { s.add(box(.55, .55, .45, wood, x, .275, -2.1)); s.add(box(.5, .02, .03, pbr(TEX.plaster([180, 160, 120]), { metalness: .8, roughness: .3 }), x, .4, -1.87)); });
  const clockBody = rbox(.28, .1, .1, .02, new THREE.MeshStandardMaterial({ color: '#16161a', roughness: .35 })); clockBody.position.set(1.32, .6, -2.05); s.add(clockBody);
  const clockFace = new THREE.Mesh(new THREE.PlaneGeometry(.24, .085), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: clockTex('2:13'), emissiveIntensity: 2.4 })); clockFace.position.set(1.32, .6, -1.998); s.add(clockFace);
  const clockGlow = new THREE.PointLight('#ff3020', .25, 1.2, 2); clockGlow.position.set(1.32, .62, -1.9); s.add(clockGlow);
  // 11 emissive + 06 translucent: a small lamp with a glowing shade, dimmed for the night
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(.09, .14, .18, 24, 1, true), translucent('#f2d3a0', { transmission: .6, emissive: C('#ffb060'), emissiveIntensity: .12 })); shade.position.set(1.42, .78, -2.27); s.add(shade);
  s.add(box(.03, .2, .03, wood, 1.42, .64, -2.27)); const lampL = new THREE.PointLight('#ffb368', .35, 2.4, 2); lampL.position.set(1.42, .76, -2.27); s.add(lampL);
  const glassM = new THREE.MeshStandardMaterial({ color: '#dfe8ff', roughness: .05, metalness: .1, transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.04, .034, .13, 48, 1, true), addRim(glassM, '#d8e6ff', 2.2, 1.6)); glass.position.set(-1.32, .62, -2.05); s.add(glass);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(.037, .032, .11, 48), addRim(new THREE.MeshStandardMaterial({ color: '#9cc4ff', roughness: .02, transparent: true, opacity: .45, depthWrite: false }), '#cfe4ff', 1.6, 1.0)); water.position.set(-1.32, .607, -2.05); s.add(water);
  const caus = new THREE.Mesh(new THREE.PlaneGeometry(.3, .3), caustics('#a9cfff', .8)); caus.rotation.x = -Math.PI / 2; caus.position.set(-1.3, .553, -2.02); s.add(caus);
  // a door to the hall (right wall)
  s.add(box(.06, 2.1, 1.0, pbr(TEX.wood([1, 2], [150, 120, 90]), { roughness: .5 }), 2.17, 1.05, 1.1));
  const st = { t: 0 };
  return { scene: s, anchors: { clairePillow: [.45, .76, -1.98], ethanPillow: [-.45, .76, -1.98], sheet: [0, .705, -1.2], glass: [-1.32, .62, -2.05], clock: [1.32, .6, -2.0], door: [2.0, 0, 1.1] },
    set(str) { clockFace.material.emissiveMap = clockTex(str); clockFace.material.needsUpdate = true; },
    update(t, sh) { rain.material.uniforms.t.value = t; sh1.material.uniforms.t.value = t; caus.material.uniforms.t.value = t; viewLit.visible = !!(sh && (sh.beat === 'ethanLeaves' || sh.beat === 'samLit')); } };
}
// ---------------- HALLWAY (night / morning, with the bathroom door) ----------------
export function hallway(morning = false) {
  const s = new THREE.Scene(); s.background = C('#05070c'); s.fog = new THREE.FogExp2(morning ? '#cfd6df' : '#0b0f1a', morning ? .03 : .09);
  room(s, 1.8, 9, 2.6, TEX.wood([1, 5], [120, 86, 60]), TEX.plaster(morning ? [178, 172, 162] : [110, 112, 122], [1, 4]), { floor: { roughness: .55 } });
  s.children.forEach((m) => { if (m.isMesh) m.position.z -= 2; });
  s.add(new THREE.HemisphereLight(morning ? '#e8eef8' : '#2c3554', morning ? '#6d5a44' : '#0c0806', morning ? .7 : .28));
  reflectFloor(s, 1.8, 9, .002, morning ? '#9a9a9a' : '#777777', morning ? .22 : .3).position.z = -2;
  // doors along the hall
  const doorM = pbr(TEX.wood([1, 2], [160, 128, 96]), { roughness: .45 });
  [[-0.89, -0.2], [0.89, -3.0], [-0.89, -4.4]].forEach(([x, z]) => { const d = box(.05, 2.05, .9, doorM, x, 1.025, z); s.add(d); s.add(box(.04, .04, .1, pbr(TEX.plaster([200, 190, 150]), { metalness: .9, roughness: .25 }), x * .96, 1.0, z + .35)); });
  // Lily's framed photo on the left wall
  const frame = new THREE.Group(); frame.position.set(-.885, 1.5, -1.7); frame.rotation.y = Math.PI / 2; s.add(frame);
  frame.add(box(.5, .62, .04, pbr(TEX.wood([1, 1], [40, 30, 24]), { roughness: .4 })));
  const photoM = new THREE.MeshStandardMaterial({ roughness: .25 }); const photo = new THREE.Mesh(new THREE.PlaneGeometry(.4, .5), photoM); photo.position.z = .022; frame.add(photo);
  // the kitchen doorway at the end: warm spill, a volumetric shaft along the floor
  const spill = shadowLight(new THREE.SpotLight('#ffb070', morning ? 0 : 9, 9, .55, .6, 1.6), 1024, .2, 10, 6); spill.position.set(0, 1.9, -6.6); spill.target.position.set(0, 0, -2.5); s.add(spill, spill.target);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ff9a50', emissiveIntensity: morning ? .2 : 1.4 })); door.position.set(0, 1.05, -6.48); s.add(door);
  const sh = shaftMesh(s, [0, 1.3, -6.45], [0, .2, -3.0], 1.0, 1.6, '#ffae66', morning ? 0 : .12);
  const night = new THREE.PointLight('#5f7bd6', morning ? 0 : .6, 6, 2); night.position.set(0, 2.3, .8); s.add(night);
  let bath = null, steam = [];
  if (morning) {   // the bathroom door (right wall at z -3): a frosted panel lit from inside, steam leaking, caustic light on the floor
    const sun = shadowLight(new THREE.DirectionalLight('#fff1dc', 1.4), 1024, .5, 14, 4); sun.position.set(-3, 5, 2); sun.target.position.set(0, 0, -2); s.add(sun, sun.target);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(.42, 1.2), new THREE.MeshStandardMaterial({ color: '#dfe9f2', roughness: .9, emissive: '#bfe0ff', emissiveIntensity: .9 })); panel.position.set(.86, 1.25, -3.0); panel.rotation.y = -Math.PI / 2; s.add(panel);
    const bl = new THREE.PointLight('#cfe6ff', 2.4, 4, 2); bl.position.set(.6, 1.2, -3.0); s.add(bl);
    const cz = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), caustics('#cde9ff', .7)); cz.rotation.x = -Math.PI / 2; cz.position.set(.45, .004, -3.0); s.add(cz); steam.push(cz);
    const smM = new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (x, W, H) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }), transparent: true, depthWrite: false });
    for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.6, .6), smM); p.userData.i = i; s.add(p); steam.push(p); }
    s.add(box(.45, .8, 1.0, pbr(TEX.wood([1, 1], [96, 70, 52]), { roughness: .5 }), -.66, .4, -2.2));   // a dresser opposite the bathroom
    bath = { panel, bl };
  }
  return { scene: s, photo: photoM, anchors: { photo: [-.885, 1.5, -1.7], end: [0, 0, -6.3], dresser: [-.66, .8, -2.2], bath: [.86, 0, -3.0] },
    update(t, shot, lt) { sh.material.uniforms.t.value = t; s.traverse((o) => { if (o.material && o.material.uniforms && o.material.uniforms.t) o.material.uniforms.t.value = t; });
      steam.forEach((p) => { if (p.userData.i === undefined) return; const i = p.userData.i, k = ((t * .12 + i / 14) % 1); p.position.set(.75 - k * .6 + Math.sin(i * 2.1 + t * .3) * .1, .2 + k * 2.1, -3.0 + Math.sin(i * 1.3) * .35); p.material.opacity = .28 * Math.sin(k * Math.PI); p.lookAt(p.position.x - 1, p.position.y, p.position.z + .6); }); } };
}
// ---------------- KITCHEN (night) ----------------
export function kitchen() {
  const s = new THREE.Scene(); s.background = C('#04060a'); s.fog = new THREE.FogExp2('#0a0d16', .07);
  room(s, 4.2, 4.4, 2.6, TEX.tiles([3, 3], [64, 66, 72], [50, 52, 58]), TEX.plaster([112, 118, 112]), { floor: { roughness: .35 } });
  reflectFloor(s, 4.2, 4.4, .002, '#6a6a6a', .32);
  s.add(new THREE.HemisphereLight('#2a3350', '#0b0806', .3));
  const cab = pbr(TEX.wood([1, 1], [70, 86, 80]), { roughness: .55 }), top = new THREE.MeshPhysicalMaterial({ ...TEX.plaster([200, 200, 196]), roughness: .25, clearcoat: .6 });
  s.add(box(3.4, .86, .62, cab, -.2, .43, -1.88)); s.add(box(3.5, .05, .66, top, -.2, .885, -1.88)); s.add(box(3.4, .7, .36, cab, -.2, 1.95, -2.02));
  // a strip of warm LED under the upper cabinets: emissive, bloomed
  const strip = new THREE.Mesh(new THREE.BoxGeometry(3.2, .015, .02), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb066', emissiveIntensity: 3 })); strip.position.set(-.2, 1.59, -1.86); s.add(strip);
  [-1.4, -.2, 1.0].forEach((x) => { const l = new THREE.PointLight('#ffae66', 1.1, 2.6, 2); l.position.set(x, 1.5, -1.7); s.add(l); });
  // the window over the sink, the house across in the dark
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .9), new THREE.MeshBasicMaterial({ map: windowView(1, 1, true, false) })); win.position.set(.4, 1.55, -2.19); s.add(win);
  const rain = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .9), rainMat()); rain.position.set(.4, 1.55, -2.18); s.add(rain);
  // the fridge with a chrome handle (Fresnel rim)
  s.add(rbox(.8, 1.9, .7, .04, addRim(new THREE.MeshStandardMaterial({ color: '#c9cdd2', roughness: .3, metalness: .4 }), '#9fb8ff', 3, .35))).children;
  s.children[s.children.length - 1].position.set(1.65, .95, -1.75);
  // the table and two chairs
  const tw = pbr(TEX.wood([1, 1], [128, 96, 68]), { roughness: .45 }); s.add(box(1.2, .05, .8, tw, -.6, .75, .3)); [[-1.1, -.1], [-.1, -.1], [-1.1, .7], [-.1, .7]].forEach(([x, z]) => s.add(box(.05, .73, .05, tw, x, .37, z)));
  // the door to the hall (front wall), hinged: the scene swings it
  const doorPivot = new THREE.Group(); doorPivot.position.set(-1.7, 0, 2.18); s.add(doorPivot);
  const doorM = pbr(TEX.wood([1, 2], [150, 118, 88]), { roughness: .45 }); const door = box(.9, 2.05, .05, doorM, .45, 1.025, 0); doorPivot.add(door);
  // the moon through the window
  const moon = shadowLight(new THREE.DirectionalLight('#7f98ff', .9), 1024, .5, 12, 5); moon.position.set(1, 4, -6); moon.target.position.set(0, 0, 0); s.add(moon, moon.target);
  const sh = shaftMesh(s, [.4, 1.55, -2.15], [.0, .1, .2], .9, 1.8, '#8ea6ff', .1);
  return { scene: s, doorPivot, anchors: { counter: [.2, 0, -1.3], door: [-1.25, 0, 1.6] },
    update(t) { rain.material.uniforms.t.value = t; sh.material.uniforms.t.value = t; } };
}
// ---------------- PORCH (morning): Sam's outside stairs ----------------
export function porch() {
  const s = new THREE.Scene(); s.background = C('#bcd3e8'); s.fog = new THREE.FogExp2('#dfe6ec', .045);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: canvasTex(16, 256, (x, W, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7fa9d6'); g.addColorStop(.5, '#cfe0ee'); g.addColorStop(1, '#f4e6cf'); x.fillStyle = g; x.fillRect(0, 0, W, H); }) })); s.add(sky);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), pbr(procTexGrass())); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
  const deck = pbr(TEX.wood([2, 4], [140, 104, 72]), { roughness: .6 }); s.add(box(6, .2, 2.6, deck, 0, .1, .2));
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(10, 6.2), pbr(TEX.siding([3, 8]))); wall.position.set(0, 3.1, -1.1); wall.receiveShadow = true; s.add(wall);
  s.add(box(1.0, 2.1, .06, pbr(TEX.wood([1, 2], [90, 60, 44]), { roughness: .4 }), -1.0, 1.25, -1.06));
  const winM = new THREE.MeshStandardMaterial({ color: '#2a3442', roughness: .05, metalness: .6 }); s.add(box(1.0, 1.0, .05, winM, -2.6, 1.6, -1.06)); s.add(box(1.0, .9, .05, winM, -1.2, 4.2, -1.06));
  // the outside stairs to Sam's flat (rising to the right)
  const stepM = pbr(TEX.wood([1, 1], [120, 90, 64]), { roughness: .55 });
  for (let i = 0; i < 12; i++) s.add(box(1.0, .06, .32, stepM, .8 + i * .26, .26 + i * .24, -.7));
  s.add(box(1.2, .1, 1.0, stepM, 4.2, 3.1, -.7));
  const railM = new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: .4, metalness: .6 }); for (let i = 0; i < 12; i += 2) s.add(box(.04, 1.0, .04, railM, .8 + i * .26, .76 + i * .24, -.22));
  const rail = box(3.6, .05, .05, railM, 2.25, 2.1, -.22); rail.rotation.z = Math.atan2(.24, .26); s.add(rail);
  // planters, a tree, the morning sun with soft long shadows and a haze shaft
  [[-2.4, .7], [2.6, 1.1]].forEach(([x, z]) => { s.add(box(.5, .5, .5, pbr(TEX.plaster([150, 90, 70])), x, .45, z)); const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 2), pbr(TEX.fabric([70, 110, 60], [2, 2]))); b.position.set(x, 1.0, z); b.castShadow = true; s.add(b); });
  [[-6, -6], [6, -8], [-9, -12]].forEach(([x, z]) => { const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 2), pbr(TEX.fabric([60, 96, 56], [3, 3]))); tr.position.set(x, 3.2, z); tr.castShadow = true; s.add(tr); s.add(box(.3, 2, .3, pbr(TEX.wood([1, 1], [70, 50, 36])), x, 1, z)); });
  s.add(new THREE.HemisphereLight('#cfe3ff', '#7a6a4f', .9));
  const sun = shadowLight(new THREE.DirectionalLight('#ffe2b8', 2.6), 2048, .5, 40, 4); sun.position.set(7, 6, 6); sun.target.position.set(0, 0, -1); s.add(sun, sun.target);
  sun.shadow.camera.left = -8; sun.shadow.camera.right = 8; sun.shadow.camera.top = 8; sun.shadow.camera.bottom = -8;
  const sh = shaftMesh(s, [6, 5, 5], [.5, .4, -.5], 2.0, 3.4, '#ffe6c0', .07);
  return { scene: s, anchors: { stairTop: [4.0, 3.15, -.7], stairBottom: [.6, .2, -.55], claire: [-.7, .2, .4] }, update(t) { sh.material.uniforms.t.value = t; } };
}
function procTexGrass() { return TEX.fabric([96, 126, 72], [40, 40]); }
// ---------------- CAR (parked, rain, streetlights) ----------------
export function car() {
  const s = new THREE.Scene(); s.background = C('#05070c'); s.fog = new THREE.FogExp2('#0d1322', .05);
  s.add(new THREE.HemisphereLight('#26324f', '#0a0806', .35));
  // outside: a wet street, streetlights (bloom), a few lit windows
  const road = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#1a1c22', roughness: .18, metalness: .1 })); road.rotation.x = -Math.PI / 2; road.position.y = -1.1; s.add(road);
  for (let i = 0; i < 8; i++) { const z = -6 - i * 6, x = i % 2 ? 4 : -4; const lamp = new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 8), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffc070', emissiveIntensity: 6 })); lamp.position.set(x, 3.4, z); s.add(lamp);
    const pl = new THREE.PointLight('#ffb060', 6, 12, 2); pl.position.set(x, 3.2, z); s.add(pl); s.add(box(.08, 4.4, .08, new THREE.MeshStandardMaterial({ color: '#222' }), x, 1.1, z)); }
  for (let i = 0; i < 14; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.8, .6), new THREE.MeshStandardMaterial({ color: '#000', emissive: i % 3 ? '#ffcf8a' : '#8fb2ff', emissiveIntensity: 1.6 })); w.position.set((i % 2 ? 1 : -1) * (8 + (i % 3)), 1.5 + (i % 4) * 1.6, -10 - i * 3); w.rotation.y = (i % 2 ? -1 : 1) * Math.PI / 2; s.add(w); }
  // the cabin: dashboard, wheel, seats, pillars
  const dash = rbox(2.0, .5, .9, .1, pbr(TEX.leather([34, 34, 38]), { roughness: .55 })); dash.position.set(0, .05, -1.05); s.add(dash);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(.2, .025, 12, 40), addRim(new THREE.MeshStandardMaterial({ color: '#1a1a1d', roughness: .4 }), '#8fb2ff', 2.5, .6)); wheel.position.set(-.38, .42, -.62); wheel.rotation.x = -.55; s.add(wheel);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(.3, .08), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#6fe0ff', emissiveIntensity: 2.2 })); glow.position.set(-.38, .32, -.6); glow.rotation.x = -.6; s.add(glow);
  const seat = pbr(TEX.leather([46, 40, 38])); s.add(rbox(.6, .9, .25, .08, seat).translateX(-.38).translateY(.2).translateZ(.45)); s.add(rbox(.6, .9, .25, .08, seat).translateX(.42).translateY(.2).translateZ(.45));
  [-1, 1].forEach((sd) => { const p = box(.08, 1.2, .08, new THREE.MeshStandardMaterial({ color: '#141418' }), sd * .95, .9, -.85); p.rotation.x = -.5; s.add(p); });
  s.add(box(2.1, .06, 1.8, new THREE.MeshStandardMaterial({ color: '#16161a', roughness: .8 }), 0, 1.38, -.1));
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.0), rainMat()); ws.position.set(0, .82, -1.05); ws.rotation.x = -.5; s.add(ws);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .6), rainMat()); side.position.set(-1.0, .95, .1); side.rotation.y = Math.PI / 2; s.add(side);
  const sideWet = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .05, fog: false })); sideWet.position.set(-1.01, .95, .1); sideWet.rotation.y = Math.PI / 2; s.add(sideWet);
  [[.65, 1.27], [.65, .63]].forEach(([l, y]) => { const b = box(.05, .06, 1.35, new THREE.MeshStandardMaterial({ color: '#141418', roughness: .5 }), -1.0, y, .1); s.add(b); });
  s.add(box(.05, 1.0, .08, new THREE.MeshStandardMaterial({ color: '#141418' }), -1.0, .95, .8));
  const street = new THREE.PointLight('#8aa4ff', 1.6, 4, 2); street.position.set(-1.6, 1.3, .3); s.add(street);
  const amber = new THREE.PointLight('#ffb070', .9, 5, 2); amber.position.set(-1.8, 1.6, -1.6); s.add(amber);
  const phoneLight = new THREE.PointLight('#9fd0ff', 1.2, 1.6, 2); phoneLight.position.set(-.3, .75, -.05); s.add(phoneLight);
  return { scene: s, phoneLight, anchors: { driver: [-.38, -.55, .25] }, update(t) { ws.material.uniforms.t.value = t; side.material.uniforms.t.value = t * 1.3; } };
}
