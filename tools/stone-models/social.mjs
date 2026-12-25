// Makes the landing page's link preview image from the temple corner in models.js, then shows it in Finder: node tools/stone-models/social.mjs
// Needs Playwright (npm install playwright-core in ~/Library/Caches/weaver-yuwono-qa) and ImageMagick. Give a changed image a new name: assets are cached for a day.
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
const { chromium } = createRequire(process.env.HOME + '/Library/Caches/weaver-yuwono-qa/package.json')('playwright-core');
const out = decodeURIComponent(new URL('../../projects/assets/social/landing.jpg', import.meta.url).pathname),
  png = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'landing-')), 'order.png');
const b = await chromium.launch({ channel: 'chrome' });
// Drawn at twice the size and scaled down, for smooth edges
const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
await p.setContent('<style>body{margin:0}div{position:relative;width:1200px;height:630px}</style><div></div>');
await p.addScriptTag({ content: fs.readFileSync(new URL('models.js', import.meta.url), 'utf8') });
await p.evaluate(() => {
  // The drawing stops just left of the corner column
  const m = StoneModels.mount(document.querySelector('div'), { model: 'order', follow: false, map: 4096, wipe: 0.36 });
  if (!m) throw new Error('WebGL2 is missing');
  m.light(1.25, 1);
  m.still();
});
await p.waitForTimeout(500);
await p.screenshot({ path: png });
await b.close();
execFileSync('magick', [png, '-resize', '1200x630', '-strip', '-sampling-factor', '4:4:4', '-quality', '86', out]);
execFileSync('open', ['-R', out]);
console.log(out, fs.statSync(out).size);
