// Makes the hub card and the social image from the page's own styles: node tools/bullfinch/images.mjs
// Needs the static server on port 8765, Playwright (npm install playwright-core in ~/Library/Caches/weaver-yuwono-qa) and ImageMagick.
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { hero } from './page.mjs';
const { chromium } = createRequire(process.env.HOME + '/Library/Caches/weaver-yuwono-qa/package.json')('playwright-core');
const A = decodeURIComponent(new URL('../../projects/assets/', import.meta.url).pathname),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bullfinch-'));
const finding = hero.match(/<div class="glass find"[\s\S]*?(?=\s*<div class="wings")/)[0].replace(/<small>[\s\S]*?<\/small>/, '');
// The hero's arch, finding and light, set for a 3:2 card and a 1200 x 630 preview.
const css = `body{overflow:hidden}.page{width:100vw;height:100vh;position:relative;--x:62px;--y:62px}.halo{animation:none!important}.find *,.glass{animation:none!important}
.niche{left:var(--al);top:var(--at);width:var(--aw);height:900px}.find,.cast.find{left:var(--fl);top:var(--ft);width:var(--fw)}.niche .cast.find{left:calc(var(--fl) - var(--al));top:calc(var(--ft) - var(--at))}
.find .sum,.find .btn{display:none}.find .headline{margin-bottom:2px}.find{padding:24px 28px 26px}
.card3{background:var(--lit)}.card3 .niche,.card3 .lit{background:var(--wall)}.card3{--al:122px;--at:20px;--aw:328px;--fl:70px;--ft:126px;--fw:404px}.card3 .headline{font-size:46px}.card3 .who b{font-size:23px}.card3 .mk{--s:31px}
.social{--al:694px;--at:44px;--aw:430px;--fl:612px;--ft:214px;--fw:510px;--x:84px;--y:84px}.social .headline{font-size:60px}.social .who b{font-size:27px}.social .mk{--s:36px}
.social h1{position:absolute;left:64px;top:206px;font:560 116px/.95 var(--serif);letter-spacing:-.036em}.social .by{position:absolute;left:70px;top:340px;width:440px;text-wrap:balance;font:420 31px/1.22 var(--serif);letter-spacing:-.016em}`;
const cast = (d) => `<div class="cast find" style="--d:${d}"></div>`;
const scene = (cls, extra) =>
  `<!doctype html><base href="http://localhost:8765/projects/bullfinch/"><link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&family=Newsreader:ital,opsz,wght@0,6..72,300..800;1,6..72,300..800&display=block" rel="stylesheet"><link rel="stylesheet" href="bullfinch.css"><style>${css}</style><div class="page ${cls}">${extra}${cast(0.2)}<div class="niche"><div class="sh"></div><div class="lit"></div>${cast(0.42)}</div>${finding}</div>`;
const b = await chromium.launch({ channel: 'chrome' });
async function shoot(name, w, h, scale, html) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  await p.goto('http://localhost:8765/projects/bullfinch/orb.js');
  await p.setContent(html, { waitUntil: 'networkidle' });
  await p.evaluate(async () => {
    await document.fonts.ready;
    const c = document.querySelector('.glass.find');
    document.querySelector('.page').style.setProperty('--fh', c.offsetHeight + 'px');
  });
  await p.waitForTimeout(300);
  const f = path.join(tmp, name + '.png');
  await p.screenshot({ path: f });
  await p.close();
  return f;
}
const card = await shoot('card', 561, 374, 3, scene('card3', '')),
  soc = await shoot(
    'social',
    1200,
    630,
    2,
    scene('social', '<h1>Bullfinch</h1><p class="by">It connects what is in our messages, email and files, and prepares the next step before we ask.</p>'),
  );
await b.close();
const im = (...a) => execFileSync('magick', a, { stdio: ['ignore', 'inherit', 'ignore'] });
for (const w of [840, 1680])
  im(card, '-resize', `${w}x${(w * 2) / 3}!`, '-strip', '-quality', '84', `${A}images/bullfinch-card-${w}.webp`);
im(soc, '-resize', '1200x630!', '-strip', '-quality', '86', `${A}social/bullfinch.jpg`);
fs.rmSync(tmp, { recursive: true });
// Show the finished images in Finder.
execFileSync('open', ['-R', `${A}images/bullfinch-card-1680.webp`, `${A}social/bullfinch.jpg`]);
