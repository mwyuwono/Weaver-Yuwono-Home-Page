// Clay review renders (the Rome-rear look): every named camera in src/scene/clayView.ts at 2400 x 1600, a contact
// sheet, the clay GLB (out/friday-cottage.glb, metres) and a review PDF to annotate in Preview.
// usage: DIST=<built dist> node qa/clay.mjs [outDir=../../.claude/preview/sharon-clay] [camera ...]
//        node qa/clay.mjs <outDir> --sheet   (contact sheet and PDF only, from the PNGs already there)
// Builds nothing itself: run `npm run bake && npx vite build --outDir <dist>` first (or omit DIST for the live build).
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { extname, join, normalize, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, '../package.json'));
const { chromium } = require('playwright');
const dist = resolve(process.env.DIST ?? join(here, '../../../projects/connecticut-cottage/model'));
const out = resolve(process.argv[2] ?? join(here, '../../../.claude/preview/sharon-clay'));
mkdirSync(out, { recursive: true });
mkdirSync(join(here, '../out'), { recursive: true });

// Camera names and titles, read from the source so the list cannot drift.
const src = readFileSync(join(here, '../src/scene/clayView.ts'), 'utf8');
const all = [...src.matchAll(/^\s+'([a-z-]+)': \{ title: '([^']+)'/gm)].map((m) => ({ name: m[1], title: m[2] }));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sheetOnly = process.argv.includes('--sheet');
const wanted = process.argv.slice(3).filter((a) => a !== '--sheet');
const cams = wanted.length ? all.filter((c) => wanted.includes(c.name)) : all;

if (!sheetOnly) {
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.bin': 'application/octet-stream' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  try { const body = await readFile(join(dist, path.endsWith('/') ? path + 'index.html' : path)); res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body); } catch { res.writeHead(404).end(); }
}).listen(0);
const { port } = server.address();
const browser = await chromium.launch({ ...(existsSync(CHROME) ? { executablePath: CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 2400, height: 1600 }, deviceScaleFactor: 1 });
let glbDone = false;
for (const c of cams) {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('ERR ' + e.message));
  await page.goto(`http://localhost:${port}/index.html?clay=${c.name}`);
  await page.waitForFunction(() => document.body.dataset.clayReady === '1', null, { timeout: 300000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(out, `${c.name}.png`), timeout: 300000 });
  console.log(join(out, `${c.name}.png`));
  if (!glbDone && !wanted.length) {
    const b64 = await page.evaluate(() => window.__cottageGlb());
    await writeFile(join(here, '../out/friday-cottage.glb'), Buffer.from(b64, 'base64'));
    console.log(resolve(here, '../out/friday-cottage.glb'));
    glbDone = true;
  }
  await page.close();
}
await browser.close(); server.close();

}

if (!wanted.length) {
  // Contact sheet (ImageMagick) and the review PDF (Chrome print), as for the Rome rear model.
  execFileSync('magick', ['montage', '-font', '/System/Library/Fonts/Supplemental/Arial.ttf', '-pointsize', '18', ...cams.flatMap((c) => ['-label', c.name, join(out, `${c.name}.png`)]), '-tile', '4x', '-geometry', '600x400+8+8', join(out, '00-contact-sheet.jpg')]);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const html = `<!doctype html><meta charset="utf-8"><title>Friday Cottage clay review</title>
<style>@page { size: 17in 11in; margin: 0.4in; } body { font: 11pt/1.45 Helvetica, Arial, sans-serif; color: #222; margin: 0; }
section { page-break-after: always; height: 10.1in; display: flex; flex-direction: column; } h2 { font-size: 12pt; margin: 0 0 8pt; font-weight: normal; color: #555; }
img { flex: 1; min-height: 0; object-fit: contain; width: 100%; }</style>
${cams.map((c) => `<section><h2>${esc(c.title)}</h2><img src="${c.name}.png"></section>`).join('\n')}`;
  await writeFile(join(out, 'review.html'), html);
  execFileSync(CHROME, ['--headless=new', '--no-pdf-header-footer', `--print-to-pdf=${join(out, 'friday-cottage-clay-review.pdf')}`, 'file://' + join(out, 'review.html')], { stdio: 'ignore' });
  console.log(join(out, '00-contact-sheet.jpg'));
  console.log(join(out, 'friday-cottage-clay-review.pdf'));
}
