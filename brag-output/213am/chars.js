// The cast of "2:13 AM": flat 2D cut-outs (reference style: big heads, small bodies, warm skin, black hair, small calm
// features, thin dark outlines, flat colour with light hatching on the shaded side). sprite(id, st) -> an SVG string,
// 400 x 900, the feet at (200, 890). st = { view: front|back|side, dir: 1|-1 (side facing), expr, talk 0..1, blink 0..1,
// eyes: open|closed, arms: rest|phoneEar|mug|mouth|palm|reach|holdPhone|push, walk: phase or null, outfit: night|day, pale 0..1 }
const OUT = '#1E1712', OW = 4.5;
const SKIN = '#E7B38A', SKIN_D = '#C98F66', HAIR = '#1B1716';
const P = (d, fill, w = OW, extra = '') => `<path d="${d}" fill="${fill}" stroke="${OUT}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const Ln = (d, w = 3.5, c = OUT) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const mix = (a, b, k) => { const pa = a.match(/\w\w/g).map((h) => parseInt(h, 16)), pb = b.match(/\w\w/g).map((h) => parseInt(h, 16)); return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const DEFS = `<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="7" stroke="#000" stroke-width="1.4" opacity=".16"/></pattern>
  <linearGradient id="shade" x1="0" x2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient></defs>`;
const shade = (d) => `<path d="${d}" fill="url(#shade)"/><path d="${d}" fill="url(#hatch)" opacity=".8" style="mix-blend-mode:multiply"/>`;
const C = {
  claire: { night: { top: '#8FB4D8', topD: '#6F96BD', bottom: null, feet: 'bare' }, day: { top: '#7C8FA8', topD: '#617491', bottom: '#33465E', feet: 'flat' }, hair: 'long', h: 1.0 },
  ethan: { night: { top: '#8A8F98', topD: '#6E737C', bottom: '#2E3B55', feet: 'bare' }, day: { top: '#5D7A6B', topD: '#486151', bottom: '#2E3B55', feet: 'shoe' }, hair: 'short', h: 1.04 },
  sam: { night: { top: '#8C2F3B', topD: '#6E222D', bottom: '#3B5B86', feet: 'shoe' }, day: { top: '#8C2F3B', topD: '#6E222D', bottom: '#3B5B86', feet: 'shoe' }, hair: 'messy', h: 1.02 },
};
// ---------- head ----------
function head(id, st, cx, cy, neckLen = 150) {
  const view = st.view || 'front', dir = st.dir || 1, e = st.expr || 'neutral', r = 104, skin = mix(SKIN, '#E9E4DE', (st.pale || 0) * .75);
  let s = '';
  const hairBack = { long: `M${cx - r - 8} ${cy - 6} C${cx - r - 22} ${cy + 90} ${cx - r + 4} ${cy + 150} ${cx - 60} ${cy + 160} L${cx + 60} ${cy + 160} C${cx + r - 4} ${cy + 150} ${cx + r + 22} ${cy + 90} ${cx + r + 8} ${cy - 6} Z`, short: '', messy: '' }[C[id].hair];
  if (view !== 'side' && hairBack) s += P(hairBack, HAIR);
  if (view !== 'back' && C[id].hair === 'long') { const nw = view === 'side' ? 20 : 24, skinN = mix(SKIN, '#E9E4DE', (st.pale || 0) * .75);   // the neck sits in front of long hair
    s += P(`M${cx - nw} ${cy + 70} L${cx - nw} ${cy + neckLen} Q${cx} ${cy + neckLen + 18} ${cx + nw} ${cy + neckLen} L${cx + nw} ${cy + 70} Z`, skinN, OW) + `<path d="M${cx - nw + 3} ${cy + 92} Q${cx} ${cy + 112} ${cx + nw - 3} ${cy + 92}" stroke="#000" stroke-opacity=".12" stroke-width="10" fill="none"/>`; }
  if (view === 'side' && C[id].hair === 'long') s += P(`M${cx - dir * 20} ${cy - r + 10} C${cx - dir * (r + 30)} ${cy - 40} ${cx - dir * (r + 24)} ${cy + 120} ${cx - dir * 30} ${cy + 156} C${cx - dir * 70} ${cy + 90} ${cx - dir * 40} ${cy} ${cx - dir * 20} ${cy - r + 10} Z`, HAIR);
  // ears
  if (view === 'front') [-1, 1].forEach((sd) => { s += P(`M${cx + sd * (r - 6)} ${cy - 4} c${sd * 22} -6 ${sd * 24} 34 ${sd * 2} 38`, skin, OW); });
  if (view === 'side') s += P(`M${cx - dir * 8} ${cy - 4} c${-dir * 22} -6 ${-dir * 24} 34 ${-dir * 2} 38`, skin, OW);
  // the head shape: a soft round, a touch wider at the cheeks
  s += P(`M${cx} ${cy - r} C${cx + r * .7} ${cy - r} ${cx + r} ${cy - r * .55} ${cx + r} ${cy} C${cx + r} ${cy + r * .62} ${cx + r * .6} ${cy + r * .96} ${cx} ${cy + r * .96} C${cx - r * .6} ${cy + r * .96} ${cx - r} ${cy + r * .62} ${cx - r} ${cy} C${cx - r} ${cy - r * .55} ${cx - r * .7} ${cy - r} ${cx} ${cy - r} Z`, view === 'back' ? HAIR : skin);
  if (view !== 'back') s += shade(`M${cx + r * .2} ${cy - r} C${cx + r * .8} ${cy - r} ${cx + r} ${cy - r * .5} ${cx + r} ${cy} C${cx + r} ${cy + r * .6} ${cx + r * .6} ${cy + r * .96} ${cx + r * .1} ${cy + r * .96} Z`);
  // hair over the head (front fringe / back)
  const hs = C[id].hair;
  if (view === 'front') {
    if (hs === 'long') s += P(`M${cx - r - 6} ${cy + 10} C${cx - r - 10} ${cy - r * 1.5} ${cx + r + 10} ${cy - r * 1.5} ${cx + r + 6} ${cy + 10} C${cx + r - 14} ${cy - 40} ${cx + 30} ${cy - 66} ${cx - 6} ${cy - 54} C${cx - 40} ${cy - 66} ${cx - r + 10} ${cy - 40} ${cx - r - 6} ${cy + 10} Z`, HAIR);
    if (hs === 'short') s += P(`M${cx - r - 3} ${cy - 10} C${cx - r - 6} ${cy - r * 1.52} ${cx + r + 6} ${cy - r * 1.52} ${cx + r + 3} ${cy - 10} C${cx + r - 20} ${cy - 56} ${cx + 30} ${cy - 70} ${cx - 10} ${cy - 62} C${cx - 50} ${cy - 66} ${cx - r + 20} ${cy - 50} ${cx - r + 2} ${cy - 20} Z`, HAIR) + Ln(`M${cx + 10} ${cy - r - 8} q14 -14 30 -8`, 4, HAIR);
    if (hs === 'messy') s += P(`M${cx - r - 3} ${cy - 10} C${cx - r - 12} ${cy - r - 20} ${cx - 30} ${cy - r - 44} ${cx + 10} ${cy - r - 26} C${cx + 50} ${cy - r - 44} ${cx + r + 16} ${cy - r - 6} ${cx + r + 3} ${cy - 10} C${cx + r - 26} ${cy - 50} ${cx + 40} ${cy - 76} ${cx} ${cy - 58} C${cx - 30} ${cy - 76} ${cx - r + 26} ${cy - 50} ${cx - r + 2} ${cy - 16} Z`, HAIR);
    s += `<path d="M${cx - 30} ${cy - r + 14} q30 -14 64 -4" stroke="#38312F" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`;   // a soft sheen on the hair
  }
  if (view === 'side') {
    if (hs === 'long') s += P(`M${cx - dir * (r + 8)} ${cy + 20} C${cx - dir * (r + 10)} ${cy - r * 1.5} ${cx + dir * (r + 8)} ${cy - r * 1.4} ${cx + dir * (r - 6)} ${cy - 40} C${cx + dir * 30} ${cy - 60} ${cx} ${cy - 40} ${cx - dir * 30} ${cy + 20} Z`, HAIR);
    else s += P(`M${cx - dir * (r + 4)} ${cy + 10} C${cx - dir * (r + 8)} ${cy - r * 1.5} ${cx + dir * (r + 8)} ${cy - r * 1.4} ${cx + dir * (r - 8)} ${cy - 44} C${cx + dir * 20} ${cy - 66} ${cx - dir * 20} ${cy - 40} ${cx - dir * 40} ${cy + 6} Z`, HAIR);
  }
  if (view === 'back') { s += `<path d="M${cx - 40} ${cy - r + 24} q40 -14 80 -4" stroke="#38312F" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`; return s; }
  // ---- the face ----
  const fx = view === 'side' ? cx + dir * 46 : cx + (st.turn || 0) * 18, ey = cy + 8, gap = view === 'side' ? 0 : 34;
  const B = { neutral: [0, 0], worried: [-8, 6], shocked: [-14, -10], sad: [-8, 8], smile: [-3, -2], smug: [-6, 4], cold: [6, -4], fear: [-12, 6] }[e] || [0, 0];
  const eyeList = view === 'side' ? [dir] : [-1, 1];
  eyeList.forEach((sd) => {
    const x = view === 'side' ? fx + dir * 4 : fx + sd * gap;
    // brows
    s += Ln(`M${x - 14 * (view === 'side' ? dir : sd) * -1 - (view === 'side' ? 0 : 0)} ${ey - 30 + B[0]} Q${x} ${ey - 36 + Math.min(B[0], B[1])} ${x + 14 * (view === 'side' ? dir : sd)} ${ey - 30 + B[1]}`, 4.5);
    const closed = st.eyes === 'closed' || (st.blink || 0) > .5;
    if (closed) s += Ln(`M${x - 11} ${ey + 2} Q${x} ${ey + 7} ${x + 11} ${ey + 2}`, 4);
    else { const w = e === 'shocked' || e === 'fear' ? 9 : 10, h = e === 'shocked' || e === 'fear' ? 10 : 6.5 * (1 - (st.blink || 0));
      s += `<ellipse cx="${x}" cy="${ey}" rx="${w}" ry="${Math.max(1, h)}" fill="${OUT}"/>` + (e === 'shocked' || e === 'fear' ? `<circle cx="${x - 3}" cy="${ey - 3}" r="2.4" fill="#fff"/>` : ''); }
  });
  // nose
  s += view === 'side' ? Ln(`M${fx + dir * 50} ${ey + 4} l${dir * 14} 22 l${-dir * 12} 4`, 4) : Ln(`M${fx + 2} ${ey + 12} q-6 12 4 14`, 3.5);
  // blush
  if (view === 'front') [-1, 1].forEach((sd) => { s += `<ellipse cx="${fx + sd * 50}" cy="${ey + 28}" rx="13" ry="7" fill="#E88A7A" opacity="${.35 * (1 - (st.pale || 0))}"/>`; });
  // mouth
  const mx = view === 'side' ? fx + dir * 30 : fx, my = cy + 58, a = Math.max(0, Math.min(1, st.talk || 0));
  if (a > .07) { const h = 4 + 16 * a, w = view === 'side' ? 10 : 14 + 4 * a; s += P(`M${mx - w} ${my - 2} Q${mx} ${my - 4} ${mx + w} ${my - 2} Q${mx + w * .6} ${my + h} ${mx} ${my + h} Q${mx - w * .6} ${my + h} ${mx - w} ${my - 2} Z`, '#5A2320', 3.5); }
  else if (e === 'shocked' || e === 'fear') s += P(`M${mx - 7} ${my + 2} a7 9 0 1 0 14 0 a7 9 0 1 0 -14 0`, '#5A2320', 3.5);
  else if (e === 'smile') s += Ln(`M${mx - 16} ${my - 2} Q${mx} ${my + 12} ${mx + 16} ${my - 2}`, 4);
  else if (e === 'smug') s += Ln(`M${mx - 14} ${my + 2} Q${mx + 4} ${my + 8} ${mx + 18} ${my - 6}`, 4);
  else if (e === 'sad' || e === 'worried' || e === 'cold') s += Ln(`M${mx - 13} ${my + 6} Q${mx} ${my - 2} ${mx + 13} ${my + 6}`, 4);
  else s += Ln(`M${mx - 11} ${my + 2} Q${mx} ${my + 5} ${mx + 11} ${my + 2}`, 4);
  return s;
}
// ---------- body ----------
function limb(x0, y0, x1, y1, x2, y2, w, col) {
  const d = `M${x0} ${y0} Q${x1} ${y1} ${x1} ${y1} L${x2} ${y2}`;
  return `<path d="${d}" stroke="${OUT}" stroke-width="${w + OW * 2}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
}
const handAt = (x, y, skin, r = 15) => P(`M${x - r} ${y} a${r} ${r * 1.1} 0 1 0 ${r * 2} 0 a${r} ${r * 1.1} 0 1 0 ${-r * 2} 0`, skin, OW);
function sprite(id, st = {}) {
  const view = st.view || 'front', dir = st.dir || 1, o = C[id][st.outfit || 'night'], skin = mix(SKIN, '#E9E4DE', (st.pale || 0) * .75);
  const cx = 200, hy = 176, sh = 330, hip = 560, foot = 880, walk = st.walk;
  let back = '', front = '', mid = '';
  // legs (a short dress for Claire at night shows bare legs; trousers otherwise)
  const legC = o.bottom || skin, lw = o.bottom ? 30 : 20;
  [-1, 1].forEach((sd) => {
    const sw = walk == null ? 0 : Math.sin(walk * Math.PI * 2 + (sd > 0 ? Math.PI : 0)) * 34;
    const lx = view === 'side' ? cx + sd * 6 : cx + sd * 32, kx = lx + (view === 'side' ? dir * sw * .5 : 0), ky = (hip + foot) / 2 - (walk == null ? 0 : Math.max(0, -sw) * .3), fx = lx + (view === 'side' ? dir * sw : 0), fy = foot - 14;
    back += limb(lx, hip - 10, kx, ky, fx, fy, lw, legC);
    if (o.feet === 'bare') back += P(`M${fx - (view === 'side' ? 6 : 14)} ${fy + 2} q${view === 'side' ? dir * 30 : 16} -14 ${view === 'side' ? dir * 40 : 30} 6 l-2 8 h${view === 'side' ? -dir * 36 : -28} z`, skin, OW);
    else back += P(`M${fx - 20 + (view === 'side' ? dir * 8 : 0)} ${fy + 6} C${fx - 22} ${fy - 14} ${fx + 18} ${fy - 20} ${fx + 30 + (view === 'side' ? dir * 14 : 0)} ${fy + 4} L${fx + 30 + (view === 'side' ? dir * 14 : 0)} ${fy + 12} L${fx - 20 + (view === 'side' ? dir * 8 : 0)} ${fy + 12} Z`, o.feet === 'flat' ? '#3A3A44' : '#E8E6E2', OW) + (o.feet === 'shoe' ? `<path d="M${fx - 18} ${fy + 9} h${46 + (view === 'side' ? dir * 6 : 0)}" stroke="#B9B4AC" stroke-width="3"/>` : '');
  });
  // torso: a soft shirt / nightdress shape
  const tw = view === 'side' ? 58 : 84, dressLen = id === 'claire' && (st.outfit || 'night') === 'night' ? 160 : 0;
  const torso = `M${cx - tw} ${sh + 12} Q${cx} ${sh - 22} ${cx + tw} ${sh + 12} L${cx + tw + 8} ${hip + dressLen} Q${cx} ${hip + dressLen + 16} ${cx - tw - 8} ${hip + dressLen} Z`;
  back += P(torso, o.top) + shade(`M${cx + tw * .2} ${sh - 4} L${cx + tw} ${sh + 12} L${cx + tw + 8} ${hip + dressLen} L${cx + tw * .1} ${hip + dressLen + 12} Z`);
  { const nw = view === 'side' ? 20 : 24, top = hy + 70; back += P(`M${cx - nw} ${top} L${cx - nw} ${sh - 4} Q${cx} ${sh + 14} ${cx + nw} ${sh - 4} L${cx + nw} ${top} Z`, skin, OW) + `<path d="M${cx - nw + 3} ${hy + 92} Q${cx} ${hy + 112} ${cx + nw - 3} ${hy + 92}" stroke="#000" stroke-opacity=".12" stroke-width="10" fill="none"/>`; }
  if (view === 'front') back += Ln(`M${cx - 30} ${sh - 8} q30 24 60 0`, 3.5);
  if (id === 'sam' && view !== 'back') back += Ln(`M${cx - 30} ${sh - 4} L${cx} ${sh + 30} L${cx + 30} ${sh - 4}`, 3.5) + [0, 1, 2].map((i) => `<circle cx="${cx}" cy="${sh + 60 + i * 50}" r="4.5" fill="#E8D9C4" stroke="${OUT}" stroke-width="2"/>`).join('');
  if (o.bottom && view !== 'side') back += P(`M${cx - tw - 6} ${hip - 6} Q${cx} ${hip + 8} ${cx + tw + 6} ${hip - 6} L${cx + tw + 6} ${hip + 22} Q${cx} ${hip + 34} ${cx - tw - 6} ${hip + 22} Z`, o.bottom);
  // arms by pose: points relative to the shoulders
  const A = st.arms || 'rest', sw0 = walk == null ? 0 : Math.sin(walk * Math.PI * 2) * 22;
  const shoulderL = [cx - tw + 6, sh + 26], shoulderR = [cx + tw - 6, sh + 26];
  const pose = {
    rest: [[-12 - sw0 * .3, 120, -18 - sw0 * .6, 236], [12 + sw0 * .3, 120, 18 + sw0 * .6, 236]],
    phoneEar: [[-12, 120, -18, 236], [26, 60, -34, -92]], mug: [[-12, 120, -18, 236], [30, 110, -20, 120]], mouth: [[-12, 120, -18, 236], [20, 70, -50, -118]],
    palm: [[-12, 120, -18, 236], [40, 90, 70, 40]], reach: [[-12, 120, -18, 236], [60, 70, 150, 60]], holdPhone: [[-30, 100, 30, 120], [30, 100, -10, 116]], push: [[-12, 120, -18, 236], [50, 40, 130, 20]],
    hug: [[20, 110, 70, 120], [-20, 110, -70, 120]],
  }[A] || [[-12, 120, -18, 236], [12, 120, 18, 236]];
  const armC = id === 'claire' && (st.outfit || 'night') === 'night' ? skin : o.top, aw = armC === skin ? 15 : 22;
  const arm = (sp, p, sd) => { const flip = view === 'back' ? -1 : 1, x1 = sp[0] + p[0] * flip, y1 = sp[1] + p[1], x2 = sp[0] + p[2] * flip, y2 = sp[1] + p[3];
    return { s: limb(sp[0], sp[1], x1, y1, x2, y2, aw, armC) + (armC !== skin ? limb(x1 + (x2 - x1) * .7, y1 + (y2 - y1) * .7, x2, y2, x2, y2, 14, skin) : '') + handAt(x2, y2, skin), x: x2, y: y2 }; };
  const L = arm(shoulderL, pose[0], -1), R = arm(shoulderR, pose[1], 1);
  // props in the hand
  let prop = '';
  if (A === 'phoneEar' || A === 'holdPhone') { const x = R.x, y = R.y; prop = P(`M${x - 14} ${y - 30} h28 a6 6 0 0 1 6 6 v52 a6 6 0 0 1 -6 6 h-28 a6 6 0 0 1 -6 -6 v-52 a6 6 0 0 1 6 -6 z`, '#22262E', 3.5) + `<rect x="${x - 10}" y="${y - 25}" width="20" height="46" rx="3" fill="${st.screen || '#9FD0FF'}"/>`; }
  if (A === 'mug') prop = P(`M${R.x - 24} ${R.y - 34} h40 l-4 52 h-32 z`, '#F2F0EC', 4) + Ln(`M${R.x + 16} ${R.y - 24} q18 4 12 22 q-4 8 -14 6`, 4) + `<rect x="${R.x - 21}" y="${R.y - 30}" width="34" height="8" fill="#6B4630"/>` + Ln(`M${R.x - 10} ${R.y - 46} q8 -10 0 -20 M${R.x + 4} ${R.y - 46} q8 -10 0 -20`, 3, 'rgba(255,255,255,.6)');
  if (A === 'palm') prop = Ln(`M${R.x - 8} ${R.y - 6} l18 -3 M${R.x - 6} ${R.y + 2} l16 -2`, 2.5, '#2A3F8A');
  // order: arms behind for back view, in front otherwise
  const armsSvg = L.s + R.s + prop;
  const headSvg = head(id, st, cx, hy);
  const body = view === 'back' ? armsSvg + back + headSvg : back + headSvg + armsSvg;
  const sc = C[id].h, bob = st.bob || 0;
  const flip = view === 'side' && dir < 0 ? '' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="900" viewBox="0 0 400 900">${DEFS}<g transform="translate(200,890) scale(${sc}) translate(-200,-890) translate(0,${-bob})">${body}</g></svg>`;
}
// a head and shoulders on a pillow (for the bed shots): the head turned 90 degrees is done by the scene
function headSprite(id, st = {}) { const o = C[id][st.outfit || 'night'];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="420" viewBox="0 0 400 420">${DEFS}${P('M70 420 Q200 340 330 420 Z', o.top)}${P('M176 270 L176 372 Q200 386 224 372 L224 270 Z', SKIN)}${head(id, st, 200, 184, 188)}</svg>`; }
// Claire's hand reaching across the sheet
function handSprite() { return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300" viewBox="0 0 600 300">${DEFS}${limb(0, 180, 300, 165, 430, 150, 30, SKIN)}${P('M430 120 C470 104 520 110 540 128 C560 140 556 162 530 164 C510 172 470 176 440 172 Z', SKIN, OW)}${Ln('M470 132 l40 -4 M472 146 l46 0 M470 160 l40 4', 3)}${shade('M300 150 L540 128 L540 164 L300 190 Z')}</svg>`; }
// Lily's portrait for the framed photo
function lilyPortrait() {
  const st = { view: 'front', expr: 'smile' }; let h = head('claire', st, 200, 220).replace(/#8FB4D8/g, '#E9C46A');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500">${DEFS}<rect width="400" height="500" fill="#B9C9D6"/><circle cx="320" cy="90" r="60" fill="#F3E6B0" opacity=".7"/>${P('M60 500 Q200 360 340 500 Z', '#E9C46A')}${h}${P('M262 140 l22 -14 l8 18 z', '#F27C8C', 3)}</svg>`;
}
// the palm with the number written in blue pen
function palmSprite(k = 1) {
  const num = '+1 (555) 014-2213', n = Math.round(num.length * k);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="900" viewBox="0 0 700 900">${DEFS}${limb(350, 900, 350, 760, 350, 640, 120, SKIN)}
    ${P('M190 520 C180 380 220 260 300 250 L300 120 C300 90 340 90 342 120 L346 240 L360 80 C362 50 404 52 404 84 L400 240 L430 110 C436 82 474 86 470 116 L452 260 C470 230 520 200 540 230 C556 252 520 300 500 340 C470 420 470 520 420 600 C380 660 280 660 230 620 C200 590 192 560 190 520 Z', SKIN, 6)}
    ${shade('M380 260 L540 230 L420 600 L330 640 Z')}${Ln('M250 470 Q340 500 450 430', 3, '#C98F66')}${Ln('M240 540 Q330 560 430 520', 3, '#C98F66')}
    <text x="330" y="420" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="58" fill="#2A3F8A" transform="rotate(-12 330 420)">${num.slice(0, n)}</text></svg>`;
}
if (typeof module !== 'undefined') module.exports = { sprite, headSprite, handSprite, lilyPortrait, palmSprite };
