// The Perfect Witness: shared 3D engine for every part. A part file registers PWE.part = { duration, cardAt, cardFreeze, build(ctx), shots, update(t, shot, ctx) }.
// update returns { exposure, tint, flash, fade, rim: [colour, k, sss], env } for the frame. Everything is a function of t alone.
(function () {
  const T = THREE, PW = window.PW, PWE = (window.PWE = {});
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
  const causticGLSL = `float caus(vec2 uv, float t){ vec2 p = mod(uv * 6.2831853, 6.2831853) - 250.0; vec2 i = p; float c = 1.0; float inten = .005;
      for (int n = 0; n < 5; n++) { float tt = t * (1.0 - (3.5 / float(n + 1))); i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
        c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten))); }
      c /= 5.0; c = 1.17 - pow(max(c, 0.0), 1.4); c = pow(abs(c), 8.0); return (c > 1e3 || c != c) ? 1.0 : clamp(c, 0.0, 1.0); }`;
  const blinkAt = (t, s) => { const p = (t * .31 + s * .43) % 1; return p < .04 ? 1 : 0; };
  function talk(id, t) { const L = PWE.LINES; if (!L) return 0; for (const k in L) { const l = L[k]; if (l.who === id && t >= l.t && t < l.t + l.d) return l.env[Math.min(l.env.length - 1, Math.floor((t - l.t) * 30))] || 0; } return 0; }
  function shake(t, t0, amp = .03, dur = .5) { const k = seg(t, t0, t0 + dur); if (k <= 0 || k >= 1) return [0, 0]; const a = amp * (1 - k) * (1 - k); return [Math.sin(t * 90) * a, Math.cos(t * 77) * a]; }
  const mood = (t, keys) => { let m = keys[0][1], t0 = -9; for (const [kt, km] of keys) if (t >= kt) { m = km; t0 = kt; } return [m, t - t0]; };
  PWE.lib = { T, PW, cl, seg, eo, eio, lerp, L3, cv, tex, procTex, mix, TX, M, at, box, plane, shadowed, beam, causticGLSL, blinkAt, talk, shake, mood };
  let R, comp, bloom, grade, cam, S = {}, built = false, env = null;
  const W = 1080, H = 1920;
  PWE.build = function (canvas) {
    R = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false);
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping; R.outputEncoding = T.LinearEncoding;
    cam = new T.PerspectiveCamera(40, W / H, .05, 40);
    comp = new T.EffectComposer(R); comp.setSize(W, H);
    const ssao = new T.SSAOPass(new T.Scene(), cam, W, H); ssao.kernelSize = 16; ssao.generateSampleKernel(); ssao.kernelRadius = .25; ssao.minDistance = .0005; ssao.maxDistance = .09;
    ssao.beautyRenderTarget.dispose(); ssao.beautyRenderTarget = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType });
    ssao.overrideVisibility = function () { const cache = this._visibilityCache; this.scene.traverse((o) => { cache.set(o, o.visible); if (o.isPoints || o.isLine || o.isReflector || (o.material && (o.material.transparent || o.material.blending === T.AdditiveBlending))) o.visible = false; }); };
    comp.addPass(ssao); comp.rp = ssao;
    bloom = new T.UnrealBloomPass(new T.Vector2(W / 2, H / 2), .55, .5, 1.1); comp.addPass(bloom);
    grade = new T.ShaderPass({ uniforms: { tDiffuse: { value: null }, exposure: { value: 1 }, tint: { value: new T.Vector3(1, 1, 1) }, seed: { value: 0 }, vig: { value: .5 }, fade: { value: 0 }, flash: { value: 0 }, sat: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float exposure; uniform vec3 tint; uniform float seed; uniform float vig; uniform float fade; uniform float flash; uniform float sat; varying vec2 vUv;
        vec3 aces(vec3 x){ const float a=2.51,b=.03,c=2.43,d=.59,e=.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.,1.); }
        float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453); }
        void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb * exposure * tint; c = aces(c * .8); c = pow(c, vec3(1./2.2)); c = mix(vec3(dot(c, vec3(.299,.587,.114))), c, sat);
          float d = distance(vUv, vec2(.5,.47)); c *= 1. - vig*smoothstep(.3,.9,d); c += (h(vUv*1000.)-.5)*.04; c = mix(c, vec3(1.), flash); c *= 1.-fade; gl_FragColor = vec4(c,1.); }` });
    comp.addPass(grade);
    const pm = new T.PMREMGenerator(R); env = pm.fromScene(new T.RoomEnvironment(), .04).texture;
    const ctx = { R, cam, S, env, lib: PWE.lib }; PWE.ctx = ctx; PWE.part.build(ctx); built = true;
  };
  PWE.render = function (t) {
    if (!built) return; const P = PWE.part; t = cl(t, 0, P.duration); const card = t >= P.cardAt; if (card) t = P.cardFreeze;
    const sh = P.shots.find((s) => t >= s.a && t < s.b) || P.shots[P.shots.length - 1], st = S[sh.set];
    const c = sh.cam(t); cam.up.set(...(c.up || [0, 1, 0])); cam.fov = c.fov; cam.position.set(...c.p); cam.lookAt(...c.l); cam.updateProjectionMatrix();
    const o = Object.assign({ sat: 1, exposure: 1, tint: [1, 1, 1], flash: 0, fade: 0, rim: ['#ffffff', .4, .3], env }, P.update(t, sh, PWE.ctx, card) || {});
    if (sh.frame) PWE.frameRig(cam, P.rig(sh.frame.who), sh.frame, seg(t, sh.a, sh.b));
    if (card) { o.exposure *= .42; o.fade = 0; o.flash = 0; }
    const su = comp.rp.ssaoMaterial.uniforms; su.cameraNear.value = cam.near; su.cameraFar.value = cam.far; su.cameraProjectionMatrix.value.copy(cam.projectionMatrix); su.cameraInverseProjectionMatrix.value.copy(cam.projectionMatrixInverse);
    if (PW.lensMat) { PW.lensMat.envMap = o.env; PW.lensMat.needsUpdate = true; }
    PW.look.rim.value.set(o.rim[0]); PW.look.rimK.value = o.rim[1]; PW.look.sss.value = o.rim[2];
    comp.rp.scene = st.scene; grade.uniforms.exposure.value = o.exposure; grade.uniforms.tint.value.set(...o.tint); grade.uniforms.flash.value = o.flash; grade.uniforms.fade.value = o.fade; grade.uniforms.sat.value = o.sat; grade.uniforms.seed.value = (t * 30) % 91;
    comp.render();
  };
  // frame a character: f = { who, d (distance), yaw (radians round from the face, + = their left), pitch (up, in units of d), dy (target offset from the eyes: -.5 chest, -.9 hands),
  //   fov, push (0..1 of d closed over the shot), head (true: follow the head's own turn), side (sideways offset of the target), target (a THREE.Object3D to aim at instead) }
  PWE.frameRig = function (cam, rig, f, k) {
    rig.g.updateMatrixWorld(true); const tg = new THREE.Vector3(), q = new THREE.Quaternion();
    if (f.target) f.target.getWorldPosition(tg); else { rig.head.getWorldPosition(tg); tg.y += -.015 * rig.g.scale.y + (f.dy || 0); }
    (f.head ? rig.head : rig.g).getWorldQuaternion(q); const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q); fwd.y = 0; fwd.normalize();
    const dir = fwd.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), f.yaw || 0), side = new THREE.Vector3(fwd.z, 0, -fwd.x);
    if (f.side) tg.add(side.multiplyScalar(f.side)); const d = f.d * (1 - (f.push || 0) * (1 - Math.pow(1 - cl(k), 3)));
    cam.fov = f.fov || 32; cam.up.set(0, 1, 0); cam.position.copy(tg).add(dir.multiplyScalar(d)); cam.position.y += (f.pitch || 0) * d; cam.lookAt(tg); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  };
  PWE.cam = () => cam; PWE.S = S;
})();
