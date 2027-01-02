// Shared sets for The Perfect Witness (from Part 3 on): S.flat(opts) = Adrian's flat 4B + the corridor with 4C across the hall.
(function () {
  const E = window.PWE, L = E.lib, { T, PW, cl, seg, eo, eio, lerp, L3, cv, tex, procTex, M, at, box, plane, shadowed, beam } = L, S = (E.sets = {});
  const hsh = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }; E.hsh = hsh;
  S.flat = function (opts = {}) {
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
    num('4B', 0); num('4A', -6); num('4D', -10.5); s.add(box(.05, 2.04, .88, doorM, 2.6, 1.02, -10.5)); s.add(box(.05, 2.04, .88, doorM, 2.6, 1.02, -6));
    const numR = (n, z) => { const c = cv(128, 64), x = c.getContext('2d'); x.fillStyle = '#c9a45a'; x.font = '700 52px Inter, sans-serif'; x.textAlign = 'center'; x.fillText(n, 64, 52); s.add(plane(.14, .07, new T.MeshStandardMaterial({ map: tex(c), transparent: true, metalness: .8, roughness: .3 }), 4.085, 1.72, z, -Math.PI / 2)); };
    numR('4C', 0);
    // Nina's door (4C) directly across the hall, her dark flat behind it
    const nd = new T.Group(); nd.position.set(4.1, 0, .45); s.add(nd); nd.add(box(.05, 2.04, .88, doorM, 0, 1.02, -.44)); const ndKnob = at(nd, new T.Mesh(new T.SphereGeometry(.03, 20, 14), brass), -.05, 1.0, -.8); const ndLock = at(nd, new T.Mesh(new T.CylinderGeometry(.014, .014, .012, 16).rotateZ(Math.PI / 2), brass), -.05, 1.12, -.8);
    s.add(plane(2, 2.6, M({ color: '#1a120e' }), 5.2, 1.3, 0, -Math.PI / 2)); const nl = new T.PointLight('#ff9a50', 0, 4, 1.6); nl.position.set(4.6, 1.4, 0); s.add(nl);
    const wallR = [[-12, -.45], [.45, 3]]; s.children.filter((o) => o.isMesh && o.position.x === 4.1 && o.geometry.parameters && o.geometry.parameters.width === 15).forEach((o) => s.remove(o));
    wallR.forEach(([z0, z1]) => s.add(plane(z1 - z0, 2.6, cM, 4.095, 1.3, (z0 + z1) / 2, -Math.PI / 2))); s.add(plane(.9, .56, cM, 4.095, 2.32, 0, -Math.PI / 2));
    // police tape across 4C (the flashback)
    const tc = cv(1024, 64), tx = tc.getContext('2d'); tx.fillStyle = '#f2c81a'; tx.fillRect(0, 0, 1024, 64); tx.fillStyle = '#111'; tx.font = '800 38px Inter, sans-serif'; for (let i = 0; i < 4; i++) tx.fillText('POLICE LINE  DO NOT CROSS', 12 + i * 560, 46);
    const tapeM = new T.MeshStandardMaterial({ map: tex(tc), roughness: .6, side: T.DoubleSide }), tape = new T.Group(); [[1.35, .35], [1.0, -.3]].forEach(([y, r]) => { const p = plane(1.3, .07, tapeM, 0, y, 0); p.rotation.set(0, 0, r); tape.add(p); }); tape.position.set(4.06, 0, 0); tape.rotation.y = -Math.PI / 2; s.add(tape); tape.visible = !!opts.tape;
    const police = [new T.PointLight('#ff2030', 0, 8, 1.5), new T.PointLight('#2050ff', 0, 8, 1.5)]; police[0].position.set(3.3, 1.5, -3); police[1].position.set(3.4, 1.5, -2.5); s.add(...police);
    // the bulbs: dead except one over Nina's door that flickers (11 emissive bloom)
    const bulbs = []; [1.2, -3, -6.2, -9].forEach((z, i) => { const b = new T.Mesh(new T.SphereGeometry(.05, 20, 14), new T.MeshStandardMaterial({ color: '#222', emissive: '#ffd9a0', emissiveIntensity: 0 })); b.position.set(CX, 2.48, z); s.add(b); s.add(box(.01, .1, .01, M({ color: '#111' }), CX, 2.55, z)); bulbs.push(b); });
    const bl = shadowed(new T.PointLight('#ffcf90', 0, 6, 1.6), 1024); bl.position.set(CX, 2.4, -6.2); s.add(bl); const glow = beam('#ffd9a0', .05, 1.0, 2.4, .0); glow.position.set(CX, 1.2, -6.2); s.add(glow);
    const spill = new T.PointLight('#ffcf90', 0, 3, 2); spill.position.set(2.75, 1.3, .2); s.add(spill); bulbs[0].position.z = .2; const bl0 = new T.PointLight('#ffcf90', 0, 5, 1.6); bl0.position.set(CX, 2.35, .2); s.add(bl0);   // corridor light through the crack
    // warm lamps: a floor lamp and a table lamp (the golden light)
    const lamps = []; [[-1.8, 1.5, -2.4], [.35, 1.0, -1.9]].forEach(([x, y, z], i) => { const sh2 = new T.Mesh(new T.CylinderGeometry(.12, .2, .26, 28, 1, true), new T.MeshStandardMaterial({ color: '#000', emissive: '#ffb45a', emissiveIntensity: 0, side: T.DoubleSide })); sh2.position.set(x, y + .1, z); s.add(sh2);
      if (i === 0) s.add(box(.03, y, .03, M({ color: '#2a2a2a', metalness: .6 }), x, y / 2, z)); const l = shadowed(new T.PointLight('#ffb060', 0, 7, 1.4), 1024); l.position.set(x, y + .05, z); s.add(l); lamps.push({ sh: sh2, l }); });
    // a wine glass (Elena drops it when she sees Caleb)
    const glassM = new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: .02, transmission: .9, thickness: .01, transparent: true, opacity: .35, metalness: 0 });
    const gpts = [[0, 0], [.03, 0], [.032, .004], [.004, .012], [.004, .09], [.03, .11], [.038, .16], [.036, .2], [.034, .2]].map(([x, y]) => new T.Vector2(x, y)); const wine = new T.Mesh(new T.LatheGeometry(gpts, 32), glassM); s.add(wine);
    const wineIn = new T.Mesh(new T.CylinderGeometry(.03, .018, .035, 24), new T.MeshStandardMaterial({ color: '#5a0a18', roughness: .1 })); wineIn.position.y = .125; wine.add(wineIn);
    const shards = []; for (let i = 0; i < 14; i++) { const sd = new T.Mesh(new T.TetrahedronGeometry(.012 + (i % 4) * .004), glassM); sd.visible = false; s.add(sd); shards.push(sd); }
    const redPool = new T.Mesh(new T.CircleGeometry(.12, 32), new T.MeshPhysicalMaterial({ color: '#4a0812', roughness: .05, clearcoat: 1 })); redPool.rotation.x = -Math.PI / 2; redPool.visible = false; s.add(redPool);
    // the cast
    const adrian = PW.char('adrian'), elena = PW.char('elenacoat'); s.add(adrian.g, elena.g);
    const knife = PW.knife(); s.add(knife); const drops = [0, 1, 2].map(() => { const d = new T.Mesh(new T.SphereGeometry(.006, 10, 8), new T.MeshPhysicalMaterial({ color: '#4a0306', roughness: .05, clearcoat: 1 })); s.add(d); return d; });
    const slitM = M({ ...L.TX.wood([40, 24, 16], [1, 2]), roughness: .6 }), slit = new T.Group(); s.add(slit); [-1, 1].forEach((k) => { const m = new T.Mesh(new T.PlaneGeometry(.2, .5), k < 0 ? slitM : wM); m.position.set(k * .118, 0, 0); slit.add(m); });
    const cubeRT = new T.WebGLCubeRenderTarget(512, { type: T.HalfFloatType }); const cube = new T.CubeCamera(.03, 20, cubeRT); s.add(cube);
    return { scene: s, lamps, wine, shards, redPool, tape, police, ndLock, bl0, slit, door, turn, photo, nd, nl, bulbs, bl, glow, spill, adrian, elena, knife, drops, cube, cubeTex: cubeRT.texture, moon, fill, endL, ledL };
  };
})();
