// node tools/frames.cjs out_dir t1 t2 ...  -> out_dir/f_<t>.png (half size)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); const D = path.dirname(__dirname);
(async () => { const [out, ...ts] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', (e) => console.error('pageerror', e.message)); p.on('console', (m) => m.type() === 'error' && console.error(m.text()));
  await p.route('http://pw.local/**', (r) => { const f = path.join(D, decodeURIComponent(new URL(r.request().url()).pathname)); fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'text/html' }) : r.fulfill({ status: 404, body: '' }); });
  await p.goto('http://pw.local/tools/filmprev.html'); await p.waitForFunction('window.done', null, { timeout: 180000 });
  for (const t of ts) { const t0 = Date.now(); await p.evaluate((t) => PWF.render(+t), t); await p.screenshot({ path: `${out}/f_${t}.png`, scale: 'css', clip: { x: 0, y: 0, width: 1080, height: 1920 } }); console.log(t, Date.now() - t0, 'ms'); }
  await b.close(); })();
