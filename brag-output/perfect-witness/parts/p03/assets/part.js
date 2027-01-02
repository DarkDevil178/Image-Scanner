// Part 3: The Knock. The chair and the knife (0-6), the flashback (6-14), two years later: the dance, the knock, Caleb at the door, 4C.
(function () {
  const E = window.PWE, L = E.lib, { T, PW, cl, seg, eo, eio, lerp, L3, M, box, blinkAt, talk, shake, mood } = L;
  let A, cal, nina, rou, keys, flap;
  const c = (p, l, fov, up) => ({ p, l, fov, up });
  const EL = [-.225, 0, -.95];                 // Elena over the chair
  const DC = [.615, -.6], dAng = (t) => (t - 14) * .32;   // the dance pivot
  const calX = (t) => t < 33.1 ? 3.0 : lerp(3.0, 3.72, eio(seg(t, 33.1, 34.4)));
  const FB = () => c([0, 1.5, 0], [0, 1.5, -1], 40);
  const SHOTS = [
    { a: 0, b: 1.4, set: 'A', cam: (t) => c(L3([-.26, 1.44, -1.05], [-.28, 1.43, -1.12], eo(t / 1.4)), [-.45, 1.335, -1.69], 30) },           // hook: the blade at his lens
    { a: 1.4, b: 2.9, set: 'A', cam: FB, frame: { who: 'elena', d: 1.0, yaw: 0, pitch: .1, fov: 26, push: .15, dy: .02 } },             // her eyes: watching his pupils
    { a: 2.9, b: 4.2, set: 'A', cam: (t) => c(L3([-.06, 1.35, -1.6], [-.1, 1.35, -1.62], eo((t - 2.9) / 1.3)), [-.42, 1.335, -1.68], 30) },    // he doesn't blink
    { a: 4.2, b: 6.0, set: 'A', cam: (t) => c(L3([.62, 1.5, -.4], [.5, 1.48, -.5], eo((t - 4.2) / 1.8)), [-.36, 1.36, -1.35], 36) },           // the smile, the kiss
    { a: 6.0, b: 7.6, set: 'A', cam: FB, frame: { who: 'caleb', d: 2.1, yaw: 1.05, pitch: .02, fov: 40, side: -.3, push: .1 } },             // Caleb shouting at Nina
    { a: 7.6, b: 9.2, set: 'A', cam: (t) => c(L3([3.15, 1.35, -1.0], [3.3, 1.3, -.8], eo((t - 7.6) / 1.6)), [4.05, 1.2, 0], 40) },             // police tape on 4C
    { a: 9.2, b: 11.2, set: 'A', cam: FB, frame: { who: 'adrian', d: 1.7, yaw: .45, pitch: .05, fov: 34, push: .12 } },                     // Rourke asks, Adrian listens
    { a: 11.2, b: 12.6, set: 'A', cam: FB, frame: { who: 'caleb', d: 1.6, yaw: 0, pitch: .05, fov: 36, head: true } },                       // Caleb led away, looking back
    { a: 12.6, b: 14.0, set: 'A', cam: FB, frame: { who: 'adrian', d: 1.15, yaw: .15, pitch: .12, fov: 28, push: .2 } },                       // the nod
    { a: 14.0, b: 15.8, set: 'A', cam: (t) => c(L3([-1.6, 1.7, .9], [-1.3, 1.6, .7], eio((t - 14) / 1.8)), [.6, 1.1, -.8], 42) },              // the dance in golden light
    { a: 15.8, b: 17.2, set: 'A', cam: FB, frame: { who: 'elena', d: 1.35, yaw: .95, pitch: .06, fov: 32, push: .12 } },          // close, her bracelet
    { a: 17.2, b: 18.5, set: 'A', cam: (t) => c([.9, 1.35, -1.3], [2.55, 1.15, .0], 40) },                                                   // three slow knocks
    { a: 18.5, b: 19.6, set: 'A', cam: FB, frame: { who: 'elena', d: 1.25, yaw: -.95, fov: 30 } },                                  // "Who is it at this hour?"
    { a: 19.6, b: 21.2, set: 'A', cam: FB, frame: { who: 'caleb', d: 1.6, yaw: -.45, pitch: .02, fov: 34, push: .12, dy: -.1 } },             // the door opens: Caleb
    { a: 21.2, b: 22.8, set: 'A', cam: FB, frame: { who: 'caleb', d: 1.05, yaw: .25, fov: 30, push: .1 } },                                  // thinner, the scar
    { a: 22.8, b: 24.6, set: 'A', cam: FB, frame: { who: 'adrian', d: .9, yaw: .35, fov: 40, push: .1 } },                                 // Adrian stares past him
    { a: 24.6, b: 25.8, set: 'A', cam: FB, frame: { who: 'elena', d: .75, yaw: -.6, pitch: .55, fov: 40, target: null } },                                                   // the glass shatters
    { a: 25.8, b: 27.2, set: 'A', cam: FB, frame: { who: 'caleb', d: .95, yaw: -.2, fov: 28, push: .1 } },                                   // "They let me out."
    { a: 27.2, b: 28.7, set: 'A', cam: (t) => c(L3([2.5, 1.02, .08], [2.55, 1.0, .06], eo((t - 27.2) / 1.5)), [2.86, .96, 0], 28) },           // his collar falls open: half a fox
    { a: 28.7, b: 30.4, set: 'A', cam: FB, frame: { who: 'adrian', d: .45, yaw: -.9, pitch: .35, fov: 30, push: .12, target: null } },      // Adrian's hand closes on his keys
    { a: 30.4, b: 33.1, set: 'A', cam: FB, frame: { who: 'adrian', d: .82, yaw: .3, fov: 30, push: .12 } },                                 // a blind man can't ask
    { a: 33.1, b: 34.6, set: 'A', cam: (t) => c([1.75, 1.6, -.75], [3.8, 1.25, .1], 44) },                                                   // three steps across the hall
    { a: 34.6, b: 36.2, set: 'A', cam: (t) => c(L3([3.62, 1.2, -.15], [3.7, 1.18, -.2], eo((t - 34.6) / 1.6)), [4.06, 1.1, -.35], 30) },        // his key in 4C
    { a: 36.2, b: 38.2, set: 'A', cam: FB, frame: { who: 'caleb', d: 1.2, yaw: 0, fov: 30, head: true, push: .12 } },                       // "I'm your new neighbour."
    { a: 38.2, b: 39.6, set: 'A', cam: FB, frame: { who: 'adrian', d: 1.0, yaw: .1, fov: 26, push: .2 } },                                  // Adrian, still
  ];
  function build(ctx) {
    A = E.sets.flat({ tape: true }); ctx.S.A = A; A.faceFill = new T.PointLight('#8fa8e0', 0, 3, 2); A.faceFill.position.set(-.9, 1.7, -1.3); A.scene.add(A.faceFill); A.scene.userData.env = ctx.env;
    A.knife.traverse((m) => { if (m.material && m.material.metalness === 1) { m.material.envMap = ctx.env; m.material.envMapIntensity = 1.0; } });
    cal = PW.char('caleb'); nina = PW.char('nina'); rou = PW.char('rourke'); A.scene.add(cal.g, nina.g, rou.g);
    // his collar: a leather flap over the cord until it falls open
    flap = box(.2, .2, .02, PW.cloth('#5A3A22', 'leather', 2), 0, 1.0, .165); cal.root.add(flap);
    // one bell gone from Elena's bracelet
    const bells = []; A.elena.arm.L.hand.traverse((o) => { if (o.isMesh && o.geometry.type === 'SphereGeometry' && o.geometry.parameters.radius < .01) bells.push(o); }); if (bells[2]) bells[2].visible = false;
    // his keys with the other half of the fox
    const k4 = box(.05, .012, .003, M({ color: '#c8a848', metalness: 1, roughness: .25, envMap: ctx.env }), -.025, 0, 0); A.ndLock.add(k4); k4.visible = false; A.k4 = k4;
    keys = new T.Group(); const chrome = M({ color: '#d0d4da', metalness: 1, roughness: .2, envMap: ctx.env }); const ring = new T.Mesh(new T.TorusGeometry(.02, .003, 8, 24), chrome); keys.add(ring);
    [[.035, .3], [.03, -.5]].forEach(([l, r]) => { const k = new T.Group(); k.rotation.z = r; k.add(box(.012, .05, .003, M({ color: '#c8a848', metalness: 1, roughness: .25, envMap: ctx.env }), 0, -.045, 0)); keys.add(k); });
    const fx = PW.foxHalf(-1); fx.scale.setScalar(.42); fx.position.set(.0, -.05, .006); keys.add(fx); A.adrian.arm.R.hand.add(keys); keys.position.set(0, -.05, .03); keys.rotation.set(0, Math.PI / 2, 0); SHOTS[19].frame.target = keys; SHOTS[16].frame.target = A.redPool;
  }
  function update(t, sh, ctx) {
    keys.visible = false; const o = {}, ad = A.adrian, el = A.elena; o.rim = ['#9fb8ff', .7, .3];
    const night = t < 6, flash = t >= 6 && t < 14, warm = t >= 14;
    // lights per act
    A.moon.intensity = night ? 5.5 : flash ? 2 : 1.2; A.faceFill.intensity = night ? .9 : 0; A.fill.intensity = night ? 1.1 : .5; A.fill.color.set(warm ? '#ffb070' : '#6f8fd0');
    A.lamps.forEach((lp, i) => { lp.l.intensity = warm ? (i ? .8 : 1.3) : 0; lp.sh.material.emissiveIntensity = warm ? 1.6 : 0; });
    A.bulbs.forEach((b, i) => { b.material.emissiveIntensity = (i === 0 && t >= 19) || flash ? 4 : 0; }); A.bl0.intensity = t >= 19 || flash ? 2.2 : 0; A.bl.intensity = flash ? 1.5 : 0;
    const pol = flash ? (Math.floor(t * 4) % 2) : -1; A.police[0].intensity = pol === 0 ? 3 : 0; A.police[1].intensity = pol === 1 ? 3 : 0; A.tape.visible = t >= 7.4 && t < 14;
    A.slit.visible = false; A.spill.intensity = 0; A.glow.material.uniforms.op.value = 0;
    // cast visibility
    cal.g.visible = (t >= 6 && t < 7.6) || (t >= 11.2 && t < 12.6) || t >= 19.4; nina.g.visible = t >= 6 && t < 7.6; rou.g.visible = t >= 9.2 && t < 11.2; el.g.visible = t < 6 || t >= 14; A.knife.visible = t < 5.2;
    A.drops.forEach((d) => d.visible = false); A.redPool.visible = false; A.shards.forEach((s) => s.visible = false);
    // doors
    A.door.rotation.y = t >= 19.3 ? eo(seg(t, 19.3, 20.0)) * 1.2 : t >= 17.2 && t < 18.6 ? [17.25, 17.75, 18.25].reduce((s, k) => s + (t > k ? Math.exp(-(t - k) * 30) * .006 * Math.sin((t - k) * 90) : 0), 0) : 0;
    A.nd.rotation.y = t >= 6 && t < 7.6 ? -.9 : t >= 35.8 ? -eo(seg(t, 35.8, 36.6)) * .5 : 0; A.nl.intensity = t >= 6 && t < 7.6 ? 2 : t >= 35.8 ? 1 : 0;
    ad.glasses.visible = !(t >= 14 && t < 19.3) || true;
    let knifeAt = null, elWine = false;
    if (night) {   // ---- the chair: the blade, her eyes, the kiss
      ad.g.visible = !(t >= 1.4 && t < 2.9); ad.g.position.set(-.5, 0, -1.98); ad.g.rotation.set(0, 0, 0); ad.sit(1); ad.root.position.z = .05; ad.life(t, 1, .4); ad.face('open', 0, 0, 0); ad.pose({ L: [-.5, -.15, -.6], R: [-.5, .15, -.6] });
      el.g.position.set(...EL); const kiss = eio(seg(t, 4.9, 5.4)) * (1 - eio(seg(t, 5.7, 6.0))); el.g.rotation.set(.12 + kiss * .35, Math.PI, 0); el.sit(0); el.life(t, 4); el.head.rotation.x = .25;
      el.face(t > 3.6 ? 'smile' : 'calm', talk('elena', t), t > 5.0 && t < 5.6 ? 1 : 0, t < 2.9 ? Math.sin(t * 6) * .35 : 0);
      const lower = eio(seg(t, 3.8, 4.8)); el.pose({ R: [lerp(-2.1, .1, lower), -.08, -.2], L: [.04, -.1, -.25] });
      knifeAt = { p: L3([-.415, 1.335, -1.395], [-.35, 1.0, -1.2], lower), dir: [0, lerp(0, -1, lower), lerp(-1, .2, lower)] };
      o.env = null; ad.glasses.visible = false; A.cube.position.set(-.5, 1.36, -1.6); A.cube.update(ctx.R, A.scene); ad.glasses.visible = true; o.env = A.cubeTex;
    } else if (flash) {   // ---- the flashback, two years ago: cold, washed out
      o.sat = .25; o.tint = [.9, .96, 1.08];
      cal.g.position.set(3.25, 0, -.35); cal.g.rotation.set(0, Math.PI / 2 + .2, 0); cal.life(t, 2); nina.g.position.set(3.92, 0, -.1); nina.g.rotation.set(0, -Math.PI / 2 - .2, 0); nina.life(t, 3);
      cal.face('shout', .5 + .5 * Math.abs(Math.sin(t * 9)), 0); cal.pose({ R: [-.9 - .5 * Math.abs(Math.sin(t * 5)), .3, -1.2], L: [-.4, -.2, -.6] }); nina.face('sad', 0, blinkAt(t, 3)); nina.pose({ L: [-.5, -.1, -1.4], R: [.05, .09, -.2] });
      if (t >= 11.2) { const k = seg(t, 11.2, 12.6); cal.g.position.set(3.35, 0, lerp(-2.0, -3.0, k)); cal.g.rotation.set(0, Math.PI, 0); cal.walk(t * 6); cal.head.rotation.y = Math.PI * .85; cal.face('broken', 0, blinkAt(t, 2)); cal.pose({ L: [-.3, .35, -.9], R: [-.3, -.35, -.9] }); }
      ad.g.visible = (t >= 9.2 && t < 11.2) || t >= 12.6; ad.g.position.set(3.3, 0, -.7); ad.g.rotation.set(0, Math.PI, 0); ad.sit(0); ad.root.position.z = 0; ad.life(t, 1); ad.face('calm', 0, 0, 0); ad.pose({});
      rou.g.position.set(3.35, 0, -1.55); rou.g.rotation.set(0, 0, 0); rou.life(t, 5); rou.face('neutral', 0, blinkAt(t, 5)); rou.pose({ R: [-.6, .1, -1.2], L: [.05, -.09, -.2] });
      const nod = t > 12.9 ? Math.sin(seg(t, 12.9, 13.5) * Math.PI) * .18 : t > 10.4 && t < 10.9 ? Math.sin(seg(t, 10.4, 10.9) * Math.PI) * .12 : 0; ad.head.rotation.x = nod;
      o.flash = t < 6.25 ? 1 - seg(t, 6, 6.25) : 0; o.env = A.scene.userData.env;
    } else {   // ---- two years later
      ad.g.visible = true; ad.root.position.z = 0;
      o.rim = ['#ffcc90', .5, .34]; o.tint = [1.02, .99, .93]; o.exposure = .92;
      if (t < 19.3) { const a = dAng(t); ad.g.position.set(DC[0] - Math.cos(a) * .17, 0, DC[1] - Math.sin(a) * .17); el.g.position.set(DC[0] + Math.cos(a) * .17, 0, DC[1] + Math.sin(a) * .17);
        ad.g.rotation.set(0, Math.PI / 2 - a, 0); el.g.rotation.set(0, -Math.PI / 2 - a, 0); ad.sit(0); el.sit(0); ad.root.position.z = 0; const sway = Math.sin(t * 2.2) * .04; ad.root.rotation.z = sway; el.root.rotation.z = sway;
        ad.life(t, 1); el.life(t, 4); ad.pose({ R: [-1.1, .5, -1.5], L: [-1.0, -.25, -.8] }); el.pose({ L: [-1.9, .2, -.9], R: [-1.0, .25, -.8] });
        const knock = t > 17.2; el.head.rotation.z = knock ? 0 : .22; el.head.rotation.x = 0; el.face(knock ? 'surprised' : 'smile', talk('elena', t), knock ? 0 : 1, knock ? -.8 : 0); ad.face(knock ? 'open' : 'calm', 0, knock ? 0 : 1, 0); ad.head.rotation.y = knock ? .6 * eo(seg(t, 17.3, 17.8)) : 0; ad.head.rotation.x = 0;
        const [m, k] = mood(t, [[0, 'a'], [17.25, 'b']]); el.take(k, m === 'b' ? 1 : 0); ad.take(k, m === 'b' ? .6 : 0);
      } else {
        ad.g.position.set(2.15, 0, -.12); ad.g.rotation.set(0, Math.PI / 2, 0); ad.root.rotation.z = 0; ad.sit(0); ad.life(t, 1); ad.head.rotation.set(0, 0, 0);
        const [m, k] = mood(t, [[0, 'calm'], [19.6, 'calm'], [25.2, 'calm']]); ad.take(k, .3); ad.face('neutral', 0, 0, 0);
        const grip = t >= 28.7 ? seg(t, 29.2, 29.6) : 0; ad.pose({ R: [.12, -.05, -.5], L: [.05, -.09, -.2] }); ad.arm.R.palm.scale.set(.8, 1 - grip * .25, .7 + grip * .4); keys.visible = t >= 28.5 && t < 30.6;
        el.g.position.set(1.0, 0, -.55); el.g.rotation.set(0, Math.PI / 2 + .25, 0); el.root.rotation.z = 0; el.sit(0); el.life(t, 4); el.head.rotation.set(0, 0, 0);
        const drop = seg(t, 24.9, 25.2); el.face(t > 24.6 ? 'fear' : 'calm', 0, t > 24.6 ? 0 : blinkAt(t, 4), .6); el.pose({ R: [-.9, .1, -1.2 * (1 - drop * .5)], L: [.04, -.1, -.25] }); const [m2, k2] = mood(t, [[0, 'a'], [24.75, 'b']]); el.take(k2, m2 === 'b' ? 1.2 : 0); elWine = true;
        // Caleb: in the doorway under the corridor bulb; collar falls open 27.5; three steps to 4C; looks back
        const cx = calX(t); cal.g.position.set(cx, 0, 0); cal.life(t, 2); cal.root.scale.x *= .86; cal.root.scale.z *= .86;
        const walking = t >= 33.1 && t < 34.4; cal.g.rotation.set(0, t < 33.1 ? -Math.PI / 2 : Math.PI / 2, 0); cal.walk(walking ? t * 8 : 0, walking ? 1 : 0);
        cal.face(t > 36.2 ? 'smug' : t > 26 ? 'calm' : 'neutral', talk('caleb', t), blinkAt(t, 2), 0); cal.head.rotation.y = t > 36.0 ? -eo(seg(t, 36.0, 36.6)) * 2.2 : 0;
        cal.pose(t >= 34.4 ? { R: [-1.2, .05, -.6], L: [.05, -.09, -.2] } : t >= 27.3 && t < 28.0 ? { R: [-2.2, .4, -1.9], L: [.05, -.09, -.2] } : {});
        flap.rotation.x = eo(seg(t, 27.45, 27.85)) * 1.3; flap.position.y = 1.0 - eo(seg(t, 27.45, 27.85)) * .06;
      }
    }
    A.k4.visible = t >= 34.9; A.ndLock.rotation.x = eio(seg(t, 35.4, 35.7)) * Math.PI / 2;
    // the knife (only in the chair)
    if (knifeAt) { const kn = A.knife; kn.position.set(...knifeAt.p); kn.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...knifeAt.dir).normalize());
      const ax = new T.Vector3(0, 1, 0).applyQuaternion(kn.quaternion), nz = new T.Vector3(0, 0, 1).applyQuaternion(kn.quaternion), nx = new T.Vector3(1, 0, 0).applyQuaternion(kn.quaternion), v = ctx.cam.position.clone().sub(kn.position); v.sub(ax.clone().multiplyScalar(v.dot(ax))); kn.rotateY(Math.atan2(v.dot(nx), v.dot(nz))); }
    // the wine glass: in Elena's right hand, falls at 24.9, shatters at 25.2
    const w = A.wine; w.visible = elWine && t >= 19.3;
    if (w.visible) { el.g.updateMatrixWorld(true); const hp = new T.Vector3(); el.arm.R.hand.getWorldPosition(hp); const f = seg(t, 24.9, 25.2); A.redPool.position.set(hp.x, .003, hp.z);
      if (t < 24.9) { w.position.copy(hp).add(new T.Vector3(0, -.06, 0)); w.rotation.set(0, 0, 0); } else if (t < 25.2) { w.position.set(hp.x, lerp(hp.y - .06, 0, f * f), hp.z); w.rotation.set(f * 1.4, 0, f * .6); }
      else { w.visible = false; const g0 = new T.Vector3(hp.x, 0, hp.z); A.redPool.visible = true; A.redPool.position.set(g0.x, .003, g0.z); A.redPool.scale.setScalar(.2 + eo(seg(t, 25.2, 26.4)) * .9);
        A.shards.forEach((s, i) => { const a = i * 2.4, r = (.08 + (i % 5) * .05) * eo(seg(t, 25.2, 25.5)), up = Math.max(0, Math.sin(seg(t, 25.2, 25.45) * Math.PI)) * (.04 + (i % 3) * .03); s.visible = true; s.position.set(g0.x + Math.cos(a) * r, .006 + up, g0.z + Math.sin(a) * r); s.rotation.set(i, i * 2, t * (1 - seg(t, 25.2, 25.6)) * 8); }); } }
    if (!night && !flash) o.env = A.scene.userData.env;
    o.flash = (o.flash || 0) + (t >= 14 && t < 14.3 ? 1 - seg(t, 14, 14.3) : 0) + (t >= 25.2 && t < 25.3 ? .25 : 0);
    o.fade = t > 39.45 ? seg(t, 39.45, 39.6) : 0; return o;
  }
  E.part = { rig: (w) => ({ adrian: A.adrian, elena: A.elena, caleb: cal, nina, rourke: rou })[w], duration: 42.4, cardAt: 39.6, cardFreeze: 39.0, shots: SHOTS, build, update };
})();
