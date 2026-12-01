// The cast of "The 9 AM Mystery": flat 2D cartoon cut-outs with thick black outlines, rigged for animation.
// char(id, st) -> SVG markup in local units: the feet at (0,0), up is negative. st = {
//   expr: neutral|happy|angry|surprised|smug|sleepy|worried|detective, talk: 0..1 mouth opening, blink: 0..1,
//   turn: -1..1 (head turn), tilt: deg, arms: pose name, armsTo/armsK: blend to a second pose, legs: stand|sit|walk, walk: phase,
//   bob: px, cap: 0 (backwards) .. 1 (forwards) for the son, prop: newspaper|phone|magnifier|cup|none }
const INK = '#111111', W = '#FFFFFF', OL = 7;
const lerp = (a, b, k) => a + (b - a) * k;
const POSES = {   // [L shoulder, L elbow, R shoulder, R elbow]: degrees out from hanging straight down (L arm swings to screen-left)
  rest: [12, 6, 12, 6], hips: [44, -118, 44, -118], shrug: [62, -70, 62, -70], point: [12, 6, 100, 8], up: [150, 10, 150, 10], wave: [12, 6, 150, -40],
  newspaper: [40, 80, 40, 80], phoneEar: [12, 6, 150, 150], magnify: [12, 6, 80, 60], cup: [12, 6, 40, 90], phoneOut: [12, 6, 80, 20], think: [12, 6, 60, 150],
  sitRest: [20, 60, 20, 60], facepalm: [12, 6, 140, 155], cheer: [130, -20, 130, -20],
};
const SPEC = {
  dad: { hr: 104, hy: -640, shoulder: -520, hip: -250, sw: 86, legW: 24, arm: 24, shirt: '#E8D9B8', coat: '#8B5A3C', pants: '#4A3628', shoe: '#5A3A24', skin: W },
  mom: { hr: 100, hy: -630, shoulder: -515, hip: -250, sw: 74, legW: 0, arm: 14, dress: '#C93A62', border: '#F2C14E', shoe: '#3A2A20', skin: W },
  son: { hr: 96, hy: -610, shoulder: -500, hip: -300, sw: 62, legW: 0, arm: 0, shirt: W, cap: '#E53935', shoe: '#E53935', skin: W },
};
function limb(x0, y0, a1, a2, l1, l2, side, width, color) {   // a two-segment limb hanging from (x0,y0); side -1 left, +1 right
  const r1 = (a1 * side) * Math.PI / 180, r2 = ((a1 + a2) * side) * Math.PI / 180;
  const x1 = x0 + Math.sin(r1) * l1, y1 = y0 + Math.cos(r1) * l1, x2 = x1 + Math.sin(r2) * l2, y2 = y1 + Math.cos(r2) * l2;
  const path = `M${x0} ${y0} L${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`;
  const s = width ? `<path d="${path}" stroke="${INK}" stroke-width="${width + OL * 2}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${path}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
                  : `<path d="${path}" stroke="${INK}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  return { s, hx: x2, hy: y2 };
}
function face(id, S, st, hx, hy) {
  const t = st.turn || 0, fx = hx + t * 24, ex = 34, ey = hy - 8, e = st.expr || 'neutral', o = OL;
  let s = '';
  // eyebrows: [inner lift, outer lift] (negative = up)
  const B = { neutral: [0, 0], happy: [-6, -2], angry: [12, -10], surprised: [-18, -14], smug: [-14, 4], sleepy: [4, 4], worried: [-14, 6], detective: [10, -4] }[e] || [0, 0];
  const bc = id === 'dad' ? '#9A9A9A' : INK, bw = id === 'dad' ? 11 : 7;
  [-1, 1].forEach((sd) => { const ix = fx + sd * 16, ox = fx + sd * 56, iy = ey - 40 + B[0] * (e === 'smug' && sd < 0 ? -.2 : 1), oy = ey - 36 + B[1];
    s += `<path d="M${ix} ${iy} Q${(ix + ox) / 2} ${Math.min(iy, oy) - 9} ${ox} ${oy}" stroke="${bc}" stroke-width="${bw}" fill="none" stroke-linecap="round"/>`; });
  // eyes: small black ovals; closed when blinking or sleepy; wide when surprised
  const bl = st.blink || 0, closed = e === 'sleepy' || bl > .5;
  [-1, 1].forEach((sd) => { const x = fx + sd * ex + t * 4;
    if (closed) s += `<path d="M${x - 12} ${ey + 2} Q${x} ${ey + 9} ${x + 12} ${ey + 2}" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    else if (e === 'happy' && !(st.talk > .05)) s += `<path d="M${x - 12} ${ey + 4} Q${x} ${ey - 10} ${x + 12} ${ey + 4}" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    else { const rx = e === 'surprised' ? 11 : 9, ry = e === 'surprised' ? 16 : (e === 'detective' || e === 'smug' ? 7 : 13);
      s += `<ellipse cx="${x}" cy="${ey}" rx="${rx}" ry="${ry * (1 - bl)}" fill="${INK}"/><circle cx="${x - 3}" cy="${ey - 4}" r="3" fill="#fff"/>`; } });
  if (id === 'dad') s += [-1, 1].map((sd) => `<circle cx="${fx + sd * 36 + t * 4}" cy="${ey}" r="30" fill="rgba(255,255,255,.18)" stroke="${INK}" stroke-width="6"/>`).join('') + `<path d="M${fx - 8} ${ey - 4} q8 -6 16 0" stroke="${INK}" stroke-width="6" fill="none"/>`;
  // mouth: the base shape by mood, opened by the voice
  const my = hy + 46, a = Math.max(0, Math.min(1, st.talk || 0)), mx = fx + t * 6;
  if (a > .06) { const h = 6 + 30 * a, w = 26 + 10 * a; s += `<path d="M${mx - w} ${my - 4} Q${mx} ${my - 8} ${mx + w} ${my - 4} Q${mx + w * .8} ${my + h} ${mx} ${my + h} Q${mx - w * .8} ${my + h} ${mx - w} ${my - 4} Z" fill="#3A1010" stroke="${INK}" stroke-width="5"/>` + (a > .45 ? `<ellipse cx="${mx}" cy="${my + h - 7}" rx="${w * .45}" ry="6" fill="#E8636F"/>` : ''); }
  else if (e === 'surprised') s += `<ellipse cx="${mx}" cy="${my + 4}" rx="12" ry="16" fill="#3A1010" stroke="${INK}" stroke-width="5"/>`;
  else if (e === 'angry' || e === 'worried') s += `<path d="M${mx - 22} ${my + 8} Q${mx} ${my - 6} ${mx + 22} ${my + 8}" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  else if (e === 'smug') s += `<path d="M${mx - 20} ${my} Q${mx + 4} ${my + 10} ${mx + 26} ${my - 8}" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  else if (e === 'sleepy') s += `<ellipse cx="${mx}" cy="${my + 4}" rx="8" ry="6" fill="#3A1010"/>`;
  else s += `<path d="M${mx - 26} ${my - 2} Q${mx} ${my + (e === 'happy' ? 26 : 14)} ${mx + 26} ${my - 2}" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  if (id === 'dad') s += `<path d="M${mx} ${my - 14} C${mx - 16} ${my - 26} ${mx - 46} ${my - 24} ${mx - 56} ${my - 6} C${mx - 40} ${my - 12} ${mx - 24} ${my - 8} ${mx - 8} ${my - 6} L${mx} ${my - 9} L${mx + 8} ${my - 6} C${mx + 24} ${my - 8} ${mx + 40} ${my - 12} ${mx + 56} ${my - 6} C${mx + 46} ${my - 24} ${mx + 16} ${my - 26} ${mx} ${my - 14} Z" fill="#A9A9A9" stroke="${INK}" stroke-width="5"/>`;
  return s;
}
function head(id, S, st) {
  const hx = 0, hy = S.hy, r = S.hr, t = st.turn || 0; let back = '', front = '';
  if (id === 'dad') back += [-1, 1].map((sd) => `<path d="M${sd * (r - 6)} ${hy - 30} q${sd * 40} 10 ${sd * 30} 50 q${sd * 24} 10 ${sd * 4} 44 q${-sd * 16} 2 ${-sd * 30} -14 Z" fill="#BDBDBD" stroke="${INK}" stroke-width="${OL}" stroke-linejoin="round"/>`).join('');
  if (id === 'mom') { back += `<circle cx="${-30 - t * 30}" cy="${hy - r + 4}" r="44" fill="#B5B5B5" stroke="${INK}" stroke-width="${OL}"/>`;
    front += `<path d="M${-r + 4} ${hy - 4} C${-r + 10} ${hy - r - 20} ${r - 10} ${hy - r - 20} ${r - 4} ${hy - 4} C${r - 30} ${hy - 60} ${t * 30} ${hy - 64} ${t * 20} ${hy - 76} C${t * 30 - 30} ${hy - 60} ${-r + 30} ${hy - 50} ${-r + 4} ${hy - 4} Z" fill="#B5B5B5" stroke="${INK}" stroke-width="${OL}" stroke-linejoin="round"/><circle cx="${t * 24}" cy="${hy - 52}" r="7" fill="#D6334A"/>`; }
  if (id === 'son') { const c = st.cap || 0;   // the red cap: backwards (brim up behind) .. forwards (brim over the eyes)
    const capD = `M${-r - 2} ${hy - 18} C${-r} ${hy - r - 34} ${r} ${hy - r - 34} ${r + 2} ${hy - 18} Z`;
    const brimBack = `M${-20 + t * 10} ${hy - r - 8} C${-70} ${hy - r - 40} ${-120} ${hy - r - 30} ${-128} ${hy - r - 6} C${-90} ${hy - r - 4} ${-50} ${hy - r + 4} ${-20 + t * 10} ${hy - r + 10} Z`;
    const brimFront = `M${-r + 6} ${hy - 22} C${-40} ${hy - 4} ${80} ${hy - 4} ${r + 40} ${hy - 30} C${r + 10} ${hy - 40} ${-20} ${hy - 44} ${-r + 6} ${hy - 22} Z`;
    front += `<path d="${capD}" fill="${S.cap}" stroke="${INK}" stroke-width="${OL}" stroke-linejoin="round"/>` + (c < .5 ? `<path d="${brimBack}" fill="#C62828" stroke="${INK}" stroke-width="${OL}" stroke-linejoin="round" transform="scale(${1 - c * 2},1)"/>`
           : `<path d="${brimFront}" fill="#C62828" stroke="${INK}" stroke-width="${OL}" stroke-linejoin="round" transform="translate(0,0) scale(${(c - .5) * 2},1)"/>`) + `<circle cx="0" cy="${hy - r - 20}" r="9" fill="#C62828" stroke="${INK}" stroke-width="5"/>`; }
  if (id !== 'son' && id !== 'mom' && false) {}
  const hairStrand = id === 'son' ? '' : '';
  return back + `<circle cx="${hx}" cy="${hy}" r="${r}" fill="${S.skin}" stroke="${INK}" stroke-width="${OL}"/>` + (id === 'dad' ? `<path d="M${-30 + t * 20} ${hy - r + 22} q30 -10 60 0" stroke="#E6E6E6" stroke-width="6" fill="none" stroke-linecap="round"/>` : '') + face(id, S, st, hx, hy) + front;
}
function body(id, S, st) {
  const drop = (st.legs === 'sit') ? 110 : 0;
  const sh = S.shoulder + drop, hp = S.hip + drop, sw = S.sw, P1 = POSES[st.arms || 'rest'], P2 = POSES[st.armsTo || st.arms || 'rest'], k = st.armsK || 0;
  const pose = P1.map((v, i) => lerp(v, P2[i], k)); let s = '', front = '';
  // legs
  const legs = st.legs || 'stand', wp = st.walk || 0;
  const legC = id === 'dad' ? S.pants : (id === 'mom' ? '#3A2A20' : INK), legW = id === 'dad' ? S.legW : 0;
  if (legs === 'sit') { [-1, 1].forEach((sd) => { const x = sd * 40;
      s += legW ? `<path d="M${x} ${hp} L${x + sd * 14} ${hp + 26} L${x + sd * 14} ${-14}" stroke="${INK}" stroke-width="${legW + OL * 2}" fill="none" stroke-linecap="round"/><path d="M${x} ${hp} L${x + sd * 14} ${hp + 26} L${x + sd * 14} ${-14}" stroke="${legC}" stroke-width="${legW}" fill="none" stroke-linecap="round"/>`
                : `<path d="M${x} ${hp} L${x + sd * 14} ${hp + 26} L${x + sd * 14} ${-14}" stroke="${INK}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
      s += `<ellipse cx="${x + sd * 22}" cy="${-6}" rx="32" ry="16" fill="${S.shoe}" stroke="${INK}" stroke-width="6"/>`; }); }
  else [-1, 1].forEach((sd) => { const sw2 = legs === 'walk' ? Math.sin(wp * Math.PI * 2 + (sd > 0 ? Math.PI : 0)) * 22 : 0; const x = sd * 30;
      const L = limb(x, hp, sw2 * sd, legs === 'walk' ? Math.max(0, -sw2) * .8 : 0, (-hp) * .5, (-hp) * .5 - 14, sd, legW, legC); s += L.s;
      s += id === 'mom' ? `<path d="M${L.hx - 20} ${L.hy + 4} q20 -16 44 0 l-2 8 h-40 z" fill="${S.shoe}" stroke="${INK}" stroke-width="5"/>`
                         : `<path d="M${L.hx - 26 + sd * 6} ${L.hy + 8} C${L.hx - 26} ${L.hy - 16} ${L.hx + 30} ${L.hy - 20} ${L.hx + 34 + sd * 6} ${L.hy + 6} Z" fill="${S.shoe}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>` + (id === 'son' ? `<path d="M${L.hx - 24} ${L.hy + 6} h58" stroke="#fff" stroke-width="5"/>` : ''); });
  if (legs === 'sit' && id === 'dad') s += `<path d="M-72 ${hp - 6} Q0 ${hp - 20} 72 ${hp - 6} L66 ${hp + 40} Q0 ${hp + 52} -66 ${hp + 40} Z" fill="${S.pants}" stroke="${INK}" stroke-width="${OL}"/>`;
  // torso
  if (id === 'dad') s += `<path d="M${-sw} ${sh + 10} Q${-sw - 10} ${sh} ${-sw + 20} ${sh - 12} L${sw - 20} ${sh - 12} Q${sw + 10} ${sh} ${sw} ${sh + 10} L${sw + 12} ${hp + 10} Q0 ${hp + 26} ${-sw - 12} ${hp + 10} Z" fill="${S.coat}" stroke="${INK}" stroke-width="${OL}" stroke-linejoin="round"/>
      <path d="M-34 ${sh - 12} L0 ${sh + 90} L34 ${sh - 12} Z" fill="${S.shirt}" stroke="${INK}" stroke-width="5"/><path d="M0 ${sh + 90} V${hp + 18}" stroke="${INK}" stroke-width="5"/>${[0, 1, 2].map((i) => `<circle cx="12" cy="${sh + 120 + i * 50}" r="6" fill="#D9C39A" stroke="${INK}" stroke-width="3"/>`).join('')}
      <path d="M${-sw + 16} ${hp - 60} h40 v34 h-40 z" fill="none" stroke="${INK}" stroke-width="4"/>`;
  if (id === 'mom') s += `<path d="M${-sw} ${sh} Q0 ${sh - 26} ${sw} ${sh} L${sw + 40} ${-20} Q0 ${6} ${-sw - 40} ${-20} Z" fill="${S.dress}" stroke="${INK}" stroke-width="${OL}" stroke-linejoin="round"/>
      <path d="M${-sw - 36} ${-30} Q0 ${-4} ${sw + 36} ${-30}" stroke="${S.border}" stroke-width="12" fill="none"/><path d="M${-sw + 6} ${sh + 4} L${sw + 30} ${hp + 60}" stroke="${S.border}" stroke-width="10"/><path d="M${-sw + 20} ${sh - 4} L${sw + 34} ${hp + 30}" stroke="#A82A4E" stroke-width="16" opacity=".55"/>`;
  if (id === 'son') s += `<path d="M${-sw} ${sh + 4} Q0 ${sh - 18} ${sw} ${sh + 4} L${sw - 6} ${hp + 4} Q0 ${hp + 14} ${-sw + 6} ${hp + 4} Z" fill="${S.shirt}" stroke="${INK}" stroke-width="${OL}" stroke-linejoin="round"/><path d="M-24 ${sh - 8} q24 20 48 0" stroke="${INK}" stroke-width="4" fill="none"/>`;
  // arms (drawn over the torso), and what the hands hold
  const len = id === 'son' ? 120 : 130, aw = id === 'dad' ? S.arm : (id === 'mom' ? S.arm : 0), ac = id === 'dad' ? S.coat : W;
  const Ls = limb(-sw + 10, sh + 16, pose[0], pose[1], len, len - 10, -1, aw, ac), Rs = limb(sw - 10, sh + 16, pose[2], pose[3], len, len - 10, 1, aw, ac);
  const hand = (h) => `<circle cx="${h.hx}" cy="${h.hy}" r="${id === 'son' ? 13 : 16}" fill="${W}" stroke="${INK}" stroke-width="6"/>`;
  front += Ls.s + Rs.s + hand(Ls) + hand(Rs);
  const pr = st.prop || 'none';
  if (pr === 'newspaper') front = Ls.s + Rs.s + `<g transform="translate(${(Ls.hx + Rs.hx) / 2},${(Ls.hy + Rs.hy) / 2 - 30 + (st.paperDown || 0) * 120}) rotate(-3)"><rect x="-150" y="-110" width="300" height="200" rx="6" fill="#F1EEE6" stroke="${INK}" stroke-width="6"/><text x="0" y="-62" text-anchor="middle" font-family="Fredoka" font-weight="600" font-size="38" fill="${INK}">DAILY NEWS</text>${[0, 1, 2, 3].map((i) => `<rect x="-128" y="${-36 + i * 28}" width="${i % 2 ? 170 : 250}" height="10" rx="5" fill="#B9B2A4"/>`).join('')}</g>` + hand(Ls) + hand(Rs);
  if (pr === 'phone' || pr === 'phoneEar') front += `<g transform="translate(${Rs.hx},${Rs.hy - 20}) rotate(${pr === 'phoneEar' ? -20 : -8})"><rect x="-26" y="-50" width="52" height="96" rx="10" fill="#1A1A1A" stroke="${INK}" stroke-width="5"/><rect x="-20" y="-42" width="40" height="78" rx="6" fill="${st.phoneRing ? '#EE6C8E' : '#6FA8DC'}"/></g>` + hand(Rs);
  if (pr === 'magnifier') front += `<g transform="translate(${Rs.hx},${Rs.hy})"><line x1="0" y1="0" x2="34" y2="-70" stroke="#6E4826" stroke-width="16" stroke-linecap="round"/><circle cx="50" cy="-112" r="46" fill="rgba(200,235,255,.35)" stroke="${INK}" stroke-width="10"/><circle cx="50" cy="-112" r="40" fill="none" stroke="#C9A24A" stroke-width="5"/></g>` + hand(Rs);
  if (pr === 'cup') front += `<g transform="translate(${Rs.hx},${Rs.hy - 18})"><path d="M-22 -26 L22 -26 L18 22 L-18 22 Z" fill="#F4F1EA" stroke="${INK}" stroke-width="5"/><path d="M22 -14 q16 2 12 16 q-4 8 -14 6" stroke="${INK}" stroke-width="5" fill="none"/><path d="M-6 -40 q8 -10 0 -20 M8 -40 q8 -10 0 -20" stroke="rgba(120,120,120,.7)" stroke-width="4" fill="none" stroke-linecap="round"/></g>` + hand(Rs);
  return { back: s, front };
}
function char(id, st = {}) {
  const S = SPEC[id], b = body(id, S, st), drop = st.legs === 'sit' ? 110 : 0;
  const hd = `<g transform="translate(0,${drop}) rotate(${st.tilt || 0} 0 ${S.hy + S.hr * .8})">${head(id, S, st)}</g>`;
  return `<g transform="translate(0,${-(st.bob || 0)})">${b.back}${hd}${b.front}</g>`;
}
if (typeof module !== 'undefined') module.exports = { char, POSES, SPEC };
