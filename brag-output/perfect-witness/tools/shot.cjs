// node tools/shot.js <page.html> <out.png> [w h]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); const D = path.dirname(__dirname);
(async () => { const [pg, out, w = 1800, h = 900] = process.argv.slice(2); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('pageerror', (e) => console.error('pageerror', e.message)); p.on('console', (m) => m.type() === 'error' && console.error(m.text()));
  await p.route('http://pw.local/**', (r) => { const f = path.join(D, decodeURIComponent(new URL(r.request().url()).pathname)); fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : 'text/html' }) : r.fulfill({ status: 404, body: '' }); });
  await p.goto('http://pw.local/' + pg); await p.waitForFunction('window.done', null, { timeout: 120000 }); await p.screenshot({ path: out }); await b.close(); })();
