// The Perfect Witness: toy-figure cast in three.js, modelled from the character sheets.
// Big round heads with painted faces (half-lidded eyes, tiny c-nose, blush), thin necks, stick limbs, cloth with a knit
// normal map, sculpted hair with a strand normal map. PW.char(id) -> rig { g, head, face(expr, talk, blink), arm.L/R, pose(name, k) }.
(function () {
  const T = THREE, PW = (window.PW = window.PW || {}); T.ColorManagement.legacyMode = false;
  // ---------- seeded noise ----------
  const hash = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
  function vn(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  PW.fbm = (x, y, s = 0, o = 5) => { let f = 0, a = .5, fr = 1; for (let i = 0; i < o; i++) { f += a * vn(x * fr, y * fr, s + i * 17); fr *= 2; a *= .5; } return f; };
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // height field -> normal map (Sobel)
  function normalFrom(hf, S, k = 2) { const c = cv(S, S), x = c.getContext('2d'), im = x.createImageData(S, S), g = (i, j) => hf[((j + S) % S) * S + ((i + S) % S)];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const dx = g(i + 1, j) - g(i - 1, j), dy = g(i, j + 1) - g(i, j - 1); let nx = -dx * k, ny = -dy * k, nz = 1, l = Math.hypot(nx, ny, nz), o = (j * S + i) * 4;
      im.data[o] = (nx / l * .5 + .5) * 255; im.data[o + 1] = (ny / l * .5 + .5) * 255; im.data[o + 2] = (nz / l * .5 + .5) * 255; im.data[o + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
  const NM = {};
  PW.normal = function (kind) { if (NM[kind]) return NM[kind]; const S = 256, hf = new Float32Array(S * S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = i / S, v = j / S; let h = 0;
      if (kind === 'knit') h = Math.abs(Math.sin(u * Math.PI * 48)) * .6 + Math.abs(Math.sin(v * Math.PI * 64 + Math.sin(u * Math.PI * 48) * 1.2)) * .4;
      else if (kind === 'leather') h = PW.fbm(u * 24, v * 24, 3, 4) * .9 + PW.fbm(u * 60, v * 60, 9, 2) * .3;
      else if (kind === 'wool') h = PW.fbm(u * 40, v * 40, 5, 3) * .5 + Math.abs(Math.sin((u + v) * Math.PI * 70)) * .3;
      else if (kind === 'hair') h = PW.fbm(u * 90, v * 3, 7, 3) * .8 + Math.sin(u * Math.PI * 160) * .15;
      else if (kind === 'skin') h = PW.fbm(u * 50, v * 50, 2, 3) * .12;
      hf[j * S + i] = h; }
    return (NM[kind] = normalFrom(hf, S, kind === 'hair' ? 3 : 2)); };
  const RM = {}; PW.rough = function (kind) { if (RM[kind]) return RM[kind]; const S = 128, c = cv(S, S), x = c.getContext('2d'), im = x.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const v = PW.fbm(i / S * 16, j / S * 16, 21, 4), k = (j * S + i) * 4, r = kind === 'leather' ? .3 + .5 * v : .75 + .25 * v; im.data[k] = im.data[k + 1] = im.data[k + 2] = r * 255; im.data[k + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return (RM[kind] = t); };
  const cloth = (color, kind = 'knit', rep = 4, o = {}) => { const n = PW.normal(kind).clone(); n.needsUpdate = true; n.repeat.set(rep, rep); const rm = PW.rough(kind).clone(); rm.needsUpdate = true; rm.repeat.set(rep / 2, rep / 2); o = { roughnessMap: rm, ...o };
    return new T.MeshStandardMaterial({ color, roughness: kind === 'leather' ? 1.0 : 1.0, normalMap: n, normalScale: new T.Vector2(.6, .6), ...o }); };
  PW.cloth = cloth;
  // ---------- the cast ----------
  const CAST = {
    adrian: { skin: '#E9C6A8', hair: '#3A2418', style: 'quiff', coat: '#C29A62', coatKind: 'wool', inner: '#1F5C57', innerKind: 'knit', trousers: '#262830', shoes: '#4A2C1C', moon: 1, glasses: 'dark', longCoat: true, lapels: true, turtle: true, h: 1.0 },
    caleb: { skin: '#C4905F', hair: '#121010', style: 'bowl', coat: '#5A3A22', coatKind: 'leather', inner: '#8A9099', innerKind: 'knit', trousers: '#283A5E', shoes: '#6A4024', scar: 1, fox: 1, lapels: true, hood: true, h: .97 },
    rourke: { skin: '#ECCDB3', hair: '#C9AB68', style: 'swoop', coat: '#22305A', coatKind: 'wool', inner: '#E2E4E8', innerKind: 'knit', trousers: '#1C2438', shoes: '#111', badge: 1, lapels: true, longCoat: false, h: 1.02 },
    nina: { skin: '#E9C6A8', hair: '#3A2418', style: 'bun', coat: '#8CC9BA', coatKind: 'knit', inner: '#8CC9BA', trousers: '#E4DCCB', shoes: '#C05A3A', moon: 1, scarf: 1, h: .96 },
    elena: { skin: '#EFD6C2', hair: '#6E1612', style: 'bob', coat: '#7C1A2C', coatKind: 'knit', inner: '#7C1A2C', trousers: null, skirt: 1, legs: '#EFD6C2', shoes: '#111', lips: 1, h: .95 },
    elenacoat: { skin: '#EFD6C2', hair: '#6E1612', style: 'bob', coat: '#2A2A31', coatKind: 'wool', inner: '#7C1A2C', innerKind: 'knit', trousers: null, legs: '#EFD6C2', shoes: '#111', lips: 1, longCoat: true, lapels: true, bracelet: 1, h: .95 },
    adamkid: { skin: '#E9C6A8', hair: '#3A2418', style: 'short', coat: '#2F4A6E', coatKind: 'wool', inner: '#D9D2C0', trousers: '#4A3A30', shoes: '#4A2C1C', moon: 1, h: .56, headK: 1.32 },
    ninakid: { skin: '#E9C6A8', hair: '#3A2418', style: 'bun', coat: '#8CC9BA', coatKind: 'wool', inner: '#8CC9BA', trousers: '#E4DCCB', shoes: '#C05A3A', moon: 1, scarf: 1, h: .54, headK: 1.34 },
    ex1: { skin: '#E3B48E', hair: '#8A4A22', style: 'short', coat: '#4F6B4A', coatKind: 'wool', inner: '#C9C2B0', trousers: '#3A3A40', shoes: '#222', h: 1.03 },
    ex2: { skin: '#B07A54', hair: '#1A1A1A', style: 'buzz', coat: '#7A7F88', coatKind: 'knit', inner: '#7A7F88', trousers: '#2E3340', shoes: '#333', h: .99 },
  };
  PW.CAST = CAST;
  // 09 Fresnel rim light and 06 subsurface scattering (skin): patched into the standard shader.
  PW.look = { rim: { value: new T.Color('#8fb6ff') }, rimK: { value: .5 }, sss: { value: .3 }, sssCol: { value: new T.Color('#ff5a3c') } };
  PW.enhance = function (mat, skin) {
    if (!mat || !mat.isMeshStandardMaterial || mat.userData.pw) return; mat.userData.pw = 1;
    mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { pwRim: PW.look.rim, pwRimK: PW.look.rimK, pwSSS: PW.look.sss, pwSSSCol: PW.look.sssCol });
      sh.fragmentShader = 'uniform vec3 pwRim; uniform float pwRimK; uniform float pwSSS; uniform vec3 pwSSSCol;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float pwNV = clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0);
        totalEmissiveRadiance += pwRim * pwRimK * pow(1.0 - pwNV, 3.0) * (0.35 + 0.65 * diffuseColor.rgb);
        ${skin ? '// light bleeding through thin edges (ears, cheeks, the silhouette): a wrapped red scatter term\n        totalEmissiveRadiance += pwSSSCol * pwSSS * pow(1.0 - pwNV, 1.6) * diffuseColor.rgb;' : ''}`); };
    mat.customProgramCacheKey = () => 'pw' + (skin ? 's' : 'c');
  };

  // ---------- faces ----------
  const faceCache = {};
  function faceTex(id, expr, talk, blink, look = 0) {
    const c0 = CAST[id], key = `${id}|${expr}|${Math.round(talk * 4)}|${blink > .5 ? 1 : 0}|${Math.round(look * 4)}`; if (faceCache[key]) return faceCache[key];
    const c = cv(1024, 512), x = c.getContext('2d'); x.fillStyle = c0.skin; x.fillRect(0, 0, 1024, 512);
    // soft skin variation
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${i % 2 ? '255,230,215' : '190,130,110'},${.025})`; x.beginPath(); x.arc(hash(i, 1, 3) * 1024, hash(i, 2, 3) * 512, 20 + hash(i, 3, 3) * 60, 0, 7); x.fill(); }
    const cx = 512, ey = 266, gap = 58, ink = '#1A1412', brow = c0.style === 'swoop' ? '#8F7240' : '#3A2A22';
    const E = { neutral: { lid: .42, bA: 0, bY: 0, m: 'line' }, calm: { lid: .5, bA: 0, bY: 0, m: 'line' }, accuse: { lid: .5, bA: .35, bY: 6, m: 'frown' }, angry: { lid: .35, bA: .45, bY: 8, m: 'shout' },
      shout: { lid: .1, bA: -.3, bY: -6, m: 'shout' }, surprised: { lid: 0, bA: -.25, bY: -10, m: 'o' }, broken: { lid: .45, bA: -.35, bY: 0, m: 'frown' }, smug: { lid: .5, bA: .1, bY: 2, m: 'smirk' },
      sad: { lid: .5, bA: -.3, bY: 0, m: 'frown' }, smile: { lid: .45, bA: 0, bY: 0, m: 'smile' }, open: { lid: .15, bA: -.1, bY: -4, m: 'line' }, fear: { lid: -.05, bA: -.4, bY: -12, m: 'line' }, asleep: { lid: .42, bA: 0, bY: 2, m: 'line' } }[expr] || { lid: .42, bA: 0, bY: 0, m: 'line' };
    // blush
    [-1, 1].forEach((s) => { const g = x.createRadialGradient(cx + s * 98, 302, 0, cx + s * 98, 302, 34); g.addColorStop(0, 'rgba(236,120,110,.42)'); g.addColorStop(1, 'rgba(236,120,110,0)'); x.fillStyle = g; x.fillRect(cx + s * 98 - 40, 262, 80, 80); });
    // eyes: small black almonds under a heavy upper lid (the sheets' sleepy look)
    [-1, 1].forEach((s) => { const ex = cx + s * gap;
      if (blink > .5) { x.strokeStyle = ink; x.lineWidth = 4; x.beginPath(); x.moveTo(ex - 13, ey); x.quadraticCurveTo(ex, ey + 5, ex + 13, ey); x.stroke(); return; }
      const px = ex + look * 7; if (E.lid < 0) { x.fillStyle = '#F6F1EA'; x.beginPath(); x.ellipse(ex, ey - 2, 17, 15, 0, 0, 7); x.fill(); }
      x.fillStyle = ink; x.beginPath(); x.ellipse(px, ey, E.lid < 0 ? 9 : 13, E.lid < 0 ? 9 : 12, 0, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(px + s * -3 + 3, ey - 4, 2.6, 0, 7); x.fill();
      const lidY = ey - 10 + 20 * Math.max(E.lid, -.4) - (E.lid < 0 ? 8 : 0); x.fillStyle = c0.skin; x.fillRect(ex - 16, ey - 24, 32, lidY - (ey - 24));
      x.strokeStyle = ink; x.lineWidth = 3.2; x.beginPath(); x.moveTo(ex - 15, lidY + 1 + (E.bA > .2 ? s * -3 : 0)); x.quadraticCurveTo(ex, lidY - 2, ex + 15, lidY + 1 + (E.bA > .2 ? s * 3 : 0)); x.stroke();
      // brows
      x.strokeStyle = brow; x.lineWidth = 4; x.lineCap = 'round'; const by = 224 + E.bY; x.beginPath(); x.moveTo(ex - 15, by + s * E.bA * -14 * -1 * (s > 0 ? 1 : -1)); x.lineTo(ex + 15, by + s * E.bA * 14 * (s > 0 ? 1 : -1) * -1); x.stroke(); });
    // nose: a tiny c
    x.strokeStyle = '#9A6A52'; x.lineWidth = 3; x.beginPath(); x.arc(cx + 3, 296, 7, 1.9, 4.6); x.stroke();
    // mouth
    const mx = cx, my = 336, lip = c0.lips ? '#B01E2A' : '#B0504A';
    if (talk > .12 || E.m === 'shout' || E.m === 'o') { const h = E.m === 'shout' ? 16 + 16 * talk : E.m === 'o' ? 14 : 5 + 17 * talk, w = E.m === 'shout' ? 22 : E.m === 'o' ? 9 : 11 + 6 * talk;
      x.fillStyle = '#4A1618'; x.beginPath(); x.ellipse(mx, my + h * .35, w, h * .55, 0, 0, 7); x.fill(); x.fillStyle = '#C5605A'; x.beginPath(); x.ellipse(mx, my + h * .6, w * .6, h * .22, 0, 0, 7); x.fill(); }
    else { x.strokeStyle = lip; x.lineWidth = 4.5; x.lineCap = 'round'; x.beginPath();
      if (E.m === 'smile') { x.moveTo(mx - 16, my - 2); x.quadraticCurveTo(mx, my + 12, mx + 16, my - 2); }
      else if (E.m === 'frown') { x.moveTo(mx - 13, my + 6); x.quadraticCurveTo(mx, my - 4, mx + 13, my + 6); }
      else if (E.m === 'smirk') { x.moveTo(mx - 12, my + 2); x.quadraticCurveTo(mx + 4, my + 6, mx + 16, my - 4); }
      else { x.moveTo(mx - 10, my + 1); x.lineTo(mx + 10, my + 1); } x.stroke(); }
    // marks: the moon beside the ear (right side), Caleb's scar
    if (c0.moon) { x.strokeStyle = '#9C4A3A'; x.lineWidth = 5; x.beginPath(); x.arc(cx + 196, 282, 11, 1.2, 5.1); x.stroke(); }
    if (c0.scar) { x.strokeStyle = '#A8382E'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx + 84, 196); x.quadraticCurveTo(cx + 90, 230, cx + 80, 262); x.stroke(); x.beginPath(); x.moveTo(cx + 108, 300); x.lineTo(cx + 100, 318); x.stroke(); }
    const t = new T.CanvasTexture(c); t.anisotropy = 8; t.encoding = T.sRGBEncoding; return (faceCache[key] = t);
  }
  // ---------- hair: a shell pushed out where the style has hair, tucked inside the head elsewhere ----------
  function hairGeo(style, r) {
    const g = new T.SphereGeometry(r * 1.0, 96, 64), p = g.attributes.position, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const lat = Math.asin(v.y) * 180 / Math.PI, lon = Math.atan2(v.x, v.z) * 180 / Math.PI;   // lon 0 = face
      const front = Math.cos(lon * Math.PI / 180), side = Math.sin(lon * Math.PI / 180); let line, puff = 0;   // line = lowest latitude with hair here
      if (style === 'quiff') { line = front > .3 ? 33 - side * 4 : Math.abs(side) > .8 ? 8 - (1 - Math.abs(side)) * 60 : -22 + Math.max(0, front) * 40; puff = Math.max(0, front) * Math.max(0, (lat - 35) / 55) * .22 + PW.fbm(lon * .05, lat * .05, 4, 3) * .05; }
      else if (style === 'bowl') { line = front > .35 ? 18 : -22 + Math.max(0, front) * 60; puff = .02; }
      else if (style === 'swoop') { line = front > .3 ? 24 + side * 10 : -26 + front * 40; puff = Math.max(0, front) * Math.max(0, (lat - 25) / 60) * .12 + Math.max(0, side) * .04; }
      else if (style === 'bun' || style === 'short') { line = front > .35 ? 28 : -24 + Math.max(0, front) * 40; puff = .02; }
      else if (style === 'bob') { line = front > .55 ? 30 + side * 14 : -62 + Math.max(0, front) * 40; puff = .06 * Math.max(0, 1 - Math.abs(lat + 20) / 60); }
      else if (style === 'buzz') { line = front > .4 ? 30 : -18; puff = -.045; }
      puff *= Math.min(1, Math.max(0, (88 - lat) / 22)); const k = Math.min(1, Math.max(0, (lat - line) / 5)), rr = r * (.9 + k * (.175 + puff + PW.fbm(lon * .2, lat * .06, 11, 2) * .025));
      p.setXYZ(i, v.x * rr, v.y * rr, v.z * rr); }
    g.computeVertexNormals(); return g;
  }
  // ---------- body parts ----------
  const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .6, ...o });
  function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
  function lathe(profile, open = 0, segs = 48) { const pts = profile.map(([r, y]) => new T.Vector2(r, y)); const g = new T.LatheGeometry(pts, segs, Math.PI / 2 + open / 2, Math.PI * 2 - open); g.computeVertexNormals(); return g; }
  PW.char = function (id) {
    const c = CAST[id], g = new T.Group(), S = c.h * 1.7 / 830;   // sheet px -> metres
    const root = new T.Group(); g.add(root); root.scale.setScalar(c.h);
    const skinM = new T.MeshPhysicalMaterial({ color: c.skin, roughness: .55, sheen: .5, sheenColor: new T.Color('#ff9c88'), sheenRoughness: .6 });
    // legs and shoes
    const legM = c.trousers ? cloth(c.trousers, 'knit', 3) : skinM;
    const legs = {};
    [-1, 1].forEach((s) => { const hip = new T.Group(); hip.position.set(s * .062, .56, 0); root.add(hip); legs[s < 0 ? 'L' : 'R'] = hip;
      hip.add(mesh(new T.CylinderGeometry(.037, .034, .52, 16), legM, 0, -.26, 0));
      const sh = mesh(new T.SphereGeometry(.05, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), M(c.shoes, { roughness: .3 }), 0, -.54, .025); sh.scale.set(1, .85, 1.55); hip.add(sh);
      hip.add(mesh(new T.CylinderGeometry(.052, .052, .012, 20), M('#151515'), 0, -.554, .025)); });
    // torso: inner layer, then the coat (open at the front where it has lapels)
    const torsoTop = 1.14, hem = c.longCoat ? .4 : c.skirt ? .5 : .56;
    const inner = mesh(lathe([[.001, torsoTop + .02], [.1, torsoTop + .01], [.175, torsoTop - .05], [.19, torsoTop - .16], [.185, .62], [.17, .55], [.001, .545]]), cloth(c.inner, c.innerKind || 'knit', 5)); inner.scale.z = .72; root.add(inner);
    if (c.trousers) { const hip = mesh(new T.CylinderGeometry(.168, .16, .1, 32), legM, 0, .56, 0); hip.scale.z = .72; root.add(hip); }
    const coatProfile = [[.001, torsoTop + .035], [.11, torsoTop + .025], [.195, torsoTop - .04], [.21, torsoTop - .16], [.205, .8], [c.skirt ? .25 : .215, hem + .04], [c.skirt ? .26 : .22, hem]];
    const coat = mesh(lathe(coatProfile, c.lapels ? .7 : 0), cloth(c.coat, c.coatKind, c.coatKind === 'leather' ? 3 : 5, { side: T.DoubleSide })); coat.scale.z = .74; root.add(coat);
    if (c.lapels) [-1, 1].forEach((s) => { const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(s * .07, -.02); sh.lineTo(s * .02, -.24); sh.lineTo(0, -.2); const l = mesh(new T.ExtrudeGeometry(sh, { depth: .008, bevelEnabled: false }), cloth(c.coat, c.coatKind, 2)); l.position.set(s * .05, torsoTop - .02, .148); l.rotation.y = s * -.25; root.add(l); });
    if (c.turtle) root.add(mesh(new T.CylinderGeometry(.06, .07, .07, 24), cloth(c.inner, 'knit', 3), 0, torsoTop + .04, 0));
    if (c.hood) { const hd = mesh(new T.TorusGeometry(.085, .03, 12, 24), cloth(c.inner, 'knit', 2), 0, torsoTop + .02, -.01); hd.rotation.x = Math.PI / 2; root.add(hd); }
    if (c.scarf) { const sc = mesh(new T.TorusGeometry(.07, .035, 12, 24), cloth('#C8232B', 'knit', 3), 0, torsoTop + .04, 0); sc.rotation.x = Math.PI / 2; root.add(sc); root.add(mesh(new T.BoxGeometry(.06, .3, .025), cloth('#C8232B', 'knit', 2), .05, torsoTop - .13, .14)); }
    if (c.badge) { const b = mesh(new T.CylinderGeometry(.018, .018, .008, 24), M('#D8A82A', { metalness: .9, roughness: .25 }), .1, torsoTop - .14, .16); b.rotation.x = Math.PI / 2; root.add(b); root.add(mesh(new T.SphereGeometry(.008, 10, 8), M('#1E3C8C', { roughness: .2 }), .1, torsoTop - .14, .166)); }
    let fox = null;
    if (c.fox) { root.add(mesh(new T.TorusGeometry(.09, .0025, 6, 32, Math.PI), M('#111'), 0, torsoTop - .02, .12).rotateZ(Math.PI)); fox = foxHalf(1); fox.position.set(0, torsoTop - .14, .155); fox.scale.setScalar(.55); root.add(fox); }
    // neck and head
    const neck = mesh(new T.CylinderGeometry(.036, .04, .2, 16), skinM, 0, torsoTop + .1, 0); root.add(neck);
    const head = new T.Group(); head.position.set(0, 1.45 + ((c.headK || 1) - 1) * .2, 0); root.add(head); const HK = c.headK || 1; head.scale.setScalar(HK);
    const R = .235, faceM = new T.MeshPhysicalMaterial({ map: faceTex(id, 'neutral', 0, 0), roughness: .55, sheen: .45, sheenColor: new T.Color('#ff9c88'), sheenRoughness: .6, normalMap: PW.normal('skin'), normalScale: new T.Vector2(.2, .2) });
    const skull = mesh(new T.SphereGeometry(R, 72, 48), faceM); skull.scale.set(1.0, .94, .97); skull.rotation.y = -Math.PI / 2; head.add(skull);
    [-1, 1].forEach((s) => { const e = mesh(new T.SphereGeometry(.04, 16, 12), skinM, s * R * .98, -.01, -.01); e.scale.set(.5, 1, .8); head.add(e); });
    const hn = PW.normal('hair').clone(); hn.needsUpdate = true; hn.repeat.set(3, 1);
    const hair = mesh(hairGeo(c.style, R), new T.MeshStandardMaterial({ color: c.hair, roughness: .42, normalMap: hn, normalScale: new T.Vector2(1.2, 1.2) })); hair.scale.copy(skull.scale); head.add(hair);
    if (c.style === 'bun') head.add(mesh(new T.SphereGeometry(.09, 24, 18), hair.material, 0, R * 1.02, -.04));
    // glasses
    let glasses = null;
    if (c.glasses) { glasses = new T.Group(); const rim = M('#2A2A2A', { metalness: .85, roughness: .3 });
      PW.lensMat = PW.lensMat || new T.MeshStandardMaterial({ color: '#4a4a4a', metalness: 1, roughness: .05, envMapIntensity: 2.2 });
      [-1, 1].forEach((s) => { const lens = mesh(new T.SphereGeometry(.115, 40, 12, 0, Math.PI * 2, 0, .55), PW.lensMat, s * .085, 0, -.019); lens.rotation.x = Math.PI / 2; lens.scale.set(1, .3, 1); glasses.add(lens);
        const t = mesh(new T.TorusGeometry(.06, .0055, 10, 40), rim, s * .085, 0, .012); glasses.add(t);
        const arm = mesh(new T.BoxGeometry(.006, .006, .24), rim, s * .17, .01, -.11); glasses.add(arm); });
      glasses.add(mesh(new T.TorusGeometry(.028, .004, 8, 16, Math.PI), rim, 0, .012, .014));
      glasses.position.set(0, -.005, R * .93); head.add(glasses); }
    // arms: shoulder -> elbow -> hand (+ index finger)
    const armM = cloth(c.coat, c.coatKind, 3), arm = {};
    [-1, 1].forEach((s) => { const sh = new T.Group(); sh.position.set(s * .2, torsoTop - .08, 0); root.add(sh);
      sh.add(mesh(new T.CapsuleGeometry(.032, .2, 6, 12), armM, 0, -.12, 0));
      const el = new T.Group(); el.position.set(0, -.25, 0); sh.add(el); el.add(mesh(new T.CapsuleGeometry(.029, .19, 6, 12), armM, 0, -.11, 0));
      const hand = new T.Group(); hand.position.set(0, -.245, 0); el.add(hand); const palm = mesh(new T.SphereGeometry(.032, 16, 12), skinM); palm.scale.set(.8, 1, .7); hand.add(palm);
      const finger = mesh(new T.CapsuleGeometry(.009, .04, 4, 8), skinM, 0, -.05, .01); finger.visible = false; hand.add(finger);
      if (c.bracelet && s < 0) { const silver = M('#D8DCE2', { metalness: 1, roughness: .2 }); const br = mesh(new T.TorusGeometry(.034, .006, 8, 24), silver, 0, .03, 0); br.rotation.x = Math.PI / 2; hand.add(br);
        for (let b = 0; b < 4; b++) { const a2 = b * 1.3 - 1.6; hand.add(mesh(new T.SphereGeometry(.009, 10, 8), silver, Math.cos(a2) * .036, .018, Math.sin(a2) * .036)); } }
      arm[s < 0 ? 'L' : 'R'] = { sh, el, hand, palm, finger }; });
    const rig = { id, g, root, head, legs, skull, hair, glasses, arm, fox, neck,
      face(expr = 'neutral', talk = 0, blink = 0, look = 0) { const t = faceTex(id, expr, talk, blink, look); if (faceM.map !== t) { faceM.map = t; faceM.needsUpdate = true; } },
      // life: breathing and a small head drift, phase-shifted per character (never in unison)
      life(t, seed = 0, amt = 1) { const b = Math.sin(t * 2.1 + seed * 1.7); root.scale.set(c.h * (1 - .004 * b * amt), c.h * (1 + .009 * b * amt), c.h * (1 - .004 * b * amt)); head.rotation.z = Math.sin(t * .7 + seed) * .025 * amt; },
      // a take: anticipation squash, overshoot, settle (k = seconds since the mood changed)
      take(k, amt = 1) { const sy = k < 0 || k > 1.2 ? 1 : 1 - .07 * amt * Math.sin(Math.min(k, .08) / .08 * Math.PI) * (k < .08 ? 1 : 0) + .06 * amt * Math.sin((k - .08) * 15) * Math.exp(-(k - .08) * 6) * (k >= .08 ? 1 : 0), sx = 1 / Math.sqrt(sy); head.scale.set(sx * HK, sy * HK, sx * HK); },
      // sit: legs swing forward from the hip (toy-doll style) and the body drops onto the seat
      sit(k = 1) { legs.L.rotation.x = legs.R.rotation.x = -k * Math.PI / 2 * .92; root.position.y = -k * .12; },
      // walk: legs and arms swing in opposition, a small bob (phase in radians)
      walk(ph, amt = 1) { legs.L.rotation.x = Math.sin(ph) * .45 * amt; legs.R.rotation.x = -Math.sin(ph) * .45 * amt; root.position.y = Math.abs(Math.cos(ph)) * .015 * amt; },
      pose(p = {}) {   // p: {L:[shx, shz, elx], R:[...], finger: bool, flat: bool}
        ['L', 'R'].forEach((k) => { const a = arm[k], v = p[k] || [0.06, k === 'L' ? -.09 : .09, -.15]; a.sh.rotation.set(v[0], 0, v[1]); a.el.rotation.set(v[2], 0, 0); a.palm.scale.set(.8, 1, p.flat ? .35 : .7); });
        arm.R.finger.visible = !!p.finger; } };
    g.traverse((o) => { if (o.isMesh) { const m = o.material; PW.enhance(m, m === skinM || m === faceM); } });
    rig.pose({});
    return rig;
  };
  // half of the carved wooden fox (left or right), for keys and Caleb's cord
  function foxHalf(side = 1) { const g = new T.Group(), wood = new T.MeshStandardMaterial({ color: '#B2562A', roughness: .65, normalMap: PW.normal('leather'), normalScale: new T.Vector2(.3, .3) });
    const sh = new T.Shape(); sh.moveTo(0, .09); sh.lineTo(side * .07, .07); sh.lineTo(side * .05, -.02); sh.lineTo(0, -.1); sh.lineTo(0, .09);
    const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .018, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 }), wood); m.castShadow = true; g.add(m);
    const inner = new T.Shape(); inner.moveTo(0, .0); inner.lineTo(side * .04, .01); inner.lineTo(0, -.07); const w = new T.Mesh(new T.ShapeGeometry(inner), new T.MeshStandardMaterial({ color: '#EFE1C8', roughness: .8 })); w.position.z = .0235; g.add(w);
    const ear = new T.Shape(); ear.moveTo(side * .03, .08); ear.lineTo(side * .065, .075); ear.lineTo(side * .058, .11); const e = new T.Mesh(new T.ShapeGeometry(ear), new T.MeshStandardMaterial({ color: '#2A1A14' })); e.position.z = .0235; g.add(e);
    const eye = new T.Mesh(new T.SphereGeometry(.006, 8, 6), new T.MeshStandardMaterial({ color: '#111' })); eye.position.set(side * .028, .04, .024); g.add(eye); return g; }
  PW.foxHalf = foxHalf;
  // a kitchen knife, the blade wet along one edge
  PW.knife = function () { const g = new T.Group(), steel = new T.MeshStandardMaterial({ color: '#b8bec6', metalness: 1, roughness: .22 });
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(.042, 0); sh.quadraticCurveTo(.044, .15, .0, .26); sh.lineTo(0, 0);
    const blade = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .002, bevelEnabled: true, bevelSize: .001, bevelThickness: .001, bevelSegments: 1 }), steel); blade.castShadow = true; blade.position.set(-.021, .0, -.001); g.add(blade);
    const wet = new T.Mesh(new T.PlaneGeometry(.01, .17), new T.MeshPhysicalMaterial({ color: '#7a0a10', emissive: '#2a0204', roughness: .08, clearcoat: 1 })); wet.position.set(.004, .11, .0035); g.add(wet);
    const handle = new T.Mesh(new T.CylinderGeometry(.012, .014, .1, 16), new T.MeshStandardMaterial({ color: '#15110f', roughness: .5 })); handle.position.y = -.05; handle.scale.z = .6; handle.castShadow = true; g.add(handle);
    g.userData = { blade, wet }; return g; };
})();
