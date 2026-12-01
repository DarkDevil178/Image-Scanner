// The cast of "The 9 AM Mystery", v2 drawings (design-lead pass): flat 2D cartoon cut-outs with thick black ink,
// white round heads, distinct silhouettes (Dad a soft stooped pear, Mom an A-line saree, Son tall and thin), readable
// faces (bigger eyes with lids and shines, bold brows, more mouth shapes), mitten hands, a hand-drawn ink wobble.
// char(id, st) -> SVG markup, the feet at (0,0), up negative. st = { expr, talk 0..1, blink 0..1, turn -1..1, tilt deg,
//   arms (pose), armsTo, armsK, legs stand|sit|walk, walk (phase), bob, cap 0 (backwards)..1 (forwards), prop, paperDown, phoneRing }
const INK = '#141414', W = '#FFFFFF', OUT = 7.5, IN = 5;
const lerp = (a, b, k) => a + (b - a) * k;
const POSES = {   // [L shoulder, L elbow, R shoulder, R elbow]: degrees out from hanging straight down
  rest: [14, 10, 14, 10], hips: [46, -116, 46, -116], shrug: [64, -72, 64, -72], point: [14, 10, 98, 6], up: [150, 10, 150, 10], wave: [14, 10, 150, -40],
  newspaper: [40, 82, 40, 82], phoneEar: [14, 10, 150, 152], magnify: [14, 10, 80, 60], cup: [16, 10, 40, 92], phoneOut: [14, 10, 78, 22], think: [14, 10, 60, 150],
  sitRest: [22, 62, 22, 62], facepalm: [14, 10, 140, 156], cheer: [132, -22, 132, -22],
};
const SPEC = {
  dad: { hr: 100, hy: -632, shoulder: -520, hip: -262, sw: 92, coat: '#8A5A3B', coatD: '#6E452C', shirt: '#E9DBBB', pants: '#4B3A2E', shoe: '#5B3A22', len: 128 },
  mom: { hr: 98, hy: -626, shoulder: -512, hip: -262, sw: 70, blouse: '#7E1F3C', saree: '#C93A62', sareeD: '#A82D52', gold: '#E9B949', shoe: '#5B3A22', len: 126 },
  son: { hr: 96, hy: -628, shoulder: -514, hip: -318, sw: 64, tee: W, cap: '#E2362F', capD: '#B8231E', shoe: '#E2362F', len: 132 },
};
// ---------- ink helpers ----------
const P = (d, fill, sw = OUT, extra = '') => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const L = (d, sw = IN, col = INK) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
function joint(x0, y0, a1, a2, l1, l2, side) {
  const r1 = a1 * side * Math.PI / 180, r2 = (a1 + a2) * side * Math.PI / 180;
  const x1 = x0 + Math.sin(r1) * l1, y1 = y0 + Math.cos(r1) * l1, x2 = x1 + Math.sin(r2) * l2, y2 = y1 + Math.cos(r2) * l2;
  return { x1, y1, x2, y2, r2 };
}
// a limb as a soft tube: a fat ink stroke under a coloured stroke (sleeves, trousers); or a single ink line (stick limbs)
function tube(j, x0, y0, w, col) {
  const d = `M${x0} ${y0} Q${j.x1.toFixed(1)} ${j.y1.toFixed(1)} ${j.x1.toFixed(1)} ${j.y1.toFixed(1)} L${j.x2.toFixed(1)} ${j.y2.toFixed(1)}`;
  return w ? `<path d="${d}" stroke="${INK}" stroke-width="${w + OUT * 2}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
           : `<path d="${d}" stroke="${INK}" stroke-width="9.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
}
// a mitten hand with a thumb, turned along the forearm
function hand(x, y, ang, side, s = 1) {
  const deg = -ang * 180 / Math.PI;
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${s})">${P('M-14 -6 C-18 10 -12 26 0 27 C12 26 18 10 14 -6 C10 -14 -10 -14 -14 -6 Z', W, 6)}${P(`M${side * 12} 2 C${side * 26} 0 ${side * 28} 12 ${side * 16} 16`, W, 5)}</g>`;
}
// ---------- faces ----------
function face(id, S, st, hx, hy) {
  const t = st.turn || 0, fx = hx + t * 26, e = st.expr || 'neutral', bl = st.blink || 0, a = Math.max(0, Math.min(1, st.talk || 0));
  const ey = hy - 4, ex = 30; let s = '';
  // cheeks (flat, soft pink)
  s += [-1, 1].map((sd) => `<ellipse cx="${fx + sd * 58}" cy="${hy + 30}" rx="16" ry="10" fill="#F6B8BE" opacity="${e === 'angry' ? .9 : .55}"/>`).join('');
  // eyes: dark ovals with a shine; lids by mood; closed arcs when blinking/sleepy/happy-quiet
  const closed = e === 'sleepy' || bl > .5, happyQuiet = e === 'happy' && a < .05;
  [-1, 1].forEach((sd) => { const x = fx + sd * ex + t * 4;
    if (closed) s += L(`M${x - 13} ${ey + 2} Q${x} ${ey + 10} ${x + 13} ${ey + 2}`, 6);
    else if (happyQuiet) s += L(`M${x - 13} ${ey + 5} Q${x} ${ey - 11} ${x + 13} ${ey + 5}`, 6);
    else {
      const rx = e === 'surprised' ? 13 : 11, ry = (e === 'surprised' ? 18 : 15) * (1 - bl * .9), px = t * 3, py = e === 'thinking' ? -4 : 0;
      s += `<ellipse cx="${x + px}" cy="${ey + py}" rx="${rx}" ry="${ry}" fill="${INK}"/><ellipse cx="${x + px - 4}" cy="${ey + py - 6}" rx="4" ry="5" fill="#fff"/><circle cx="${x + px + 4}" cy="${ey + py + 5}" r="2" fill="#fff"/>`;
      // lids: angry/detective (top, slanted in), smug (heavy top), worried (slanted out)
      const lid = { angry: [9, -4], detective: [7, 7], smug: [8, 8], worried: [-6, 4] }[e];
      if (lid) { const yi = ey - ry + lid[0] + 6, yo = ey - ry + lid[1] + 6, xi = x - sd * 16, xo = x + sd * 16;
        s += `<path d="M${xi} ${ey - ry - 6} L${xo} ${ey - ry - 6} L${xo} ${yo} L${xi} ${yi} Z" fill="${W}"/>` + L(`M${xi} ${yi} L${xo} ${yo}`, 5); } } });
  // brows: tapered strokes, Dad's bushy and grey
  const B = { neutral: [0, 0], happy: [-7, -3], angry: [13, -9], surprised: [-20, -14], smug: [-14, 5], sleepy: [5, 5], worried: [-15, 7], detective: [11, -3], thinking: [-12, 2] }[e] || [0, 0];
  [-1, 1].forEach((sd) => { const ix = fx + sd * 14, ox = fx + sd * 52, iy = ey - 38 + B[0] * (e === 'smug' && sd > 0 ? -.3 : 1), oy = ey - 34 + B[1];
    if (id === 'dad') s += P(`M${ix} ${iy + 4} Q${(ix + ox) / 2} ${Math.min(iy, oy) - 14} ${ox} ${oy + 2} Q${(ix + ox) / 2} ${Math.min(iy, oy) - 2} ${ix} ${iy + 4} Z`, '#B8B8B8', 4);
    else s += `<path d="M${ix} ${iy} Q${(ix + ox) / 2} ${Math.min(iy, oy) - 10} ${ox} ${oy}" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/>`; });
  // Dad's round spectacles sit over the eyes (thin, so the eyes still read)
  if (id === 'dad') s += [-1, 1].map((sd) => `<circle cx="${fx + sd * ex + t * 4}" cy="${ey}" r="27" fill="rgba(255,255,255,.12)" stroke="${INK}" stroke-width="4.5"/>`).join('') + L(`M${fx - 4} ${ey - 4} q4 -4 8 0`, 4.5) + L(`M${fx - 57} ${ey - 6} L${fx - 88} ${ey - 14} M${fx + 57} ${ey - 6} L${fx + 88} ${ey - 14}`, 4.5);
  // nose: a small hook for Dad, a dot-curve for the others
  s += id === 'dad' ? L(`M${fx + 2 + t * 6} ${hy + 6} q-12 18 2 22`, 5) : L(`M${fx + t * 6} ${hy + 14} q-5 6 0 9`, 4.5);
  // mouth: the mood, opened by the voice
  const my = hy + 46, mx = fx + t * 8;
  if (a > .06) { const h = 8 + 30 * a, w = 22 + 10 * a;
    s += P(`M${mx - w} ${my - 6} Q${mx} ${my - 2} ${mx + w} ${my - 6} Q${mx + w * .7} ${my + h} ${mx} ${my + h} Q${mx - w * .7} ${my + h} ${mx - w} ${my - 6} Z`, '#3D1214', 5);
    if (a > .35) s += `<path d="M${mx - w * .8} ${my - 4} Q${mx} ${my} ${mx + w * .8} ${my - 4} L${mx + w * .7} ${my + 3} Q${mx} ${my + 6} ${mx - w * .7} ${my + 3} Z" fill="#fff"/>`;
    if (a > .5) s += `<ellipse cx="${mx}" cy="${my + h - 8}" rx="${w * .45}" ry="7" fill="#E86A74"/>`; }
  else if (e === 'surprised') s += P(`M${mx - 12} ${my + 4} Q${mx} ${my - 12} ${mx + 12} ${my + 4} Q${mx} ${my + 22} ${mx - 12} ${my + 4} Z`, '#3D1214', 5);
  else if (e === 'angry') s += L(`M${mx - 24} ${my + 10} Q${mx - 8} ${my - 2} ${mx} ${my + 2} Q${mx + 10} ${my - 4} ${mx + 24} ${my + 10}`, 6);
  else if (e === 'worried') s += L(`M${mx - 20} ${my + 8} q10 -8 20 -2 q10 6 20 -2`, 6);
  else if (e === 'smug') s += L(`M${mx - 18} ${my + 2} Q${mx + 6} ${my + 12} ${mx + 26} ${my - 10}`, 6) + L(`M${mx + 22} ${my - 12} l6 4`, 5);
  else if (e === 'sleepy') s += P(`M${mx - 7} ${my + 4} a7 6 0 1 0 14 0 a7 6 0 1 0 -14 0`, '#3D1214', 4);
  else if (e === 'thinking') s += L(`M${mx - 14} ${my + 4} Q${mx} ${my} ${mx + 16} ${my + 6}`, 6);
  else if (e === 'happy') s += P(`M${mx - 26} ${my - 4} Q${mx} ${my + 30} ${mx + 26} ${my - 4} Q${mx} ${my + 6} ${mx - 26} ${my - 4} Z`, '#3D1214', 5);
  else s += L(`M${mx - 22} ${my} Q${mx} ${my + 16} ${mx + 22} ${my}`, 6);
  // Dad's moustache (over the mouth)
  if (id === 'dad') s += P(`M${mx} ${my - 14} C${mx - 14} ${my - 28} ${mx - 46} ${my - 26} ${mx - 54} ${my - 4} C${mx - 40} ${my - 12} ${mx - 22} ${my - 6} ${mx - 6} ${my - 6} L${mx} ${my - 10} L${mx + 6} ${my - 6} C${mx + 22} ${my - 6} ${mx + 40} ${my - 12} ${mx + 54} ${my - 4} C${mx + 46} ${my - 26} ${mx + 14} ${my - 28} ${mx} ${my - 14} Z`, '#AFAFAF', 5);
  return s;
}
function head(id, S, st) {
  const hy = S.hy, r = S.hr, t = st.turn || 0; let back = '', front = '';
  // ears (behind the head; the far ear hides on a turn)
  if (id !== 'mom') [-1, 1].forEach((sd) => { if (t * sd > .5) return; back += P(`M${sd * (r - 8)} ${hy - 14} C${sd * (r + 22)} ${hy - 22} ${sd * (r + 24)} ${hy + 24} ${sd * (r - 6)} ${hy + 18} Z`, W, 6); });
  if (id === 'dad') back += [-1, 1].map((sd) => P(`M${sd * (r - 4)} ${hy - 44} C${sd * (r + 30)} ${hy - 40} ${sd * (r + 34)} ${hy - 6} ${sd * (r + 18)} ${hy + 6} C${sd * (r + 26)} ${hy + 18} ${sd * (r + 8)} ${hy + 30} ${sd * (r - 10)} ${hy + 18} Z`, '#C9C9C9', 6)).join('');
  if (id === 'mom') { back += P(`M${-r * .2 - t * 30} ${hy - r - 18} a40 38 0 1 0 1 0`, '#BDBDBD', 6) + P(`M${-r * .2 - t * 30 - 30} ${hy - r - 4} q30 -12 60 0`, 'none', 4);
    back += [-1, 1].map((sd) => `<circle cx="${sd * (r - 2)}" cy="${hy + 34}" r="8" fill="${S.gold}" stroke="${INK}" stroke-width="4"/>`).join(''); }
  let s = back + P(`M0 ${hy - r} C${r * .62} ${hy - r} ${r} ${hy - r * .58} ${r} ${hy + 2} C${r} ${hy + r * .6} ${r * .58} ${hy + r * .98} 0 ${hy + r * .98} C${-r * .58} ${hy + r * .98} ${-r} ${hy + r * .6} ${-r} ${hy + 2} C${-r} ${hy - r * .58} ${-r * .62} ${hy - r} 0 ${hy - r} Z`, W, OUT);
  if (id === 'dad') s += L(`M${-34 + t * 20} ${hy - r + 20} q34 -12 68 0`, 5, '#E4E4E4');   // the bald shine
  if (id === 'mom') front += P(`M${-r + 6} ${hy + 4} C${-r + 2} ${hy - r * .9} ${r - 2} ${hy - r * .9} ${r - 6} ${hy + 4} C${r - 16} ${hy - 44} ${r - 46} ${hy - 62} ${t * 24} ${hy - 70} C${-r + 46} ${hy - 62} ${-r + 16} ${hy - 44} ${-r + 6} ${hy + 4} Z`, '#BDBDBD', 6) + L(`M${t * 24} ${hy - 70} L${t * 24} ${hy - r + 2}`, 4) + `<circle cx="${t * 26}" cy="${hy - 48}" r="7.5" fill="#D6334A" stroke="${INK}" stroke-width="3"/>`;
  if (id === 'son') { const c = st.cap || 0, crown = `M${-r - 4} ${hy - 20} C${-r} ${hy - r - 40} ${r} ${hy - r - 40} ${r + 4} ${hy - 20} C${r * .5} ${hy - 32} ${-r * .5} ${hy - 32} ${-r - 4} ${hy - 20} Z`;
    front += P(crown, S.cap, OUT) + L(`M0 ${hy - r - 30} L0 ${hy - 26}`, 4, S.capD) + `<circle cx="0" cy="${hy - r - 30}" r="8" fill="${S.capD}" stroke="${INK}" stroke-width="4"/>`;
    if (c < .5) { const k = 1 - c * 2;   // backwards: the brim sticks out behind, the strap window shows on the forehead
      front += `<g transform="translate(${-r * .6},${hy - r - 4}) scale(${k},1)">${P('M0 0 C-40 -26 -88 -22 -100 4 C-70 6 -36 10 0 14 Z', S.capD, OUT)}</g>` + P(`M-26 ${hy - 40} Q0 ${hy - 50} 26 ${hy - 40} L22 ${hy - 26} Q0 ${hy - 34} -22 ${hy - 26} Z`, W, 4); }
    else { const k = (c - .5) * 2; front += `<g transform="translate(${-r + 10},${hy - 24}) scale(${k},1)">${P(`M0 0 C40 16 ${r + 60} 16 ${r * 2 + 34} -10 C${r + 60} -24 40 -22 0 0 Z`, S.capD, OUT)}</g>`; } }
  return s + face(id, S, st, 0, hy) + front;
}
// ---------- bodies ----------
function body(id, S, st) {
  const drop = st.legs === 'sit' ? 110 : 0, sh = S.shoulder + drop, hp = S.hip + drop, sw = S.sw;
  const P1 = POSES[st.arms || 'rest'], P2 = POSES[st.armsTo || st.arms || 'rest'], k = st.armsK || 0, pose = P1.map((v, i) => lerp(v, P2[i], k));
  const legs = st.legs || 'stand', wp = st.walk || 0, sway = legs === 'stand' ? Math.sin((st.bob || 0) * .2) * 0 : 0;
  let back = '', front = '';
  // ---- legs and shoes ----
  const shoe = (x, y, sd) => id === 'mom' ? P(`M${x - 18} ${y + 2} q18 -16 40 0 l-2 8 h-36 z`, S.shoe, 5)
    : id === 'son' ? P(`M${x - 24 + sd * 6} ${y + 10} C${x - 26} ${y - 16} ${x + 20} ${y - 24} ${x + 38 + sd * 6} ${y + 4} L${x + 38 + sd * 6} ${y + 12} Z`, S.shoe, 6) + `<path d="M${x - 24 + sd * 6} ${y + 10} L${x + 38 + sd * 6} ${y + 10}" stroke="#fff" stroke-width="7"/>` + L(`M${x + 2} ${y - 8} l10 6 M${x + 10} ${y - 12} l10 6`, 3.5)
    : P(`M${x - 26 + sd * 6} ${y + 10} C${x - 28} ${y - 14} ${x + 22} ${y - 22} ${x + 36 + sd * 6} ${y + 6} L${x + 36 + sd * 6} ${y + 12} Z`, S.shoe, 6);
  if (id === 'mom' && legs !== 'sit') {   // the saree falls to the ankles: only the feet show
    [-1, 1].forEach((sd) => { const step = legs === 'walk' ? Math.sin(wp * 2 * Math.PI + (sd > 0 ? Math.PI : 0)) * 14 : 0; back += shoe(sd * 26 + step, -8, sd); }); }
  else if (legs === 'sit') [-1, 1].forEach((sd) => { const x = sd * 42, kn = hp + 30;
      back += id === 'dad' ? tube({ x1: x + sd * 10, y1: kn, x2: x + sd * 12, y2: -16 }, x, hp, 30, S.pants) : tube({ x1: x + sd * 10, y1: kn, x2: x + sd * 12, y2: -16 }, x, hp, 0);
      back += shoe(x + sd * 14, -8, sd); });
  else [-1, 1].forEach((sd) => { const sw2 = legs === 'walk' ? Math.sin(wp * Math.PI * 2 + (sd > 0 ? Math.PI : 0)) * 24 : 0, x = sd * 30;
      const j = joint(x, hp, sw2 * sd, legs === 'walk' ? Math.max(0, -sw2) * .9 : 0, -hp * .5, -hp * .5 - 12, sd);
      back += tube(j, x, hp, id === 'dad' ? 30 : 0, S.pants) + shoe(j.x2, j.y2, sd); });
  // ---- torso ----
  if (id === 'dad') {   // a soft pear: sloped shoulders, a cardigan over a round belly, a V of shirt
    if (legs === 'sit') back += P(`M-80 ${hp - 10} Q0 ${hp - 26} 80 ${hp - 10} L74 ${hp + 44} Q0 ${hp + 58} -74 ${hp + 44} Z`, S.pants, OUT);
    back += P(`M${-sw + 24} ${sh - 10} C${-sw - 8} ${sh} ${-sw - 6} ${sh + 70} ${-sw - 2} ${sh + 120} C${-sw - 18} ${hp - 40} ${-sw - 14} ${hp + 10} ${-sw + 10} ${hp + 18} Q0 ${hp + 34} ${sw - 10} ${hp + 18} C${sw + 14} ${hp + 10} ${sw + 18} ${hp - 40} ${sw + 2} ${sh + 120} C${sw + 6} ${sh + 70} ${sw + 8} ${sh} ${sw - 24} ${sh - 10} Z`, S.coat, OUT);
    back += P(`M-30 ${sh - 12} L0 ${sh + 96} L30 ${sh - 12} Z`, S.shirt, IN) + L(`M-30 ${sh - 12} L-10 ${sh + 8} M30 ${sh - 12} L10 ${sh + 8}`, 4) + L(`M0 ${sh + 96} C-4 ${sh + 150} 4 ${hp - 30} 0 ${hp + 26}`, IN);
    back += [0, 1, 2].map((i) => `<circle cx="12" cy="${sh + 130 + i * 46}" r="6.5" fill="#D9C39A" stroke="${INK}" stroke-width="3.5"/>`).join('') + P(`M${-sw + 18} ${hp - 64} q22 -6 44 0 l-2 32 h-40 z`, S.coatD, 4);
    back += L(`M${-sw + 6} ${hp + 8} Q0 ${hp + 22} ${sw - 6} ${hp + 8}`, 4, S.coatD);
  }
  if (id === 'mom') {   // a blouse, the saree's pleated skirt, the pallu over the left shoulder with a gold border
    back += P(`M${-sw - 4} ${sh + 8} Q0 ${sh - 24} ${sw + 4} ${sh + 8} L${sw - 6} ${sh + 96} Q0 ${sh + 104} ${-sw + 6} ${sh + 96} Z`, S.blouse, OUT);
    const hem = legs === 'sit' ? hp + 140 : -18;
    back += P(`M${-sw + 4} ${sh + 92} Q0 ${sh + 104} ${sw - 4} ${sh + 92} C${sw + 18} ${hp} ${sw + 46} ${hem - 60} ${sw + 50} ${hem} Q0 ${hem + 18} ${-sw - 50} ${hem} C${-sw - 46} ${hem - 60} ${-sw - 18} ${hp} ${-sw + 4} ${sh + 92} Z`, S.saree, OUT);
    back += [-18, 0, 18].map((x) => L(`M${x} ${hp - 40} L${x * 1.6} ${hem + 4}`, 3.5, S.sareeD)).join('') + L(`M${-sw - 46} ${hem - 8} Q0 ${hem + 10} ${sw + 46} ${hem - 8}`, 10, S.gold);
    back += P(`M${-sw - 6} ${sh + 4} C${-sw + 30} ${sh - 8} ${sw - 10} ${sh + 120} ${sw + 30} ${hp + 40} L${sw + 2} ${hp + 64} C${sw - 40} ${sh + 160} ${-sw + 16} ${sh + 40} ${-sw - 6} ${sh + 4} Z`, S.sareeD, IN) + L(`M${-sw - 2} ${sh + 2} C${-sw + 34} ${sh - 6} ${sw - 8} ${sh + 118} ${sw + 28} ${hp + 38}`, 6, S.gold);
  }
  if (id === 'son') {   // a fitted tee with a red stripe; a stick body below
    back += P(`M${-sw} ${sh + 6} Q0 ${sh - 18} ${sw} ${sh + 6} L${sw + 14} ${sh + 52} L${sw - 6} ${sh + 64} L${sw - 10} ${hp + 6} Q0 ${hp + 16} ${-sw + 10} ${hp + 6} L${-sw + 6} ${sh + 64} L${-sw - 14} ${sh + 52} Z`, S.tee, OUT);
    back += L(`M-22 ${sh - 8} q22 18 44 0`, 4) + `<path d="M${-sw + 10} ${sh + 120} H${sw - 10}" stroke="${S.cap}" stroke-width="12"/>` + L(`M${-sw + 8} ${sh + 114} H${sw - 8} M${-sw + 8} ${sh + 126} H${sw - 8}`, 3);
  }
  // ---- arms and hands ----
  const sx = sw - (id === 'son' ? 6 : 10), syy = sh + (id === 'dad' ? 22 : 18), len = S.len, aw = id === 'dad' ? 28 : 0;
  const jl = joint(-sx, syy, pose[0], pose[1], len, len - 12, -1), jr = joint(sx, syy, pose[2], pose[3], len, len - 12, 1);
  const arm = (j, x0, sd) => (id === 'mom' ? tube(j, x0, syy, 15, W) : tube(j, x0, syy, aw, S.coat));
  const bangles = (j) => id === 'mom' ? [0, 1].map((i) => { const f = .82 + i * .08, x = lerp(j.x1, j.x2, f), y = lerp(j.y1, j.y2, f); return `<ellipse cx="${x}" cy="${y}" rx="11" ry="5" fill="${S.gold}" stroke="${INK}" stroke-width="3" transform="rotate(${(-j.r2 * 180 / Math.PI).toFixed(1)} ${x} ${y})"/>`; }).join('') : '';
  if (id === 'mom') front += P(`M${-sx - 6} ${syy - 10} q-14 26 -4 44 l22 -6 z M${sx + 6} ${syy - 10} q14 26 4 44 l-22 -6 z`, S.blouse, 5);
  front += arm(jl, -sx, -1) + arm(jr, sx, 1) + bangles(jl) + bangles(jr);
  const hs = id === 'son' ? .9 : 1, H = (j, sd) => hand(j.x2, j.y2, j.r2, sd, hs);
  const pr = st.prop || 'none';
  if (pr === 'newspaper') front = arm(jl, -sx, -1) + arm(jr, sx, 1) + `<g transform="translate(${(jl.x2 + jr.x2) / 2},${(jl.y2 + jr.y2) / 2 - 30 + (st.paperDown || 0) * 120}) rotate(-3)">${P('M-150 -110 L150 -112 L148 92 L-148 90 Z', '#F2EFE7', 6)}<text x="0" y="-60" text-anchor="middle" font-family="Fredoka" font-weight="600" font-size="38" fill="${INK}">DAILY NEWS</text>${[0, 1, 2, 3].map((i) => `<rect x="-128" y="${-34 + i * 28}" width="${i % 2 ? 170 : 250}" height="10" rx="5" fill="#B9B2A4"/>`).join('')}${L('M0 -40 V80', 3, '#C9C2B4')}</g>` + H(jl, -1) + H(jr, 1);
  else front += H(jl, -1) + H(jr, 1);
  if (pr === 'phone' || pr === 'phoneEar') front += `<g transform="translate(${jr.x2},${jr.y2 - 18}) rotate(${pr === 'phoneEar' ? -20 : -8})">${P('M-25 -50 L25 -50 Q30 -50 30 -44 L30 42 Q30 48 25 48 L-25 48 Q-30 48 -30 42 L-30 -44 Q-30 -50 -25 -50 Z', '#1C1C1C', 5)}<rect x="-22" y="-42" width="44" height="80" rx="5" fill="${st.phoneRing ? '#EE6C8E' : '#6FA8DC'}"/></g>` + H(jr, 1);
  if (pr === 'magnifier') front += `<g transform="translate(${jr.x2},${jr.y2})"><line x1="0" y1="0" x2="34" y2="-70" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><line x1="0" y1="0" x2="34" y2="-70" stroke="#7A4E2D" stroke-width="12" stroke-linecap="round"/><circle cx="50" cy="-112" r="46" fill="rgba(200,235,255,.35)" stroke="${INK}" stroke-width="10"/><circle cx="50" cy="-112" r="39" fill="none" stroke="#C9A24A" stroke-width="5"/><path d="M28 -126 q12 -12 28 -10" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></g>` + H(jr, 1);
  if (pr === 'cup') front += `<g transform="translate(${jr.x2},${jr.y2 - 18})">${P('M-22 -26 L22 -26 L18 22 L-18 22 Z', '#F4F1EA', 5)}${L('M22 -14 q16 2 12 16 q-4 8 -14 6', 5)}<rect x="-19" y="-22" width="38" height="9" fill="#B07A4A"/>${L('M-6 -40 q8 -10 0 -20 M8 -40 q8 -10 0 -20', 4, 'rgba(120,120,120,.7)')}</g>` + H(jr, 1);
  return { back, front };
}
function char(id, st = {}) {
  const S = SPEC[id], b = body(id, S, st), drop = st.legs === 'sit' ? 110 : 0;
  const lean = id === 'dad' ? 4 : 0;   // Dad's gentle stoop: the head sits a little forward
  const hd = `<g transform="translate(0,${drop}) rotate(${(st.tilt || 0) + lean} 0 ${S.hy + S.hr * .9})">${head(id, S, st)}</g>`;
  return `<g filter="url(#ink)" transform="translate(0,${-(st.bob || 0)})">${b.back}${hd}${b.front}</g>`;
}
// the hand-drawn ink wobble: pages that draw the cast include this once in their <defs>
const INK_DEFS = `<filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G"/></filter>`;
if (typeof module !== 'undefined') module.exports = { char, POSES, SPEC, INK_DEFS };
