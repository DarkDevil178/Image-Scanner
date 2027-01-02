// Part 2: The Dream and the Knife. Sets: the dream forest, Adrian's flat + the corridor outside it.
(function () {
  const E = window.PWE, L = E.lib, { T, PW, cl, seg, eo, eio, lerp, L3, cv, tex, procTex, M, at, box, plane, shadowed, beam, blinkAt, talk, shake, mood } = L;
  const hsh = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  let F, A;   // sets
  // fog sheet: drifting noise, soft edges (10 volumetric fog)
  function fogSheet(w, h, col, op, sp) { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new T.Color(col) }, op: { value: op } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform vec3 c; uniform float op; varying vec2 vUv; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec2 p=vUv*vec2(${(w / 3).toFixed(1)},${(h / 3).toFixed(1)}); float d=n(p+vec2(t*${sp},0.))*.55+n(p*2.3-vec2(t*${sp * 1.7},t*.03))*.3+n(p*5.1+t*.05)*.15; float e=smoothstep(0.,.25,vUv.x)*smoothstep(1.,.75,vUv.x)*smoothstep(0.,.35,vUv.y)*smoothstep(1.,.6,vUv.y); gl_FragColor=vec4(c, op*e*smoothstep(.3,.8,d)); }` });
    const me = new T.Mesh(new T.PlaneGeometry(w, h), m); return me; }
  function forest() {
    const s = new T.Scene(); s.background = new T.Color('#7d969c'); s.fog = new T.FogExp2('#7d969c', .07);
    const snow = procTex(256, (u, v) => { const n = PW.fbm(u * 10, v * 10, 4, 5), d = PW.fbm(u * 60, v * 60, 9, 2); return { c: [224, 232, 236].map((q) => q * (.9 + .12 * n)), h: n * .8 + d * .2, r: .75 + .2 * d }; }, [12, 12]);
    s.add(plane(80, 80, M({ ...snow, roughness: .85 }), 0, 0, 0, 0, -Math.PI / 2));
    const bark = procTex(256, (u, v) => { const g = PW.fbm(u * 18, v * 3, 2, 5), r = Math.abs(Math.sin(u * 60 + g * 7)); return { c: [54, 40, 30].map((q) => q * (.35 + .8 * g) * (.6 + .5 * r)), h: r * .9 + g * .6, r: .95 }; }, [4, 6]);
    const barkM = M({ ...bark, roughness: 1, normalScale: new T.Vector2(2, 2) });
    const trees = [];
    for (let i = 0; i < 26; i++) { const a = hsh(i, 1) * Math.PI * 2, d = 2.2 + hsh(i, 2) * 14, x = Math.cos(a) * d, z = -Math.abs(Math.sin(a) * d) - 1.2 + (i % 5 === 0 ? 5 : 0); if (Math.abs(x) < 1.4 && z > -3) continue;
      const r = .55 + hsh(i, 3) * .7, tr = new T.Mesh(new T.CylinderGeometry(r * .8, r, 22, 28, 1), barkM); tr.position.set(x, 11, z); tr.castShadow = tr.receiveShadow = true; s.add(tr);
      const root = new T.Mesh(new T.CylinderGeometry(r, r * 1.6, 1.0, 28), barkM); root.position.set(x, .5, z); root.castShadow = root.receiveShadow = true; s.add(root); trees.push(tr); }
    // the moon behind the canopy: a cold key through the trees, god-rays (beams)
    const moon = shadowed(new T.DirectionalLight('#d6e6ff', 1.6), 2048, 9); moon.position.set(-6, 14, -10); moon.target.position.set(0, 0, 0); s.add(moon, moon.target);
    s.add(new T.HemisphereLight('#b8ccd4', '#5a6a70', .8));
    const rays = []; [[-2.5, -5, .3], [1.8, -8, -.25], [3.6, -3.5, .2], [-.6, -11, .1]].forEach(([x, z, r], i) => { const b = beam('#eaf4ff', .5, 1.6, 16, .05); b.position.set(x, 7, z); b.rotation.z = r; b.rotation.x = .15; s.add(b); rays.push(b); });
    const fogs = []; for (let i = 0; i < 7; i++) { const f = fogSheet(14, 3.2, '#dfe9ec', .55, .04 + i * .01); f.position.set((hsh(i, 5) - .5) * 4, .7 + hsh(i, 6) * 1.4, -1.5 - i * 2.2); s.add(f); fogs.push(f); }
    // falling snow (points)
    const N = 900, P = new Float32Array(N * 3), B = new Float32Array(N * 3); for (let i = 0; i < N; i++) { B[i * 3] = (hsh(i, 7) - .5) * 9; B[i * 3 + 1] = hsh(i, 8) * 6; B[i * 3 + 2] = -hsh(i, 9) * 10 + 2.5; }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(P, 3)); const dot = cv(64, 64), dx = dot.getContext('2d'), gr = dx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); dx.fillStyle = gr; dx.fillRect(0, 0, 64, 64);
    const flakes = new T.Points(sg, new T.PointsMaterial({ size: .035, map: tex(dot), transparent: true, depthWrite: false, color: '#ffffff' })); s.add(flakes);
    const adam = PW.char('adamkid'), nina = PW.char('ninakid'); s.add(adam.g, nina.g);
    // a loose scarf tail that flutters from Nina's neck (red: the clue)
    const tailG = new T.PlaneGeometry(.07, .34, 1, 10); tailG.translate(0, -.17, 0); const tail = new T.Mesh(tailG, PW.cloth('#C8232B', 'knit', 2, { side: T.DoubleSide })); tail.castShadow = true; nina.root.add(tail); tail.position.set(.06, 1.12, .07);
    return { scene: s, adam, nina, fogs, rays, flakes, B, P, tail, tailBase: Float32Array.from(tailG.attributes.position.array) };
  }
  function flat() {
    const s = new T.Scene(); s.background = new T.Color('#020305');
    const wallpaper = procTex(256, (u, v) => { const st = Math.sin(u * Math.PI * 2 * 12) > .6 ? 1 : 0, n = PW.fbm(u * 12, v * 12, 3, 4); return { c: (st ? [64, 78, 72] : [52, 64, 60]).map((q) => q * (.85 + .25 * n)), h: st * .2 + n * .3, r: .85 }; }, [3, 1.2]);
    const paint = procTex(256, (u, v) => { const n = PW.fbm(u * 9, v * 9, 6, 4); return { c: [120, 124, 132].map((q) => q * (.88 + .2 * n)), h: n * .3, r: .9 }; }, [2, 1]);
    const boards = procTex(256, (u, v) => { const row = Math.floor(v * 8), off = hsh(row, 3), su = (u + off) % 1, seam = (v * 8) % 1 < .03 || su * 2 % 1 < .01, g = PW.fbm(u * 3 + row, v * 60, 2, 4); return { c: seam ? [30, 20, 14] : [112, 78, 52].map((q) => q * (.7 + .45 * g)), h: seam ? 0 : .5 + g * .3, r: seam ? .9 : .4 + .2 * g }; }, [3, 3]);
    const carpet = procTex(256, (u, v) => { const b = u < .08 || u > .92, n = PW.fbm(u * 40, v * 40, 2, 3); return { c: (b ? [150, 120, 60] : [98, 26, 30]).map((q) => q * (.8 + .3 * n)), h: n, r: 1 }; }, [1, 8]);
    const wM = M({ ...paint, roughness: .95 }), cM = M({ ...wallpaper, roughness: .9 });
    // ---- the living room: x -2.5..2.5, z -3..1.6 ----
    s.add(plane(5, 4.6, M({ ...boards, roughness: .5 }), 0, 0, -.7, 0, -Math.PI / 2));
    s.add(plane(5, 2.7, wM, 0, 1.35, -3));  // the wall shared with Nina's flat
    s.add(plane(4.6, 2.7, wM, -2.5, 1.35, -.7, Math.PI / 2)); s.add(plane(5, 2.7, wM, 0, 1.35, 1.6, Math.PI)); s.add(plane(5, 4.6, M({ color: '#1a1c20' }), 0, 2.7, -.7, 0, Math.PI / 2));
    // right wall x=2.5 with the front door opening at z -0.45..0.45
    const wallT = .1; [[-3, -.45], [.45, 1.6]].forEach(([z0, z1]) => { s.add(box(wallT, 2.7, z1 - z0, M({ ...paint, roughness: .95 }), 2.55, 1.35, (z0 + z1) / 2)); }); s.add(box(wallT, .65, .9, wM, 2.55, 2.375, 0));
    const doorM = M({ ...L.TX.wood([86, 52, 34], [1, 2]), roughness: .45 }), door = new T.Group(); door.position.set(2.55, 0, .45); s.add(door);
    const leaf = box(.05, 2.04, .88, doorM, 0, 1.02, -.44); door.add(leaf); const brass = M({ color: '#c9a45a', metalness: 1, roughness: .25 });
    const knob = at(door, new T.Mesh(new T.SphereGeometry(.03, 20, 14), brass), -.05, 1.0, -.8); const turn = at(door, new T.Group(), -.045, 1.14, -.8); turn.add(box(.012, .012, .05, brass)); turn.add(new T.Mesh(new T.CylinderGeometry(.022, .022, .01, 20), brass).rotateZ(Math.PI / 2));
    at(door, new T.Mesh(new T.SphereGeometry(.03, 20, 14), brass), .05, 1.0, -.8);
    // window with blinds on the left wall: moonlight in stripes
    s.add(box(.06, 1.3, 1.2, M({ color: '#000', emissive: '#6f8fc4', emissiveIntensity: .35 }), -2.53, 1.5, -1.0));
    for (let i = 0; i < 14; i++) s.add(box(.02, .04, 1.18, M({ color: '#c8c2b4', roughness: .6 }), -2.45, .9 + i * .088, -1.0));
    const moon = shadowed(new T.SpotLight('#8fb0ff', 5.5, 12, .5, .35, 1.2), 2048, 6); moon.position.set(-4.2, 2.6, -1.0); moon.target.position.set(0, .6, -1.2); s.add(moon, moon.target);
    s.add(new T.HemisphereLight('#4a5a78', '#0a0806', .35)); const fill = new T.PointLight('#6f8fd0', 1.1, 5, 2); fill.position.set(.4, 1.9, .2); s.add(fill);
    const endL = new T.PointLight('#7f9fd8', 1.2, 14, 1.5); endL.position.set(3.35, 1.7, -11.2); s.add(endL);
    // the armchair (back to the shared wall), a side table with his hi-fi, headphones, glasses
    const chM = M({ ...PW.cloth('#4a2e2a', 'wool', 3) }); const chair = new T.Group(); chair.position.set(-.5, 0, -2.0); s.add(chair);
    chair.add(box(.82, .42, .72, chM, 0, .21, 0)); chair.add(box(.82, .82, .18, chM, 0, .78, -.3)); chair.add(box(.16, .62, .72, chM, -.41, .45, 0)); chair.add(box(.16, .62, .72, chM, .41, .45, 0));
    const tbl = new T.Group(); tbl.position.set(.35, 0, -1.9); s.add(tbl); tbl.add(box(.42, .04, .42, doorM, 0, .62, 0)); tbl.add(box(.04, .62, .04, M({ color: '#111' }), 0, .31, 0));
    tbl.add(box(.3, .09, .22, M({ color: '#1b1b1d', metalness: .6, roughness: .35 }), 0, .685, 0)); const led = box(.012, .012, .005, M({ color: '#000', emissive: '#ff4a2a', emissiveIntensity: 4 }), .1, .69, .112); tbl.add(led);
    const ledL = new T.PointLight('#ff5030', .25, 1.2, 2); ledL.position.set(.45, .75, -1.7); s.add(ledL);
    // a framed photo on the shared wall (shakes with the scream)
    const pc = cv(256, 320), px = pc.getContext('2d'); px.fillStyle = '#d8d2c4'; px.fillRect(0, 0, 256, 320); px.fillStyle = '#5a6a60'; px.fillRect(18, 18, 220, 284); px.fillStyle = '#e9c6a8'; px.beginPath(); px.arc(95, 150, 40, 0, 7); px.arc(165, 150, 38, 0, 7); px.fill();
    const photo = box(.42, .52, .03, M({ map: tex(pc), roughness: .4 }), -.5, 1.75, -2.98); s.add(photo);
    // ---- the corridor: x 2.6..4.1, z -12..3 ----
    const CX = 3.35; s.add(plane(1.5, 15, M({ ...carpet, roughness: 1 }), CX, .002, -4.5, 0, -Math.PI / 2)); s.add(plane(1.5, 15, M({ color: '#15161a' }), CX, 2.6, -4.5, 0, Math.PI / 2));
    s.add(plane(15, 2.6, cM, 4.1, 1.3, -4.5, -Math.PI / 2));
    // left corridor wall (x 2.6) has Adrian's door (z 0) and Nina's door (z -6)
    [[-12, -6.45], [-5.55, -.45], [.45, 3]].forEach(([z0, z1]) => s.add(plane(z1 - z0, 2.6, cM, 2.605, 1.3, (z0 + z1) / 2, Math.PI / 2)));
    s.add(plane(.9, .56, cM, 2.605, 2.32, -6, Math.PI / 2));
    s.add(plane(1.5, 2.6, M({ color: '#0c0d10' }), CX, 1.3, -12)); s.add(box(.05, 1.0, .7, M({ color: '#000', emissive: '#5b7bb0', emissiveIntensity: .5 }), CX, 1.5, -11.97).rotateY(Math.PI / 2));
    // door numbers
    const num = (n, z) => { const c = cv(128, 64), x = c.getContext('2d'); x.fillStyle = '#c9a45a'; x.font = '700 52px Inter, sans-serif'; x.textAlign = 'center'; x.fillText(n, 64, 52); s.add(plane(.14, .07, new T.MeshStandardMaterial({ map: tex(c), transparent: true, metalness: .8, roughness: .3 }), 2.615, 1.72, z, Math.PI / 2)); };
    num('4B', 0); num('4C', -6); num('4D', -10.5); s.add(box(.05, 2.04, .88, doorM, 2.6, 1.02, -10.5));
    // Nina's door and her flat behind it: warm low light
    const nd = new T.Group(); nd.position.set(2.6, 0, -6.45); s.add(nd); nd.add(box(.05, 2.04, .88, doorM, 0, 1.02, .44)); at(nd, new T.Mesh(new T.SphereGeometry(.03, 20, 14), brass), .05, 1.0, .8);
    s.add(plane(2, 2.6, M({ color: '#2a1a12' }), 1.2, 1.3, -6, Math.PI / 2)); const nl = new T.PointLight('#ff9a50', 0, 4, 1.6); nl.position.set(1.8, 1.4, -6); s.add(nl);
    // the bulbs: dead except one over Nina's door that flickers (11 emissive bloom)
    const bulbs = []; [1.2, -3, -6.2, -9].forEach((z, i) => { const b = new T.Mesh(new T.SphereGeometry(.05, 20, 14), new T.MeshStandardMaterial({ color: '#222', emissive: '#ffd9a0', emissiveIntensity: 0 })); b.position.set(CX, 2.48, z); s.add(b); s.add(box(.01, .1, .01, M({ color: '#111' }), CX, 2.55, z)); bulbs.push(b); });
    const bl = shadowed(new T.PointLight('#ffcf90', 0, 6, 1.6), 1024); bl.position.set(CX, 2.4, -6.2); s.add(bl); const glow = beam('#ffd9a0', .05, 1.0, 2.4, .0); glow.position.set(CX, 1.2, -6.2); s.add(glow);
    const spill = new T.PointLight('#ffcf90', 0, 3, 2); spill.position.set(2.75, 1.3, .2); s.add(spill);   // corridor light through the crack
    // the cast
    const adrian = PW.char('adrian'), elena = PW.char('elenacoat'); s.add(adrian.g, elena.g);
    const knife = PW.knife(); s.add(knife); const drops = [0, 1, 2].map(() => { const d = new T.Mesh(new T.SphereGeometry(.006, 10, 8), new T.MeshPhysicalMaterial({ color: '#4a0306', roughness: .05, clearcoat: 1 })); s.add(d); return d; });
    const slitM = M({ ...L.TX.wood([40, 24, 16], [1, 2]), roughness: .6 }), slit = new T.Group(); s.add(slit); [-1, 1].forEach((k) => { const m = new T.Mesh(new T.PlaneGeometry(.2, .5), k < 0 ? slitM : wM); m.position.set(k * .118, 0, 0); slit.add(m); });
    const cubeRT = new T.WebGLCubeRenderTarget(512, { type: T.HalfFloatType }); const cube = new T.CubeCamera(.03, 20, cubeRT); s.add(cube);
    return { scene: s, slit, door, turn, photo, nd, nl, bulbs, bl, glow, spill, adrian, elena, knife, drops, cube, cubeTex: cubeRT.texture, moon };
  }
  // flicker: the one live bulb, a deterministic stutter, then the buzz that holds on her face at 23.0
  const flick = (t) => { if (t >= 23.0 && t < 23.18) return 2.2; if (t >= 23.18) return .9 + .12 * Math.sin(t * 50) + (hsh(Math.floor(t * 20), 4) < .06 ? -.6 : 0); const k = Math.floor(t * 14); return hsh(k, 2) < .32 ? .85 : hsh(k, 3) < .25 ? .25 : 0; };
  const c = (p, l, fov, up) => ({ p, l, fov, up });
  const kz = (t) => -t * .14, apartK = (t) => eio(seg(t, 5.85, 7.2));
  const elWalk = (t) => { const k = seg(t, 29.4, 31.3); return [lerp(2.3, -.225, eio(k)), lerp(-.1, -.95, eio(k)), k]; };
  const SHOTS = [
    // ---- the dream forest ----
    { a: 0, b: 1.5, set: 'F', cam: (t) => c(L3([.08, .8, kz(t) + .85], [.12, .8, kz(t) + .72], eo(t / 1.5)), [.34, .8, kz(t)], 34) },                                  // hook: Nina looks back at him
    { a: 1.5, b: 3.2, set: 'F', cam: (t) => c(L3([-1.2, 4.2, 5.5], [-1.0, 2.6, 5.0], eio((t - 1.5) / 1.7)), [.2, 1.6, -1.2], 42) },                       // giant trees, two tiny kids
    { a: 3.2, b: 4.6, set: 'F', cam: (t) => c(L3([.2, .44, kz(t) + .8], [.18, .42, kz(t) + .7], eo((t - 3.2) / 1.4)), [.17, .33, kz(t)], 30) },                              // the hands
    { a: 4.6, b: 5.8, set: 'F', cam: (t) => c([.14, .8, kz(t) + .6], [.34, .8, kz(t)], 30) },                                                                    // she whistles two notes
    { a: 5.8, b: 6.6, set: 'F', cam: (t) => c(L3([.2, .44, kz(t) + .8], [.22, .43, kz(t) + .72], eo((t - 5.8) / .8)), [.24, .33, kz(t) - .3], 32) },                              // the hand slips away
    { a: 6.6, b: 7.3, set: 'F', cam: (t) => c([-.1, .75, kz(t) + 1.0], [.5, .6, kz(t) - 3.5], 38) },                                                                    // she is gone into the fog
    // ---- the flat ----
    { a: 7.3, b: 8.5, set: 'A', cam: (t) => { const [sx, sy] = shake(t, 7.32, .02, .5); return c([-.45 + sx, 1.36 + sy, -.55], [-.5, 1.3, -1.9], 40); } },   // he wakes
    { a: 8.5, b: 10.2, set: 'A', cam: (t) => c(L3([.4, 1.6, -1.0], [.05, 1.62, -2.0], eo((t - 8.5) / 1.7)), [-.5, 1.6, -3], 38) },                          // the wall
    { a: 10.2, b: 12.6, set: 'A', cam: (t) => c(L3([-.5, 1.33, -.72], [-.5, 1.33, -.9], eo((t - 10.2) / 2.4)), [-.5, 1.315, -1.93], 22) },               // his eyes: he can see
    { a: 12.6, b: 14.0, set: 'A', cam: (t) => c([1.75, 1.35, .9], [2.5, 1.2, .0], 44) },                                                                  // the door opens a finger
    { a: 14.0, b: 16.2, set: 'A', cam: (t) => c(L3([2.7, 1.6, -.3], [2.72, 1.6, -.36], eo((t - 14) / 2.2)), [3.45, 1.5, -6.5], 44) },                      // POV through the crack
    { a: 16.2, b: 17.8, set: 'A', cam: (t) => c(L3([2.33, 1.6, -.95], [2.36, 1.6, -.9], eo((t - 16.2) / 1.6)), [2.4, 1.6, -.5], 32) },                     // his eye in the crack
    { a: 17.8, b: 20.0, set: 'A', cam: (t) => c(L3([3.5, 1.55, 2.2], [3.45, 1.5, 1.2], eio((t - 17.8) / 2.2)), [3.3, 1.2, -9], 40) },                       // the corridor
    { a: 20.0, b: 21.5, set: 'A', cam: (t) => c([3.75, .45, -4.2], [2.7, 1.2, -6.4], 46) },                                                              // Nina's door opens
    { a: 21.5, b: 23.0, set: 'A', cam: (t) => c(L3([3.45, .66, -5.2], [3.4, .62, -5.3], eo((t - 21.5) / 1.5)), [3.0, .48, -5.72], 30) },                     // the wet knife
    { a: 23.0, b: 25.2, set: 'A', cam: (t) => c(L3([3.75, 1.52, -4.45], [3.72, 1.52, -4.6], eo((t - 23) / 2.2)), [3.15, 1.44, -5.45], 34) },               // the bulb lights her face
    { a: 25.2, b: 26.3, set: 'A', cam: (t) => c(L3([2.7, 1.6, -.3], [2.72, 1.6, -.33], eo((t - 25.2) / 1.1)), [3.08, 1.48, -5.5], 14) },                 // she looks at his door
    { a: 26.3, b: 27.2, set: 'A', cam: (t) => c([1.75, 1.35, .75], [2.45, 1.25, -.35], 44) },                                                                // the crack closes
    { a: 27.2, b: 28.5, set: 'A', cam: (t) => c(L3([.2, 1.2, -.6], [.1, 1.2, -.75], eo((t - 27.2) / 1.3)), [-.5, 1.1, -1.9], 40) },                         // back in the chair, glasses on
    { a: 28.5, b: 29.7, set: 'A', cam: (t) => c([2.2, 1.18, -.42], [2.5, 1.14, -.35], 34) },                                                              // the key turns
    { a: 29.7, b: 31.4, set: 'A', cam: (t) => (() => { const [x, z] = elWalk(t); return c([-.2, .12, -1.6], [x, .12, z], 40); })() },                                                                   // heels cross the floor
    { a: 31.4, b: 33.3, set: 'A', cam: (t) => c(L3([-.95, 1.5, -2.35], [-.9, 1.48, -2.3], eo((t - 31.4) / 1.9)), [-.45, 1.5, -.95], 36) },                  // she stands over him
    { a: 33.3, b: 35.8, set: 'A', cam: (t) => c([-.42, 1.345, -1.69], [-.3, 1.3, -.9], 44) },                                                              // the knife rises: his POV
    { a: 35.8, b: 37.6, set: 'A', cam: (t) => c(L3([-.06, 1.35, -1.6], [-.12, 1.35, -1.62], eo((t - 35.8) / 1.8)), [-.42, 1.335, -1.68], 30) },             // profile: one centimetre
    { a: 37.6, b: 39.6, set: 'A', cam: (t) => c(L3([-.26, 1.44, -1.05], [-.28, 1.43, -1.13], eo((t - 37.6) / 2)), [-.45, 1.335, -1.69], 30) },                   // her and the knife in his lenses
  ];
  function build(ctx) { F = forest(); A = flat(); ctx.S.F = F; ctx.S.A = A; F.scene.environment = ctx.env; A.scene.userData.env = ctx.env; A.knife.traverse((m) => { if (m.material && m.material.metalness === 1) { m.material.envMap = ctx.env; m.material.envMapIntensity = 1.0; } }); }
  function update(t, sh, ctx) {
    const o = {};
    if (sh.set === 'F') {
      o.rim = ['#dff0ff', .9, .35]; o.tint = [.92, 1.0, 1.04];
      F.fogs.forEach((f, i) => f.material.uniforms.t.value = t + i * 3); F.rays.forEach((b) => b.material.uniforms.t.value = t);
      for (let i = 0; i < F.B.length / 3; i++) { F.P[i * 3] = F.B[i * 3] + Math.sin(t * .6 + i) * .15; F.P[i * 3 + 1] = ((F.B[i * 3 + 1] - t * .35) % 6 + 6) % 6; F.P[i * 3 + 2] = F.B[i * 3 + 2]; } F.flakes.geometry.attributes.position.needsUpdate = true;
      // the kids walk into the forest side by side (-z); she drifts away after 5.8
      const apart = apartK(t); F.adam.g.position.set(0, 0, kz(t)); F.adam.g.rotation.y = Math.PI * .92;
      const turned = t < 1.5 || (t > 4.6 && t < 5.8); F.nina.g.position.set(.34 + apart * .5, 0, kz(t) - apart * 1.6); F.nina.g.rotation.y = turned ? -.35 : Math.PI * (.95 + .1 * apart);
      F.adam.walk(t * 6, .6); F.nina.walk(t * 6 + 1, .6); F.adam.life(t, 1); F.nina.life(t, 2);
      const hold = 1 - eio(seg(t, 5.8, 6.3)); F.adam.pose({ R: [Math.sin(t * 6) * .2, .09, -.2], L: [-.1, -.17 * hold - .09, -.1] }); F.nina.pose(turned ? { L: [.1, -.09, -.2], R: [.1, .09, -.2] } : { L: [-Math.sin(t * 6) * .2, -.09, -.2], R: [-.1, .17 * hold + .09, -.1] });
      const whistle = t > 4.8 && t < 5.5; F.nina.face(whistle ? 'surprised' : t > 5.8 ? 'sad' : 'smile', 0, blinkAt(t, 3)); F.adam.face(t > 5.9 ? 'surprised' : 'calm', 0, blinkAt(t, 5));
      F.nina.head.rotation.y = turned ? 0 : .3;
      const tp = F.tail.geometry.attributes.position; for (let i = 0; i < tp.count; i++) { const y = F.tailBase[i * 3 + 1]; tp.setZ(i, F.tailBase[i * 3 + 2] + Math.sin(t * 7 + y * 14) * .04 * -y * 3); tp.setX(i, F.tailBase[i * 3] + Math.sin(t * 5 + y * 9) * .02); } tp.needsUpdate = true; F.tail.geometry.computeVertexNormals();
      o.fade = t > 7.0 ? seg(t, 7.0, 7.3) * -1 : 0; o.flash = seg(t, 7.0, 7.3);
      return o;
    }
    // ---- the flat ----
    o.rim = ['#9fb8ff', .7, .3]; const ad = A.adrian, el = A.elena;
    const peek = (t >= 14 && t < 16.2) || (t >= 25.2 && t < 26.3); A.slit.visible = peek; if (peek) { const cm = ctx.cam, w = .012 + (t >= 25.2 ? .004 : 0); A.slit.position.copy(cm.position).add(new T.Vector3(0, 0, -.1).applyQuaternion(cm.quaternion)); A.slit.quaternion.copy(cm.quaternion); A.slit.children[0].position.x = -.1 - w; A.slit.children[1].position.x = .1 + w; }
    const f = flick(t); A.bulbs[2].material.emissiveIntensity = f * 5; A.bl.intensity = f * 2.4; A.glow.material.uniforms.op.value = f * .05; A.glow.material.uniforms.t.value = t;
    // his door: a finger wide 12.9..26.6, shut at 27
    const open = eo(seg(t, 12.9, 13.9)) * (1 - eio(seg(t, 26.35, 26.9))); A.door.rotation.y = open * .14; A.spill.intensity = open * 1.2;
    A.turn.rotation.x = eio(seg(t, 28.8, 29.3)) * Math.PI / 2;
    // the scream shakes the photo
    const sk = t > 7.3 && t < 9.6 ? Math.sin(t * 60) * .004 * (1 - seg(t, 7.3, 9.6)) : 0; A.photo.rotation.z = sk * 3; A.photo.position.x = -.5 + sk;
    // Adrian: asleep in the chair, wakes on the scream; at the door 12.6..27; back in the chair from 27.2
    ad.glasses.visible = t > 27.9; A.cube.position.set(-.5, 1.36, -1.6);
    if (t < 12.6 || t >= 27.2) { ad.g.position.set(-.5, .0, -1.98); ad.g.rotation.set(0, 0, 0); ad.sit(1); ad.root.position.z = .05; ad.life(t, 1, t < 7.3 ? .5 : 1);
      const [m, k] = mood(t, [[0, 'asleep'], [7.32, 'surprised'], [8.6, 'fear'], [10.3, 'open'], [27.2, 'fear'], [31.5, 'open']]); ad.take(k, m === 'surprised' ? 1.3 : .8);
      const sleep = t < 7.32, freeze = t > 31.5; ad.face(m, 0, sleep ? 1 : freeze ? 0 : blinkAt(t, 2), t > 8.5 && t < 10.2 ? -.6 : t > 10.2 && t < 12.6 ? Math.sin((t - 10.2) * 2.5) * .8 : 0);
      ad.head.rotation.x = sleep ? .35 : 0; ad.head.rotation.y = t > 8.5 && t < 10.2 ? Math.PI * .5 * eo(seg(t, 8.5, 9.1)) * .6 : 0;
      const gl = seg(t, 27.5, 28.1); ad.pose({ L: [-.5, -.15, -.6], R: t > 27.2 && t < 28.3 ? [lerp(-.5, -2.5, Math.sin(gl * Math.PI)), .3, lerp(-.6, -2.2, Math.sin(gl * Math.PI))] : [-.5, .15, -.6] });
      if (t > 27.2 && t < 27.6) { ad.root.position.y = -.12 + (1 - eo(seg(t, 27.2, 27.5))) * .15; }
    } else { ad.g.position.set(2.19, 0, -.5); ad.g.rotation.set(0, Math.PI / 2 - .12, 0); ad.sit(0); ad.life(t, 1); ad.root.position.z = 0;
      const [m, k] = mood(t, [[0, 'open'], [20.4, 'fear'], [23.05, 'surprised'], [23.9, 'fear']]); ad.take(k); ad.face(m, 0, t > 23 ? 0 : blinkAt(t, 2), t > 25.2 ? .9 : .4); ad.pose({ R: [-.9, .2, -.9], L: [.05, -.09, -.2] }); ad.head.rotation.y = -.15; }
    // Elena: comes out of 4C at 20.3, the bulb finds her face at 23.0, looks at his door 25.2; enters his flat 29.4, walks to the chair
    el.g.visible = t > 20.1; A.nl.intensity = t > 20 && t < 27 ? 2.6 * eo(seg(t, 20.1, 20.8)) : 0; A.nd.rotation.y = t < 20.1 ? 0 : -eo(seg(t, 20.1, 20.9)) * 1.4 * (1 - eio(seg(t, 26.2, 27)));
    let knifeAt = null;
    if (t < 29) { const k = eo(seg(t, 20.3, 21.6)); el.g.position.set(lerp(2.2, 3.05, k), 0, -5.9 + k * .35); el.g.rotation.set(0, 1.92 - (t > 25.2 ? eo(seg(t, 25.35, 26.0)) * 2.0 : 0), 0); el.walk(t * 7 * (k < 1 ? 1 : 0), 1 - k * .85); el.life(t, 4);
      el.face(t > 25.6 ? 'calm' : 'neutral', 0, t > 23.2 && t < 26.3 ? 0 : blinkAt(t, 6), t > 25.6 ? .5 : 0); el.head.rotation.y = t > 25.2 ? eo(seg(t, 25.2, 25.5)) * -.3 * (1 - seg(t, 25.5, 26)) : 0;
      el.pose({ R: [.12, .14, -.35], L: [.04, -.1, -.25] }); }
    else { const [ex, ez, k] = elWalk(t); el.g.position.set(ex, 0, ez); el.g.rotation.set(t > 31.3 ? .12 : 0, Math.PI + (k < 1 ? .9 * (1 - eio(k)) : 0), 0); el.walk(t * 8 * (k < 1 ? 1 : 0), k < 1 ? 1 : 0); el.life(t, 4);
      const lift = eio(seg(t, 33.4, 35.6)); el.pose({ R: [lerp(.12, -2.1, lift), lerp(.14, -.08, lift), lerp(-.35, -.2, lift)], L: [.04, -.1, -.25] });
      el.face(t > 31.5 && t < 33.2 ? 'smile' : 'calm', talk('elena', t), t > 33.4 ? 0 : blinkAt(t, 6), 0); el.head.rotation.x = t > 31.3 ? .25 : 0;
      if (t > 33.3) { const k2 = eio(seg(t, 33.4, 35.6)); knifeAt = { p: L3([-.42, 1.05, -1.3], [-.415, 1.335, -1.395], k2), dir: [0, lerp(1, .0, k2), lerp(0, -1, k2)] }; } }
    // the knife: in her right hand, or held 1 cm from his eye
    el.g.updateMatrixWorld(true); const hp = new T.Vector3(); el.arm.R.hand.getWorldPosition(hp);
    const kn = A.knife; kn.visible = t > 20.1;
    if (knifeAt) { kn.position.set(...knifeAt.p); const d = new T.Vector3(...knifeAt.dir).normalize(); kn.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); kn.position.add(new T.Vector3(Math.sin(t * 13) * .0012, Math.sin(t * 17) * .0012, 0)); }
    else { kn.position.copy(hp).add(new T.Vector3(0, -.03, 0)); kn.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(0, -1, .15).normalize()); kn.rotateY(el.g.rotation.y); }
    if (t >= 21.5 && t < 23.0) { const cm = ctx.cam, kc = new T.Vector3(0, .12, 0).applyQuaternion(kn.quaternion).add(kn.position), k = eo(seg(t, 21.5, 23)), off = new T.Vector3(.3 - k * .04, .07, .26 - k * .04).applyQuaternion(el.g.quaternion); cm.position.copy(kc).add(off); cm.lookAt(kc.x, kc.y - .04, kc.z); cm.updateMatrixWorld(); }
    { const ax = new T.Vector3(0, 1, 0).applyQuaternion(kn.quaternion), nz = new T.Vector3(0, 0, 1).applyQuaternion(kn.quaternion), nx = new T.Vector3(1, 0, 0).applyQuaternion(kn.quaternion), v = ctx.cam.position.clone().sub(kn.position); v.sub(ax.clone().multiplyScalar(v.dot(ax)));
      kn.rotateY(Math.atan2(v.dot(nx), v.dot(nz))); }
    A.drops.forEach((d, i) => { const ph = ((t - 21.5) * 1.1 + i / 3) % 1; const tip = new T.Vector3(0, .26, 0).applyQuaternion(kn.quaternion).add(kn.position); d.visible = t > 21.4 && t < 25.2; d.position.set(tip.x, tip.y - ph * ph * 1.2 * (tip.y), tip.z); });
    if (t >= 33.3 || sh.a >= 37.6 || (t >= 31.4 && t < 33.3)) { ad.glasses.visible = false; A.cube.update(ctx.R, A.scene); ad.glasses.visible = true; o.env = A.cubeTex; } else o.env = A.scene.userData.env;
    ad.g.visible = !(t >= 33.3 && t < 35.8);
    o.exposure = t > 7.3 && t < 7.45 ? 1.6 : 1; o.flash = t < 7.6 ? (1 - seg(t, 7.3, 7.6)) * .6 : t >= 23 && t < 23.2 ? .35 * (1 - seg(t, 23, 23.2)) : 0;
    o.fade = t > 39.45 ? seg(t, 39.45, 39.6) : 0; return o;
  }
  E.part = { duration: 42.4, cardAt: 39.6, cardFreeze: 39.0, shots: SHOTS, build, update };
})();
