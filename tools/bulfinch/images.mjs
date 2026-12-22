// Makes the social image from the page's own styles and the hub card's words in projects-data.js: node tools/bulfinch/images.mjs
// Needs the static server on port 8765, Playwright (npm install playwright-core in ~/Library/Caches/weaver-yuwono-qa) and ImageMagick.
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { hero } from './page.mjs';
const { chromium } = createRequire(process.env.HOME + '/Library/Caches/weaver-yuwono-qa/package.json')('playwright-core');
const A = decodeURIComponent(new URL('../../projects/assets/', import.meta.url).pathname),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bulfinch-'));
const win = {};
new Function('window', fs.readFileSync(new URL('../../projects/projects-data.js', import.meta.url), 'utf8'))(win);
const project = win.WY_PROJECTS.find((p) => p.slug === 'bulfinch'),
  f = project.card.finding;
// The hero's own finding card, with the hub card's words.
const finding = hero
  .match(/<div class="glass find"[\s\S]*?(?=\s*<div class="wings")/)[0]
  .replace(/<small>[\s\S]*?<\/small>/, `<small>${f.where}</small>`)
  .replace(/<p class="headline">[\s\S]*?<\/p>/, `<p class="headline">${f.title}</p>`)
  .replace(/(<a class="btn"[^>]*>)[\s\S]*?<\/a>/, `$1${f.action}</a>`);
const css = `body{overflow:hidden}.page{width:100vw;height:100vh;position:relative;--x:84px;--y:84px}.halo{animation:none!important}.find *,.glass{animation:none!important}
.niche{left:var(--al);top:var(--at);width:var(--aw);height:900px}.find,.cast.find{left:var(--fl);top:var(--ft);width:var(--fw)}.niche .cast.find{left:calc(var(--fl) - var(--al));top:calc(var(--ft) - var(--at))}
.find .sum{display:none}.find{padding:26px 32px 32px}
.social{--al:694px;--at:44px;--aw:430px;--fl:606px;--ft:196px;--fw:520px}.social .find .headline{font-size:42px;margin:16px 0 24px}.social .who b{font-size:27px}.social .who small{font-size:19px}.social .mk{--s:36px}.social .find .btn{margin:0;min-height:56px;padding:0 26px;border-radius:28px;font-size:19px}
.social h1{position:absolute;left:64px;top:150px;font:560 116px/.95 var(--serif);letter-spacing:-.036em}.social .by{position:absolute;left:70px;top:290px;width:450px;text-wrap:pretty;font:420 28px/1.27 var(--serif);letter-spacing:-.012em}`;
const cast = (d) => `<div class="cast find" style="--d:${d}"></div>`;
const scene = (cls, extra) =>
  `<!doctype html><base href="http://localhost:8765/projects/bulfinch/"><link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&family=Newsreader:ital,opsz,wght@0,6..72,300..800;1,6..72,300..800&display=block" rel="stylesheet"><link rel="stylesheet" href="bulfinch.css"><style>${css}</style><div class="page ${cls}">${extra}${cast(0.2)}<div class="niche"><div class="sh"></div><div class="lit"></div>${cast(0.42)}</div>${finding}</div>`;
const b = await chromium.launch({ channel: 'chrome' });
async function shoot(name, w, h, scale, html) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  await p.goto('http://localhost:8765/projects/bulfinch/orb.js');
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
const soc = await shoot(
    'social',
    1200,
    630,
    2,
    scene('social', `<h1>Bulfinch</h1><p class="by">${project.headline.replace('day-to-day', '<span style="white-space:nowrap">day-to-day</span>')}</p>`),
  );
await b.close();
const im = (...a) => execFileSync('magick', a, { stdio: ['ignore', 'inherit', 'ignore'] });
im(soc, '-resize', '1200x630!', '-strip', '-quality', '86', `${A}social/bulfinch-v2.jpg`);
fs.rmSync(tmp, { recursive: true });
// Show the finished image in Finder.
execFileSync('open', ['-R', `${A}social/bulfinch-v2.jpg`]);
