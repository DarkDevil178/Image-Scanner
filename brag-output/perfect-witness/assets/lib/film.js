// The Perfect Witness, Part 1 "Number Three": sets, shots and the frame renderer. PWF.render(t) draws frame t (s).
(function () {
  const T = THREE, PW = window.PW, PWF = (window.PWF = {});
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => cl((t - a) / (b - a));
  const eo = (x) => 1 - Math.pow(1 - cl(x), 3), eio = (x) => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }, lerp = (a, b, k) => a + (b - a) * k;
  const L3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c, srgb = true) => { const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
  function procTex(S, f, rep = [1, 1]) {   // colour + normal + roughness from one function f(u,v) -> {c:[r,g,b], h, r}
    const cc = cv(S, S), rc = cv(S, S), x = cc.getContext('2d'), y = rc.getContext('2d'), ci = x.createImageData(S, S), ri = y.createImageData(S, S), hf = new Float32Array(S * S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = f(i / S, j / S), k = (j * S + i) * 4; ci.data[k] = o.c[0]; ci.data[k + 1] = o.c[1]; ci.data[k + 2] = o.c[2]; ci.data[k + 3] = 255; ri.data[k] = ri.data[k + 1] = ri.data[k + 2] = cl(o.r) * 255; ri.data[k + 3] = 255; hf[j * S + i] = o.h; }
    x.putImageData(ci, 0, 0); y.putImageData(ri, 0, 0); const nc = cv(S, S), nx = nc.getContext('2d'), ni = nx.createImageData(S, S), g = (i, j) => hf[((j + S) % S) * S + ((i + S) % S)];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const dx = g(i + 1, j) - g(i - 1, j), dy = g(i, j + 1) - g(i, j - 1), l = Math.hypot(dx * 3, dy * 3, 1), k = (j * S + i) * 4; ni.data[k] = (-dx * 3 / l * .5 + .5) * 255; ni.data[k + 1] = (-dy * 3 / l * .5 + .5) * 255; ni.data[k + 2] = (1 / l * .5 + .5) * 255; ni.data[k + 3] = 255; }
    nx.putImageData(ni, 0, 0); const out = { map: tex(cc), normalMap: tex(nc, false), roughnessMap: tex(rc, false) }; Object.values(out).forEach((t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); }); return out;
  }
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const TX = {
    concrete: (tint, rep) => procTex(256, (u, v) => { const n = PW.fbm(u * 8, v * 8, 3, 6), s = PW.fbm(u * 40, v * 40, 8, 2); return { c: tint.map((q) => q * (.82 + .3 * n - .08 * s)), h: n * .6 + s * .2, r: .85 + .1 * s }; }, rep),
    tiles: (rep) => procTex(256, (u, v) => { const tu = u * 4 % 1, tv = v * 4 % 1, gr = tu < .035 || tv < .035, n = PW.fbm(u * 30, v * 30, 5, 3); return { c: gr ? [150, 150, 146] : [226, 232, 230].map((q) => q * (.96 + .05 * n)), h: gr ? 0 : .8, r: gr ? .9 : .12 }; }, rep),
    wood: (tint, rep) => procTex(256, (u, v) => { const g = PW.fbm(u * 2, v * 30, 6, 4), r = Math.sin(v * 60 + g * 8) * .5 + .5; return { c: mix(tint.map((q) => q * .6), tint, .5 + .5 * r), h: r * .3 + g * .3, r: .45 + .2 * g }; }, rep),
    dirt: () => { const c = cv(512, 512), x = c.getContext('2d'); x.clearRect(0, 0, 512, 512);   // smudges and drips on the line-up glass (alpha)
      for (let i = 0; i < 70; i++) { const px = PW.fbm(i, 1, 2) * 900 - 200, py = PW.fbm(i, 2, 2) * 900 - 200, r = 10 + PW.fbm(i, 3, 2) * 80, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
      for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(255,255,255,${.05 + .08 * PW.fbm(i, 7, 1)})`; x.lineWidth = 1 + 3 * PW.fbm(i, 8, 1); x.beginPath(); const px = (i * 97) % 512; x.moveTo(px, (i * 53) % 300); x.lineTo(px + 6, (i * 53) % 300 + 60 + (i % 5) * 30); x.stroke(); }
      return tex(c, false); },
  };
  const M = (o) => new T.MeshStandardMaterial({ roughness: .7, ...o });
  const at = (par, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); par.add(m); return m; };
  function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
  function plane(w, h, mat, x, y, z, ry = 0, rx = 0) { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; return m; }
  function shadowed(l, S = 1024, box = 4) { l.castShadow = true; l.shadow.mapSize.set(S, S); l.shadow.radius = 5; l.shadow.bias = -.0004; l.shadow.normalBias = .02; if (l.shadow.camera.left !== undefined) { const c = l.shadow.camera; c.left = c.bottom = -box; c.right = c.top = box; c.near = .2; c.far = 30; } return l; }
  // volumetric beam: additive cone with dust noise (fluorescent and bulb light in the air)
  function beam(color, r0, r1, h, op) { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t: { value: 0 }, c: { value: new T.Color(color) }, op: { value: op } },
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP=position; vec4 w=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-w.xyz); gl_Position=projectionMatrix*w; }',
    fragmentShader: `uniform float t; uniform vec3 c; uniform float op; varying vec3 vP; varying vec3 vN; varying vec3 vV; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ float edge=pow(abs(dot(vN,vV)),1.5); float fall=smoothstep(${(-h / 2).toFixed(2)},${(h / 2).toFixed(2)},vP.y); float d=n(vP.xz*7.+vec2(t*.1,t*.07))*.6+n(vP.xy*13.-t*.08)*.4; gl_FragColor=vec4(c*op*edge*fall*(.6+.8*d),1.); }` });
    return new T.Mesh(new T.CylinderGeometry(r0, r1, h, 32, 1, true), m); }
  // ---------------- SET 1: line-up room | glass | observation room ----------------
  function lineup() {
    const s = new T.Scene(); s.background = new T.Color('#05070b'); s.fog = new T.FogExp2('#0b1220', .035);
    const conc = TX.concrete([150, 158, 168], [3, 2]), wallM = M({ ...TX.concrete([196, 202, 210], [2, 1]), roughness: 1 });
    // height chart on the line-up wall
    const hc = cv(1024, 1024), x = hc.getContext('2d'); x.fillStyle = '#c9d0d8'; x.fillRect(0, 0, 1024, 1024);
    for (let cm = 100; cm <= 220; cm += 5) { const y = 1024 - (cm - 90) / 140 * 1024, big = cm % 50 === 0, mid = cm % 10 === 0; x.fillStyle = '#20262e'; x.fillRect(0, y - (big ? 3 : 1.5), big ? 1024 : mid ? 90 : 46, big ? 6 : 3);
      if (mid) { x.font = `700 ${big ? 46 : 30}px Inter, sans-serif`; x.fillText(String(cm), big ? 14 : 100, y - 10); } }
    const chart = plane(5.2, 1.4, new T.MeshStandardMaterial({ map: tex(hc), roughness: .9 }), 0, 1.6, -3.19); s.add(chart);
    s.add(plane(5.2, 3.2, wallM, 0, 1.6, -3.2));
    [[-2.6, Math.PI / 2], [2.6, -Math.PI / 2]].forEach(([px, r]) => s.add(plane(6.4, 3.2, wallM, px, 1.6, 0, r)));
    const floor = plane(5.2, 9, M({ ...conc, roughness: .6 }), 0, 0, 0, 0, -Math.PI / 2); s.add(floor);
    s.add(plane(5.2, 9, M({ color: '#2a2f36' }), 0, 3.2, 0, 0, Math.PI / 2));
    // number plates above each man
    [1, 2, 3].forEach((n, i) => { const c = cv(256, 256), y = c.getContext('2d'); y.fillStyle = '#0d1116'; y.fillRect(0, 0, 256, 256); y.fillStyle = '#f2f4f6'; y.font = '900 190px Inter, sans-serif'; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText(String(n), 128, 140);
      s.add(plane(.36, .36, new T.MeshStandardMaterial({ map: tex(c), roughness: .5 }), (i - 1) * 1.15, 2.62, -3.18)); });
    // fluorescent tubes (emissive, bloom) + their light; a cold beam down over each man
    [-1.15, 0, 1.15].forEach((px) => { s.add(box(.9, .04, .08, M({ color: '#000', emissive: '#d8e8ff', emissiveIntensity: 3.5 }), px, 3.15, -2.2));
      const sp = shadowed(new T.SpotLight('#cfe0ff', 2.2, 9, .75, .6, 1.2), 1024); sp.position.set(px, 3.1, -2.1); sp.target.position.set(px, 0, -2.5); s.add(sp, sp.target);
      const b = beam('#9fbfff', .25, .95, 3.0, .09); b.position.set(px, 1.6, -2.3); s.add(b); });
    s.add(new T.HemisphereLight('#6f86a8', '#0c0e12', .45));
    // the glass: dirty, faintly reflective, in a steel frame; the breath fog patch in front of Caleb
    const glass = plane(5.2, 2.2, new T.MeshStandardMaterial({ color: '#a8bccc', transparent: true, opacity: .08, roughness: .05, metalness: .3, alphaMap: TX.dirt(), depthWrite: false }), 0, 1.5, 0, Math.PI); s.add(glass);
    const glass2 = plane(5.2, 2.2, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .09, alphaMap: TX.dirt(), depthWrite: false }), 0, 1.5, .002, Math.PI); s.add(glass2);
    const frameM = M({ color: '#3a4048', metalness: .7, roughness: .35 }); s.add(box(5.2, .3, .25, frameM, 0, .25, 0)); s.add(box(5.2, .6, .25, frameM, 0, 2.9, 0));
    const fc = cv(256, 256), fx = fc.getContext('2d'); const fg = fx.createRadialGradient(128, 128, 0, 128, 128, 128); fg.addColorStop(0, 'rgba(255,255,255,.9)'); fg.addColorStop(.55, 'rgba(255,255,255,.45)'); fg.addColorStop(1, 'rgba(255,255,255,0)'); fx.fillStyle = fg; fx.fillRect(0, 0, 256, 256);
    const breath = plane(.34, .2, new T.MeshBasicMaterial({ map: tex(fc), transparent: true, opacity: 0, depthWrite: false, color: '#dfe9f2' }), 1.15, 1.3, .012); s.add(breath);
    // observation room: dark, a desk, a low practical lamp, cold spill through the glass
    const obsM = M({ ...TX.concrete([70, 74, 82], [2, 1]), roughness: 1 }); s.add(plane(5.2, 3.2, obsM, 0, 1.6, 3.4, Math.PI));
    s.add(box(1.4, .06, .6, M({ ...TX.wood([90, 66, 48], [1, 1]), roughness: .5 }), 1.3, .78, 2.2)); s.add(box(.05, .78, .05, M({ color: '#222' }), .7, .39, 2.0)); s.add(box(.05, .78, .05, M({ color: '#222' }), 1.9, .39, 2.0));
    const lamp = new T.PointLight('#ffb070', .9, 3.5, 2); lamp.position.set(1.6, 1.15, 2.2); s.add(lamp); s.add(box(.12, .08, .12, M({ color: '#000', emissive: '#ffb070', emissiveIntensity: 2.5 }), 1.6, 1.08, 2.2));
    const spill = new T.SpotLight('#9fb8ff', 1.1, 7, .9, .8, 1.5); spill.position.set(0, 2.4, -1.2); spill.target.position.set(-.3, 1.2, 1.5); s.add(spill, spill.target);
    // the cast
    const rkey = new T.PointLight('#ffc890', 0, 1.6, 2); s.add(rkey); const men = [PW.char('ex1'), PW.char('ex2'), PW.char('caleb')]; men.forEach((m, i) => { m.g.position.set((i - 1) * 1.15, 0, -2.45); s.add(m.g); });
    const adrian = PW.char('adrian'), rourke = PW.char('rourke'); adrian.g.position.set(-.3, 0, 1.2); adrian.g.rotation.y = Math.PI; s.add(adrian.g); s.add(rourke.g);
    // cube camera for the reflections in Adrian's lenses
    const cubeRT = new T.WebGLCubeRenderTarget(512, { type: T.HalfFloatType }); const cube = new T.CubeCamera(.05, 20, cubeRT); s.add(cube); PW.lensMat.envMap = cubeRT.texture;
    return { scene: s, rkey, cubeTex: cubeRT.texture, men, caleb: men[2], adrian, rourke, breath, cube, beams: s.children.filter((o) => o.material && o.material.uniforms && o.material.uniforms.op) };
  }
  // ---------------- SET 2: the cell ----------------
  function cell() {
    const s = new T.Scene(); s.background = new T.Color('#030405'); s.fog = new T.FogExp2('#0a0c10', .09);
    const wall = M({ ...TX.concrete([120, 122, 120], [2, 1]), roughness: 1 });
    s.add(plane(6, 3, wall, 0, 1.5, -1.6)); s.add(plane(6, 6, M({ ...TX.concrete([90, 92, 96], [3, 3]), roughness: .7 }), 0, 0, 0, 0, -Math.PI / 2));
    [[-1.3, Math.PI / 2], [1.3, -Math.PI / 2]].forEach(([px, r]) => s.add(plane(4, 3, wall, px, 1.5, -.2, r)));
    s.add(box(.9, .45, 1.9, M({ color: '#3a3e44', roughness: .8 }), -.75, .22, -.7));   // bunk
    const bars = new T.Group(), steel = M({ color: '#5a6068', metalness: .85, roughness: .32 });
    for (let i = 0; i < 9; i++) { const b = new T.Mesh(new T.CylinderGeometry(.018, .018, 2.4, 12), steel); b.position.set(-.8 + i * .2, 1.2, 0); b.castShadow = true; bars.add(b); }
    [.15, 1.2, 2.3].forEach((y) => bars.add(box(1.75, .05, .05, steel, 0, y, 0))); bars.position.z = .4; s.add(bars);
    s.add(box(3, .1, .1, steel, 0, 2.45, .4));
    const bulb = new T.Group(); bulb.position.set(.2, 2.6, -.4); s.add(bulb); at(bulb, new T.Mesh(new T.CylinderGeometry(.004, .004, .35, 6), M({ color: '#111' })), 0, .18, 0);
    bulb.add(new T.Mesh(new T.SphereGeometry(.05, 16, 12), M({ color: '#000', emissive: '#ffcf8a', emissiveIntensity: 6 })));
    const bl = shadowed(new T.PointLight('#ffc27a', 2.2, 6, 2), 1024); bulb.add(bl);
    const b2 = beam('#ffcf8a', .04, 1.2, 2.4, .06); b2.position.set(0, -1.2, 0); bulb.add(b2);
    s.add(new T.HemisphereLight('#44506a', '#0a0808', .35));
    const caleb = PW.char('caleb'); caleb.g.position.set(.15, 0, -.55); s.add(caleb.g);
    return { scene: s, bars, bulb, caleb, beams: [b2] };
  }
  // ---------------- SET 3: the newspaper on a table ----------------
  function paper(adrianPhoto) {
    const s = new T.Scene(); s.background = new T.Color('#0a0806'); s.fog = new T.FogExp2('#0a0806', .08);
    s.add(plane(6, 6, M({ ...TX.wood([120, 84, 56], [2, 2]), roughness: .45 }), 0, 0, 0, 0, -Math.PI / 2));
    const c = cv(1024, 1400), x = c.getContext('2d'); x.fillStyle = '#ece6d8'; x.fillRect(0, 0, 1024, 1400);
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(80,60,40,${.02 + .03 * PW.fbm(i, 1, 4)})`; x.fillRect(PW.fbm(i, 2, 4) * 1100 - 40, PW.fbm(i, 3, 4) * 1500 - 50, 2, 2); }
    x.fillStyle = '#121212'; x.textAlign = 'center'; x.font = '900 92px Inter, sans-serif'; x.fillText('THE CITY POST', 512, 118); x.fillRect(48, 146, 928, 5); x.font = '600 26px Inter, sans-serif'; x.fillText('LATE EDITION', 512, 190); x.fillRect(48, 210, 928, 2);
    x.font = '900 118px Inter, sans-serif'; x.fillText('THE PERFECT', 512, 340); x.fillText('WITNESS', 512, 462);
    x.font = '700 34px Inter, sans-serif'; x.fillText('Blind man\u2019s ears put Nina Hart\u2019s killer away for life', 512, 530);
    if (adrianPhoto) { x.drawImage(adrianPhoto, 60, 575, 520, 600); x.strokeStyle = '#121212'; x.lineWidth = 3; x.strokeRect(60, 575, 520, 600); }
    x.font = '600 22px Inter, sans-serif'; x.textAlign = 'left'; x.fillText('Adrian Cross outside court', 60, 1210);
    for (let col = 0; col < 2; col++) for (let i = 0; i < 26; i++) { x.fillStyle = '#3a3a3a'; const w = 180 + (i * 37 % 7 === 0 ? -60 : 0); x.fillRect(612 + col * 0, 590 + i * 22 + col * 0, col === 0 ? 352 : 0, 0); if (col === 0) x.fillRect(612, 590 + i * 22, w + 150 - (i % 9 === 8 ? 140 : 0), 9); }
    for (let i = 0; i < 6; i++) { x.fillStyle = '#3a3a3a'; x.fillRect(60, 1250 + i * 22, 904 - (i === 5 ? 400 : 0), 9); }
    const pm = new T.MeshStandardMaterial({ map: tex(c), roughness: .85, side: T.DoubleSide });
    const g = new T.PlaneGeometry(.52, .71, 24, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 6) * .004 + (p.getY(i) > .3 ? .006 : 0)); g.computeVertexNormals();
    const sheet = new T.Mesh(g, pm); sheet.castShadow = true; sheet.receiveShadow = true; s.add(sheet);
    s.add(box(.08, .1, .08, M({ color: '#f4f1ea', roughness: .25 }), .38, .05, -.25));   // a mug
    const key = shadowed(new T.SpotLight('#ffd9a8', 3.2, 6, .6, .7, 1.5), 1024); key.position.set(.6, 2.2, .8); key.target.position.set(0, 0, 0); s.add(key, key.target);
    s.add(new T.HemisphereLight('#8a7a66', '#140e08', .4));
    return { scene: s, sheet };
  }
  // ---------------- SET 4: the bathroom ----------------
  function bathroom() {
    const s = new T.Scene(); s.background = new T.Color('#0c0c0c');
    const tiles = M({ ...TX.tiles([4, 3]), roughness: 1 }); const backWall = plane(3, 2.8, tiles, 0, 1.4, -.57); s.add(backWall); [[-1.2, Math.PI / 2], [1.2, -Math.PI / 2]].forEach(([px, r]) => s.add(plane(3, 2.8, tiles, px, 1.4, .8, r)));
    s.add(plane(3, 3, M({ ...TX.tiles([6, 6]), roughness: .5 }), 0, 0, .8, 0, -Math.PI / 2)); s.add(plane(3, 3, M({ color: '#d8d6d0' }), 0, 2.8, .8, 0, Math.PI / 2));
    const stone = new T.MeshPhysicalMaterial({ color: '#f2f0ec', roughness: .18, clearcoat: .8 });
    s.add(box(1.3, .06, .5, stone, 0, .88, -.3)); s.add(box(1.3, .85, .45, M({ ...TX.wood([110, 80, 60], [1, 1]), roughness: .5 }), 0, .43, -.3));
    const basin = new T.Mesh(new T.LatheGeometry([[0, 0], [.1, 0], [.16, .02], [.2, .07], [.21, .12], [.2, .125], [.185, .08], [.15, .035], [0, .03]].map(([a, b]) => new T.Vector2(a, b)), 48), new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: .12, clearcoat: 1, side: T.DoubleSide })); basin.scale.set(1.15, 1, .85); basin.position.set(0, .91, -.27); basin.castShadow = basin.receiveShadow = true; s.add(basin);
    const chrome = M({ color: '#e8eaee', metalness: 1, roughness: .12 });
    const tap = new T.Group(); tap.position.set(0, .91, -.49); s.add(tap); at(tap, new T.Mesh(new T.CylinderGeometry(.018, .022, .2, 24), chrome), 0, .1, 0); const sp = new T.Mesh(new T.TorusGeometry(.06, .013, 16, 32, Math.PI), chrome); sp.position.set(0, .2, .06); sp.rotation.y = Math.PI / 2; tap.add(sp);
    const handle = new T.Group(); handle.position.set(.12, .98, -.5); s.add(handle); at(handle, new T.Mesh(new T.CylinderGeometry(.016, .018, .08, 20), chrome), 0, .02, 0); const lever = new T.Mesh(new T.CylinderGeometry(.007, .007, .11, 12), chrome); lever.rotation.z = Math.PI / 2; lever.position.set(.05, .06, 0); handle.add(lever);
    at(handle, new T.Mesh(new T.SphereGeometry(.012, 10, 8), M({ color: '#d0201c', emissive: '#300', roughness: .3 })), .1, .06, 0);
    const stream = new T.Mesh(new T.CylinderGeometry(.008, .011, .17, 12), new T.MeshPhysicalMaterial({ color: '#cfe6ff', roughness: .02, transparent: true, opacity: .55, emissive: '#102030' })); stream.position.set(0, 1.1 - .085, -.37); stream.visible = false; s.add(stream);
    // the mirror (planar reflection) in a thin frame; the fog layer over it with the finger-written letters
    const mirror = new T.Reflector(new T.PlaneGeometry(.9, 1.0), { textureWidth: 900, textureHeight: 1000, color: 0xb8b8b8, clipBias: .003 }); mirror.position.set(0, 1.55, -.535); s.add(mirror);
    const mframe = box(.94, 1.04, .02, M({ color: '#1a1a1a', metalness: .6, roughness: .3 }), 0, 1.55, -.558); s.add(mframe);
    const mask = cv(900, 1000); const maskT = tex(mask, false);
    const fog = new T.Mesh(new T.PlaneGeometry(.9, 1.0), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, lvl: { value: 0 }, mask: { value: maskT } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform float t; uniform float lvl; uniform sampler2D mask; varying vec2 vUv; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }
        void main(){ float front = lvl*1.35 - vUv.y + (fb(vUv*vec2(6.,3.)+vec2(0.,-t*.15))-.5)*.35; float a = smoothstep(0.,.25,front); float grain=fb(vUv*40.)*.25+.75;
          float m = texture2D(mask, vUv).r; a *= grain*(1.-m*.92); float drops = step(.985, h(floor(vUv*vec2(160.,120.))))*.5; gl_FragColor = vec4(vec3(.88,.9,.92), clamp(a*.9 + drops*a*.2, 0., .95)); }` }));
    fog.position.set(0, 1.55, -.522); s.add(fog);
    // warm light over the mirror (emissive bar, bloom) + a soft key
    s.add(box(.7, .03, .05, M({ color: '#000', emissive: '#ffd8a0', emissiveIntensity: 4 }), 0, 2.12, -.5));
    const key = shadowed(new T.SpotLight('#ffe2bc', 2.6, 5, .9, .8, 1.6), 1024); key.position.set(0, 2.1, -.3); key.target.position.set(0, 1.3, .5); s.add(key, key.target);
    const fill = new T.PointLight('#ffd6a8', .6, 4, 2); fill.position.set(.6, 1.8, .9); s.add(fill); s.add(new T.HemisphereLight('#d8d2c8', '#3a3430', .35));
    // keys with half a wooden fox
    const keys = new T.Group(); const ring = new T.Mesh(new T.TorusGeometry(.02, .003, 8, 24), chrome); ring.rotation.x = Math.PI / 2; keys.add(ring);
    [[.035, .3], [.03, -.5]].forEach(([l, r]) => { const k = new T.Group(); k.rotation.y = r; k.add(box(.012, .003, .05, M({ color: '#c8a848', metalness: 1, roughness: .25 }), .02 + l * .2, 0, .03)); keys.add(k); });
    const fx = PW.foxHalf(1); fx.scale.setScalar(.38); fx.rotation.x = -Math.PI / 2; fx.position.set(-.04, .0, .03); keys.add(fx); keys.position.set(.42, .915, -.2); s.add(keys);
    // steam puffs
    const sc = cv(128, 128), sx = sc.getContext('2d'), sg = sx.createRadialGradient(64, 64, 0, 64, 64, 64); sg.addColorStop(0, 'rgba(255,255,255,.5)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); sx.fillStyle = sg; sx.fillRect(0, 0, 128, 128);
    const puffM = new T.MeshBasicMaterial({ map: tex(sc), transparent: true, depthWrite: false, opacity: 0 }), puffs = [];
    for (let i = 0; i < 18; i++) { const p = new T.Mesh(new T.PlaneGeometry(.25, .25), puffM.clone()); p.userData.i = i; s.add(p); puffs.push(p); }

    // 08 water caustics: the basin fills after the tap opens; its surface and the light it throws on the wall carry moving caustics
    const causticGLSL = `float caus(vec2 uv, float t){ vec2 p = mod(uv * 6.2831853, 6.2831853) - 250.0; vec2 i = p; float c = 1.0; float inten = .005;
      for (int n = 0; n < 5; n++) { float tt = t * (1.0 - (3.5 / float(n + 1))); i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
        c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten))); }
      c /= 5.0; c = 1.17 - pow(max(c, 0.0), 1.4); c = pow(abs(c), 8.0); return (c > 1e3 || c != c) ? 1.0 : clamp(c, 0.0, 1.0); }`;
    const vsUV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }';
    const water = new T.Mesh(new T.CircleGeometry(.17, 48), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 0 } }, vertexShader: vsUV,
      fragmentShader: `uniform float t; uniform float a; varying vec2 vUv; ${causticGLSL} void main(){ float c = caus(vUv * 1.6, t * .9); float r = length(vUv - .5) * 2.0;
        vec3 col = mix(vec3(.08,.30,.38), vec3(1.0,.98,.9), c); gl_FragColor = vec4(col * (1.0 + c * 1.6), a * (.78 + .22 * c) * (1.0 - smoothstep(.82, 1.0, r))); }` }));
    water.rotation.x = -Math.PI / 2; water.scale.set(1.15, .85, 1); water.position.set(0, .95, -.27); s.add(water);
    const glow = new T.Mesh(new T.PlaneGeometry(.7, .4), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: 0 } }, vertexShader: vsUV,
      fragmentShader: `uniform float t; uniform float a; varying vec2 vUv; ${causticGLSL} void main(){ float c = caus(vUv * vec2(2.2, 1.3) + vec2(0., t * .02), t * .9); float m = 1.0 - smoothstep(.0, .5, length((vUv - vec2(.5, .3)) * vec2(1.0, 1.6)));
        gl_FragColor = vec4(vec3(1.0, .93, .8) * c * m * a * 1.1, 1.0); }` }));
    glow.position.set(0, 1.07, -.565); s.add(glow);
    // 10 volumetric light under the mirror lamp
    const bb = beam('#ffd9a8', .12, .55, .9, .05); bb.position.set(0, 1.66, -.42); s.add(bb);
    const adrian = PW.char('adrian'); adrian.g.position.set(0, 0, .45); adrian.g.rotation.y = Math.PI; s.add(adrian.g);
    const lightBar = s.children[s.children.length - 1]; return { scene: s, adrian, keys, fog, mask, maskT, handle, lever, stream, puffs, povHide: [backWall, mframe, mirror, fog, glow], water, glow, beams: [bb] };
  }
  // ---------------- the renderer and post chain (bloom on HDR, then ACES + grade + grain) ----------------
  let R, comp, bloom, grade, cam, S = {}, built = false;
  const W = 1080, H = 1920;
  PWF.build = function (canvas) {
    R = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false);
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping; R.outputEncoding = T.LinearEncoding;
    cam = new T.PerspectiveCamera(40, W / H, .05, 40);
    comp = new T.EffectComposer(R); comp.setSize(W, H);
    const ssao = new T.SSAOPass(new T.Scene(), cam, W, H); ssao.kernelSize = 16; ssao.generateSampleKernel(); ssao.kernelRadius = .25; ssao.minDistance = .0005; ssao.maxDistance = .09;
    ssao.beautyRenderTarget.dispose(); ssao.beautyRenderTarget = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType });
    ssao.overrideVisibility = function () { const cache = this._visibilityCache; this.scene.traverse((o) => { cache.set(o, o.visible); if (o.isPoints || o.isLine || o.isReflector || (o.material && (o.material.transparent || o.material.blending === T.AdditiveBlending))) o.visible = false; }); };
    comp.addPass(ssao); comp.rp = ssao;
    bloom = new T.UnrealBloomPass(new T.Vector2(W / 2, H / 2), .55, .5, 1.1); comp.addPass(bloom);
    grade = new T.ShaderPass({ uniforms: { tDiffuse: { value: null }, exposure: { value: 1 }, tint: { value: new T.Vector3(1, 1, 1) }, seed: { value: 0 }, vig: { value: .5 }, fade: { value: 0 }, flash: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float exposure; uniform vec3 tint; uniform float seed; uniform float vig; uniform float fade; uniform float flash; varying vec2 vUv;
        vec3 aces(vec3 x){ const float a=2.51,b=.03,c=2.43,d=.59,e=.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.,1.); }
        float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453); }
        void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb * exposure * tint; c = aces(c * .8); c = pow(c, vec3(1./2.2));
          float d = distance(vUv, vec2(.5,.47)); c *= 1. - vig*smoothstep(.3,.9,d); c += (h(vUv*1000.)-.5)*.04; c = mix(c, vec3(1.), flash); c *= 1.-fade; gl_FragColor = vec4(c,1.); }` });
    comp.addPass(grade);
    S.lineup = lineup(); S.cell = cell(); S.bath = bathroom(); const pm = new T.PMREMGenerator(R), env = pm.fromScene(new T.RoomEnvironment(), .04).texture; S.bath.scene.environment = env; S.cell.scene.environment = env; S.bath.scene.userData.envI = 1;
    // Adrian's press photo: render his portrait into a target, read it back, grey it
    const rt = new T.WebGLRenderTarget(520, 600), ps = new T.Scene(), pc = new T.PerspectiveCamera(24, 520 / 600, .05, 20), a = PW.char('adrian'); ps.add(a.g); a.face('neutral'); ps.background = new T.Color('#9aa0a6');
    ps.add(new T.HemisphereLight('#ffffff', '#666', 1.1)); const dl = new T.DirectionalLight('#fff', 1.2); dl.position.set(1, 2, 3); ps.add(dl); pc.position.set(.15, 1.35, 2.3); pc.lookAt(0, 1.25, 0);
    R.setRenderTarget(rt); R.render(ps, pc); const px = new Uint8Array(520 * 600 * 4); R.readRenderTargetPixels(rt, 0, 0, 520, 600, px); R.setRenderTarget(null);
    const pcv = cv(520, 600), pctx = pcv.getContext('2d'), im = pctx.createImageData(520, 600);
    for (let y = 0; y < 600; y++) for (let x = 0; x < 520; x++) { const i = ((599 - y) * 520 + x) * 4, o = (y * 520 + x) * 4, g = Math.pow((px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11) / 255, 1 / 2.2) * 255; im.data[o] = g; im.data[o + 1] = g * .98; im.data[o + 2] = g * .94; im.data[o + 3] = 255; }
    pctx.putImageData(im, 0, 0); S.paper = paper(pcv); built = true;
  };
  // ---------------- the shots ----------------
  const blinkAt = (t, s) => { const p = (t * .31 + s * .43) % 1; return p < .04 ? 1 : 0; };
  function talk(id, t) { const L = PWF.LINES; if (!L) return 0; for (const k in L) { const l = L[k]; if (l.who === id && t >= l.t && t < l.t + l.d) return l.env[Math.min(l.env.length - 1, Math.floor((t - l.t) * 30))] || 0; } return 0; }
  function shake(t, t0, amp = .03, dur = .5) { const k = seg(t, t0, t0 + dur); if (k <= 0 || k >= 1) return [0, 0]; const a = amp * (1 - k) * (1 - k); return [Math.sin(t * 90) * a, Math.cos(t * 77) * a]; }
  const SHOTS = [
    // 0-1.3 HOOK (frame 0): the blind witness's black lenses, the three suspects reflected in them
    { a: 0, b: 1.3, set: 'lineup', cam: (t) => ({ p: L3([-.29, 1.45, .4], [-.293, 1.45, .47], eo(t / 1.3)), l: [-.3, 1.45, 1.2], fov: 40 }) },
    // 1.3-2.6 the line-up through the glass
    { a: 1.3, b: 2.6, set: 'lineup', cam: (t) => ({ p: L3([.35, 1.78, 2.9], [.3, 1.7, 2.5], eo((t - 1.3) / 1.3)), l: [.1, 1.35, -2.4], fov: 50 }) },
    // 2.6-3.8 Adrian through the glass, lifts one finger
    { a: 2.6, b: 3.8, set: 'lineup', cam: (t) => ({ p: L3([-.18, 1.52, -.85], [-.2, 1.52, -.7], eo((t - 2.6) / 1.2)), l: [-.3, 1.42, 1.2], fov: 30 }) },
    // 3.8-5.0 number three: Caleb hears it
    { a: 3.8, b: 5.0, set: 'lineup', cam: (t) => ({ p: L3([1.1, 1.45, -1.05], [1.12, 1.44, -1.2], eo((t - 3.8) / 1.2)), l: [1.15, 1.3, -2.45], fov: 40 }) },
    // 5.0-6.4 Caleb lunges at the glass
    { a: 5.0, b: 6.4, set: 'lineup', cam: (t) => { const [sx, sy] = shake(t, 5.95, .05); return { p: [.55 + sx, 1.25 + sy, 1.6], l: [1.15, 1.35, -1.2], fov: 46 }; } },
    // 6.4-8.3 his face at the glass, breath fogging it
    { a: 6.4, b: 8.3, set: 'lineup', cam: (t) => ({ p: L3([1.0, 1.5, 1.45], [1.03, 1.48, 1.25], eo((t - 6.4) / 1.9)), l: [1.15, 1.38, -.3], fov: 36 }) },
    // 8.3-10.4 his palms flat on the glass
    { a: 8.3, b: 10.4, set: 'lineup', cam: (t) => ({ p: L3([1.5, 1.32, 1.0], [1.45, 1.3, .85], eo((t - 8.3) / 2.1)), l: [1.12, 1.3, -.2], fov: 34 }) },
    // 10.4-12 Adrian, unmoved; push into the lenses
    { a: 10.4, b: 12.0, set: 'lineup', cam: (t) => ({ p: L3([-.26, 1.48, .1], [-.29, 1.46, .5], eio((t - 10.4) / 1.6)), l: [-.3, 1.45, 1.2], fov: 34 }) },
    // 12-14.4 ECU: Rourke's reflection slides across the black lenses
    { a: 12.0, b: 14.4, set: 'lineup', cam: (t) => ({ p: L3([-.29, 1.45, .5], [-.295, 1.45, .44], eo((t - 12) / 2.4)), l: [-.3, 1.45, 1.2], fov: 38 }) },
    // 14.4-16.0 Adrian answers
    { a: 14.4, b: 16.0, set: 'lineup', cam: (t) => ({ p: L3([.15, 1.55, .12], [.13, 1.55, .2], eo((t - 14.4) / 1.6)), l: [.05, 1.4, 1.5], fov: 50 }) },
    // 16.0-17.6 Rourke, not convinced
    { a: 16.0, b: 17.6, set: 'lineup', cam: (t) => ({ p: L3([-.02, 1.55, .62], [.02, 1.55, .7], eo((t - 16) / 1.6)), l: [.5, 1.35, 1.75], fov: 42 }) },
    // 17.6-19 Caleb slides down the glass
    { a: 17.6, b: 19.0, set: 'lineup', cam: (t) => ({ p: [1.08, 1.32, .9], l: [1.15, 1.2, -.3], fov: 36 }) },
    // 19-21.2 the cell door slams
    { a: 19.0, b: 21.2, set: 'cell', cam: (t) => { const [sx, sy] = shake(t, 19.32, .06, .6); return { p: L3([.3 + sx, 1.45 + sy, 2.4], [.25 + sx, 1.42 + sy, 2.1], eo((t - 19) / 2.2)), l: [.1, 1.25, -.4], fov: 40 }; } },
    // 21.2-23 the newspaper lands: THE PERFECT WITNESS
    { a: 21.2, b: 23.0, set: 'paper', cam: (t) => ({ p: L3([.02, 1.15, .28], [.0, .85, .2], eio((t - 21.5) / 1.5)), l: [0, 0, -.02], fov: 40, up: [0, 0, -1] }) },
    // 23-25 push into his photo: the hero in dark glasses
    { a: 23.0, b: 25.0, set: 'paper', cam: (t) => ({ p: L3([-.09, .46, .09], [-.095, .3, .09], eo((t - 23) / 2)), l: [-.0975, 0, .089], fov: 40, up: [0, 0, -1] }) },
    // 25-26.3 home: the keys dropped by the sink (half a wooden fox)
    { a: 25.0, b: 26.3, set: 'bath', cam: (t) => ({ p: L3([.62, 1.1, .2], [.59, 1.07, .14], eo((t - 25) / 1.3)), l: [.42, .92, -.2], fov: 38 }) },
    // 26.3-27.8 Adrian alone at the sink
    { a: 26.3, b: 27.8, set: 'bath', cam: (t) => ({ p: L3([.85, 1.55, 1.35], [.8, 1.53, 1.25], eo((t - 26.3) / 1.5)), l: [0, 1.35, -.1], fov: 40 }) },
    // 27.8-30.2 from the mirror: the glasses come off
    { a: 27.8, b: 30.2, set: 'bath', pov: 1, cam: (t) => ({ p: L3([0, 1.42, -.75], [0, 1.43, -.65], eo((t - 27.8) / 2.4)), l: [0, 1.36, .45], fov: 34 }) },
    // 30.2-33 his own eyes: he can see
    { a: 30.2, b: 33.0, set: 'bath', pov: 1, cam: (t) => ({ p: L3([0, 1.47, -.62], [0, 1.47, -.5], eo((t - 30.2) / 2.8)), l: [0, 1.47, .45], fov: 32 }) },
    // 33-35.5 the hot tap, water and caustics, steam
    { a: 33.0, b: 35.5, set: 'bath', cam: (t) => ({ p: L3([.38, 1.62, .28], [.34, 1.58, .2], eo((t - 33) / 2.5)), l: [0, .96, -.33], fov: 32 }) },
    // 35.5-37 steam crawls up the mirror over his reflection
    { a: 35.5, b: 37.0, set: 'bath', cam: (t) => ({ p: L3([-.5, 1.78, 1.0], [-.46, 1.76, .9], eo((t - 35.5) / 1.5)), l: [.06, 1.56, -.55], fov: 32 }) },
    // 37-39.55 SO CAN I
    { a: 37.0, b: 42.6, set: 'bath', cam: (t) => ({ p: L3([.26, 2.16, 1.5], [.24, 2.14, 1.38], eo((Math.min(t, 39.5) - 37) / 2.5)), l: [0, 1.58, -.55], fov: 38 }) },
  ];
  PWF.SHOTS = SHOTS; PWF.S = S; PWF.comp = () => comp; PWF.cam = () => cam;
  // the letters: finger strokes revealed in order
  // the letters: single finger strokes, drawn along their length in order, each leaving a drip
  const ell = (cx, cy, rx, ry, a0, a1, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  const GL = { S: [[[.86, .26], [.72, .08], [.46, .02], [.2, .1], [.13, .32], [.3, .52], [.56, .64], [.82, .8], [.88, 1.02], [.72, 1.22], [.46, 1.3], [.2, 1.24], [.08, 1.08]]],
    O: [ell(.5, .66, .42, .64, -Math.PI / 2, -Math.PI / 2 - Math.PI * 2.05)], C: [ell(.56, .66, .46, .64, -.75, -Math.PI * 2 + .75)],
    A: [[[.04, 1.3], [.5, .02], [.96, 1.3]], [[.25, .82], [.76, .8]]], N: [[[.1, 1.3], [.1, .02], [.9, 1.3], [.9, .0]]], I: [[[.5, .02], [.5, 1.3]]] };
  function drawLetters(mask, k) {
    const x = mask.getContext('2d'); x.clearRect(0, 0, 900, 1000); if (k <= 0) return; x.save(); x.translate(450, 470); x.rotate(-.045);
    x.lineJoin = x.lineCap = 'round'; x.strokeStyle = x.fillStyle = '#fff';
    const sz = 118, lines = [['SO', -210], ['CAN I', 10]], strokes = [];
    lines.forEach(([w, y0]) => { const wid = w.length * sz * .82; let cx = -wid / 2; for (const ch of w) { if (ch !== ' ') GL[ch].forEach((pts) => strokes.push(pts.map(([u, v]) => [cx + u * sz * .7, y0 + v * sz]))); cx += sz * .82; } });
    const n = k * strokes.length;
    strokes.forEach((pts, si) => { const f = cl(n - si); if (f <= 0) return; const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
      x.lineWidth = 24 + (si % 3) * 2; x.setLineDash([tot * f, tot * 2]); x.beginPath(); x.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) x.lineTo(...pts[i]); x.stroke(); x.setLineDash([]);
      if (f >= 1) { const low = pts.reduce((m, p) => (p[1] > m[1] ? p : m)), dl = cl(n - si - 1, 0, 1.5) * (30 + (si * 37) % 50); x.lineWidth = 7; x.beginPath(); x.moveTo(low[0], low[1]); x.lineTo(low[0] + 1, low[1] + dl); x.stroke(); x.beginPath(); x.arc(low[0] + 1, low[1] + dl, 5, 0, 7); x.fill(); } });
    x.restore();
  }
  // keyed moods -> the current mood and the seconds since it changed (drives the take)
  const mood = (t, keys) => { let m = keys[0][1], t0 = -9; for (const [kt, km] of keys) if (t >= kt) { m = km; t0 = kt; } return [m, t - t0]; };
  PWF.render = function (t) {
    if (!built) return; t = cl(t, 0, 42.6); const card = t >= 39.62; if (card) t = 39.0; const sh = SHOTS.find((s) => t >= s.a && t < s.b) || SHOTS[SHOTS.length - 1]; const st = S[sh.set];
    const c = sh.cam(t); cam.up.set(...(c.up || [0, 1, 0])); cam.fov = c.fov; cam.position.set(...c.p); cam.lookAt(...c.l); cam.updateProjectionMatrix();
    let exposure = 1, tint = [1, 1, 1], flash = 0, fade = 0;
    if (sh.set === 'lineup') {
      const L = st; tint = [.86, .96, 1.14]; exposure = 1.0; L.beams.forEach((b) => (b.material.uniforms.t.value = t));
      // Adrian: still, finger up at 2.7-5
      const fing = t > 2.75 && t < 5.2; const dip = Math.sin(seg(t, 2.6, 2.75) * Math.PI) * .12, fk = eo(seg(t, 2.75, 3.05)), chin = eo(seg(t, 2.85, 3.3)) * (1 - seg(t, 5.0, 5.4));
      L.adrian.pose({ R: [lerp(.06, -.55, fk) + dip, lerp(.09, .05, fk), lerp(-.15, -1.75, fk) + dip * .5], finger: fing && fk > .5, L: [.04, -.09, -.2] }); L.adrian.life(t, 0, .6);
      L.adrian.face(t > 14.4 && t < 17.6 ? 'calm' : 'neutral', talk('adrian', t), 0); L.adrian.head.rotation.x = (t > 14.4 && t < 17.6 ? .02 : 0) - chin * .08; L.adrian.head.rotation.y = t > 14.4 && t < 17.6 ? -.12 : 0;
      // Caleb: still in line, lunges at 5.2, hands on the glass, shouts, slides down
      const cal = L.caleb, back = Math.sin(seg(t, 4.95, 5.25) * Math.PI), lunge = eio(seg(t, 5.2, 5.95)), armK = eio(seg(t, 5.3, 5.98)), slide = eio(seg(t, 17.7, 18.9)), hit = t > 5.95 ? Math.exp(-(t - 5.95) * 9) * Math.sin((t - 5.95) * 30) : 0;
      cal.g.position.set(1.15, -slide * .35, lerp(-2.45, -.28, lunge)); cal.g.rotation.x = -back * .12 + Math.sin(lunge * Math.PI) * .22 - hit * .05; const up = armK > .7; cal.life(t, 2, up ? .4 : 1);
      cal.pose(up ? { L: [-1.35 + slide * .5 + hit * .1, -.1, -.35], R: [-1.32 + slide * .5 - hit * .08, .12, -.38], flat: true } : { L: [lerp(.06 + back * .3, -1.2, armK), -.09, lerp(-.2, -.4, armK)], R: [lerp(.06 + back * .25, -1.15, armK * .95), .09, lerp(-.2, -.45, armK)] });
      const [cm, ck] = mood(t, [[0, 'sad'], [3.95, 'surprised'], [5.15, 'angry'], [9.2, 'broken']]); cal.take(ck, cm === 'surprised' ? 1.2 : 1);
      cal.head.rotation.set((up ? .05 + slide * .2 : 0) + lunge * .12 * (1 - armK * .6), t > 3.9 && t < 17.6 ? -.22 * eo(seg(t, 3.9, 4.2)) : 0, 0); cal.face(cm, talk('caleb', t), t < 3.9 ? blinkAt(t, 1) : 0);
      const br = t < 6.0 ? 0 : (t < 7.35 ? .35 : Math.max(.25, talk('caleb', t) * .9 + (t < 10 ? .5 : .5 - (t - 10) * .15))); L.breath.material.opacity = cl(br, 0, .85) * .42 * (1 - slide * .6); L.breath.position.y = 1.3 - slide * .34; L.breath.scale.setScalar(.8 + br * .5);
      L.men[0].face('neutral', 0, blinkAt(t, 3)); L.men[1].face(t > 5.5 ? 'surprised' : 'neutral', 0, blinkAt(t, 5)); L.men[1].take(t - 5.5, .8); L.men[1].head.rotation.y = -.5 * eo(seg(t, 5.5, 5.75)); L.men[0].head.rotation.y = -.35 * eo(seg(t, 5.65, 5.95)); L.men[0].life(t, 4); L.men[1].life(t, 6);
      // Rourke: walks behind the camera during the ECU (seen only in the lenses), then stands by Adrian
      const walk = seg(t, 12.0, 14.2); const rz = t < 12 ? 2.4 : t < 14.4 ? .3 : 1.75, rx = t < 12 ? 1.4 : t < 14.4 ? lerp(.55, -1.15, walk) : .5; L.rkey.intensity = t >= 10.4 && t < 14.4 ? 3.2 : 0; L.rkey.position.set(rx + .15, 1.55, rz + .4); L.rourke.head.rotation.y = t < 14.4 ? 1.0 : 0;
      L.rourke.g.position.set(rx, 0, rz); L.rourke.g.rotation.y = t < 14.4 ? -Math.PI / 2 : -2.3; L.rourke.face(t > 13 && t < 14.4 ? 'accuse' : 'listen', talk('rourke', t), blinkAt(t, 7));
      const stepP = walk * 7 * Math.PI, walking = t >= 12 && t < 14.3; if (walking) L.rourke.g.position.y = Math.abs(Math.sin(stepP)) * .018; L.rourke.life(t, 8, walking ? .3 : 1); L.rourke.take(t - 13.1, .7);
      L.rourke.pose(walking ? { R: [.06 + Math.sin(stepP) * .25, .09, -.25], L: [.06 - Math.sin(stepP + .3) * .22, -.09, -.2] } : { R: [.05, .5, -1.3], L: [.06, -.09, -.15] });
      if (t < 1.3 || (t >= 10.4 && t < 17.6)) { L.adrian.glasses.visible = false; L.cube.position.copy(L.adrian.glasses.getWorldPosition(new T.Vector3())); L.cube.update(R, L.scene); L.adrian.glasses.visible = true; }
    } else if (sh.set === 'cell') {
      const C = st; tint = [1.05, 1.0, .92]; exposure = 1.1; C.beams.forEach((b) => (b.material.uniforms.t.value = t));
      const k = eio(seg(t, 19.0, 19.32)); C.bars.position.x = lerp(1.9, 0, Math.pow(seg(t, 19.0, 19.32), 2)); C.bars.position.x += Math.sin((t - 19.32) * 40) * .01 * Math.max(0, 1 - (t - 19.32) * 3) * (t > 19.32 ? 1 : 0);
      C.bulb.rotation.z = t > 19.32 ? Math.sin((t - 19.32) * 5) * .12 * Math.exp(-(t - 19.32) * .8) : 0;
      C.caleb.face(t > 19.32 && t < 19.9 ? 'surprised' : 'broken', 0, blinkAt(t, 9)); C.caleb.take(t - 19.32, 1.1); C.caleb.life(t, 3); C.caleb.head.rotation.x = .15 - (t > 19.32 ? Math.exp(-(t - 19.32) * 5) * .2 : 0); C.caleb.pose({ L: [.06, -.09, -.2], R: [.06, .09, -.2] });
      flash = t < 19.18 ? cl(1 - (t - 19.0) / .18) * .9 : 0;
    } else if (sh.set === 'paper') {
      const P = st; tint = [1.08, 1.0, .9]; exposure = 1.1; const f = seg(t, 21.2, 21.5), land = eo(f);
      P.sheet.rotation.set(-Math.PI / 2 + (1 - land) * .5, 0, (1 - land) * .35); P.sheet.position.set(lerp(.1, 0, land), lerp(1.0, .004, f * f) + (f >= 1 ? Math.max(0, Math.sin((t - 21.5) * 18) * .008 * Math.exp(-(t - 21.5) * 6)) : 0), lerp(-.1, 0, land));
      fade = cl((t - 24.75) / .25);
    } else if (sh.set === 'bath') {
      const B = st; tint = [1.05, .99, .92]; exposure = .78; const a = B.adrian;
      // keys fall onto the counter
      const kf = seg(t, 25.15, 25.5); B.keys.position.y = lerp(1.3, .915, kf * kf) + (kf >= 1 ? Math.abs(Math.sin((t - 25.5) * 16)) * .012 * Math.exp(-(t - 25.5) * 7) : 0); B.keys.rotation.y = .4 + (1 - kf) * 1.5;
      // glasses off 28.3-29.3: the hand comes up, takes them down and out of frame
      const g1 = eio(seg(t, 28.2, 28.7)), g2 = eio(seg(t, 28.8, 29.4)), off = t > 28.75;
      a.pose({ R: [lerp(.06, -1.2, g1) + g2 * 1.1, lerp(.09, .3, g1), lerp(-.15, -2.2, g1) + g2 * 1.9], L: [.04, -.09, -.2] });
      if (off) { const hp = a.arm.R.hand.getWorldPosition(new T.Vector3()); a.head.worldToLocal(hp); a.glasses.position.copy(hp); a.glasses.position.z += .03; } else a.glasses.position.set(0, -.005, .235 * .93);
      a.glasses.visible = t < 29.35; a.face(t > 29 ? (t > 37.6 ? 'surprised' : 'open') : 'neutral', 0, t > 29 && t < 35 ? blinkAt(t, 11) : 0); a.take(t > 37.6 ? t - 37.6 : t - 29.05, .9); a.life(t, 1); a.head.rotation.x = t > 33 && t < 35.5 ? .35 : 0;
      // the tap: handle turns at 33.5, water runs, steam; the fog climbs the mirror from 35.4; letters 36.2-38.6
      B.handle.rotation.y = -eio(seg(t, 33.4, 33.8)) * 1.2; B.stream.visible = t > 33.75; B.stream.scale.x = B.stream.scale.z = 1 + Math.sin(t * 40) * .06;
      const steam = seg(t, 33.9, 36); B.puffs.forEach((p) => { const i = p.userData.i, k = ((t * .22 + i / 18) % 1); p.position.set(Math.sin(i * 2.3 + t * .4) * .12 * (1 + k), .95 + k * .9, -.3 + Math.cos(i * 1.7) * .1 - k * .15); p.material.opacity = .45 * Math.sin(k * Math.PI) * steam; p.scale.setScalar(.6 + k * 1.8); p.lookAt(cam.position); });
      const wk = eio(seg(t, 33.8, 35.0)); B.water.material.uniforms.t.value = t; B.water.material.uniforms.a.value = wk; B.water.position.y = .945 + .035 * wk; B.glow.material.uniforms.t.value = t; B.glow.material.uniforms.a.value = wk; B.beams.forEach((b) => (b.material.uniforms.t.value = t));
      B.fog.material.uniforms.t.value = t; B.fog.material.uniforms.lvl.value = eio(seg(t, 34.8, 37.0));
      const lk = seg(t, 36.7, 38.9); if (B._lk !== lk) { drawLetters(B.mask, lk); B.maskT.needsUpdate = true; B._lk = lk; }
      fade = t > 39.55 && !card ? 1 : 0; if (card) exposure = .42; B.povHide.forEach((o) => (o.visible = !sh.pov));
    }
    const su = comp.rp.ssaoMaterial.uniforms; su.cameraNear.value = cam.near; su.cameraFar.value = cam.far; su.cameraProjectionMatrix.value.copy(cam.projectionMatrix); su.cameraInverseProjectionMatrix.value.copy(cam.projectionMatrixInverse);
    PW.lensMat.envMap = sh.set === 'lineup' ? S.lineup.cubeTex : S.bath.scene.environment; PW.lensMat.needsUpdate = true; const LK = { lineup: ['#8fb6ff', 1.1, .3], cell: ['#ffb070', .8, .32], paper: ['#ffd9a8', .3, .25], bath: ['#ffe2c4', .5, .4] }[sh.set]; PW.look.rim.value.set(LK[0]); PW.look.rimK.value = LK[1]; PW.look.sss.value = LK[2];
    comp.rp.scene = st.scene; grade.uniforms.exposure.value = exposure; grade.uniforms.tint.value.set(...tint); grade.uniforms.flash.value = flash; grade.uniforms.fade.value = fade; grade.uniforms.seed.value = (t * 30) % 91;
    comp.render();
  };
})();
