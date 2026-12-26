// node render.js <part> stills 1.0,5.2,...   |   node render.js <part> frames [workers]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const D = __dirname, part = process.argv[2] || '1', mode = process.argv[3] || 'stills', arg = process.argv[4];
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
async function page(b) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', (e) => console.error('pageerror', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.error('console', m.text()); });
  await p.route('http://film.local/**', (r) => { const u = new URL(r.request().url()); const f = path.join(D, decodeURIComponent(u.pathname));
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream' }); });
  await p.goto(`http://film.local/film.html?part=${part}`); await p.waitForFunction('window.ready === true', null, { timeout: 120000 }); return p;
}
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
(async () => {
  const spec = JSON.parse(fs.readFileSync(`${D}/work/spec-${part}.json`)); const total = spec.total, N = Math.round(total * 30);
  if (mode === 'stills') { const b = await chromium.launch({ args: ARGS }); const p = await page(b); fs.mkdirSync(`${D}/work/stills`, { recursive: true });
    for (const s of arg.split(',')) { const t0 = Date.now(); await p.evaluate((t) => window.render(t), +s); await p.screenshot({ path: `${D}/work/stills/p${part}-${s}.jpg`, type: 'jpeg', quality: 88 }); console.log(s, Date.now() - t0, 'ms'); }
    await b.close(); return; }
  const out = `${D}/work/frames-${part}`; fs.mkdirSync(out, { recursive: true }); const nw = +(arg || 4);
  const todo = []; for (let i = 0; i < N; i++) if (!fs.existsSync(`${out}/f${String(i).padStart(5, '0')}.jpg`)) todo.push(i);
  console.log(`part ${part}: ${N} frames, ${todo.length} to render, ${nw} workers`); const t0 = Date.now(); let done = 0;
  await Promise.all([...Array(nw)].map(async (_, w) => { const b = await chromium.launch({ args: ARGS }); const p = await page(b);
    for (let j = w; j < todo.length; j += nw) { const i = todo[j]; await p.evaluate((t) => window.render(t), i / 30); await p.screenshot({ path: `${out}/f${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93 });
      if (++done % 60 === 0) console.log(done, '/', todo.length, ((Date.now() - t0) / done / 1000 * nw).toFixed(2), 's/frame/worker'); }
    await b.close(); }));
  console.log('done', ((Date.now() - t0) / 60000).toFixed(1), 'min');
})();
