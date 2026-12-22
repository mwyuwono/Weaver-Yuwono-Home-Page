// Rome 2022 second-floor sheet: the plan from rome-second-floor-v3.svg (drawn from the 2022 CAD file) set on a 36x24 in
// sheet like the plotted 2021 ones (projects/assets/sheets/rome-renovation-NN.svg.gz + .jpg). There is no plotted 2022 sheet, so the
// sheet says it is redrawn from the CAD file. Existing and new walls are both black, as on the plotted sheets.
//   node tools/rome-plans/sheet2022.mjs   (needs rsvg-convert and magick)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync as run } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PLAN = path.join(HERE, '../../projects/assets/plans/rome-second-floor-v3.svg');
const OUT = path.join(HERE, '../../projects/assets/sheets/rome-renovation-11');
const src = fs.readFileSync(PLAN, 'utf8');
const [vx, vy, vw, vh] = src.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
const body = src.slice(src.indexOf('</style>') + 8, src.lastIndexOf('</svg>'));
const k = 34; // px per foot on the 2592 x 1728 sheet
const tx = 150 + (2140 - vw * k) / 2 - vx * k, ty = 260 - vy * k;
const css = `.rp-tint{fill:#fff}.rp-poche{fill:#000}.rp-new .rp-poche{fill:#000}.rp-wall,.rp-line,.rp-swing,.rp-fine,.rp-head{fill:none;stroke:#000;stroke-width:2.6px;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}` +
  `.rp-swing{opacity:.25}.rp-fine{stroke:#444;stroke-width:1.6px}.rp-head{stroke:#444;stroke-width:1.6px;stroke-dasharray:10 8}.rp-new .rp-wall,.rp-new .rp-line,.rp-new .rp-swing,.rp-new .rp-fine,.rp-new .rp-head{stroke:#000}.rp-new .rp-fine,.rp-new .rp-head{stroke:#444}` +
  `.rp-demo,.rp-label.is-old{display:none}.rp-label,.rp-scale-label{font-family:Helvetica,Arial,sans-serif;font-size:1.05px;fill:#000;text-anchor:middle}.rp-scale-label{font-size:1.1px}` +
  `.t{font-family:Helvetica,Arial,sans-serif;fill:#000}`;
const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="2592" height="1728" viewBox="0 0 2592 1728">` +
  `<style>${css}</style><rect width="2592" height="1728" fill="#fff"/><rect x="54" y="38" width="2484" height="1652" fill="none" stroke="#000" stroke-width="2"/>` +
  `<text class="t" x="150" y="190" font-size="40" font-weight="700">SECOND FLOOR PLAN</text><path d="M150 206H620" stroke="#000" stroke-width="3"/>` +
  `<g transform="translate(${tx} ${ty}) scale(${k})">${body}</g>` +
  `<path d="M2290 90V1650" stroke="#000" stroke-width="3"/>` +
  `<text class="t" x="2310" y="1440" font-size="34" font-weight="700">Second Floor</text>` +
  `<text class="t" x="2310" y="1486" font-size="34">2022 revision</text>` +
  `<text class="t" x="2310" y="1536" font-size="21">Redrawn from the</text>` +
  `<text class="t" x="2310" y="1564" font-size="21">2022 CAD file</text></svg>\n`;
fs.writeFileSync(`${OUT}.svg`, svg);
run('rsvg-convert', ['-w', '2000', '-b', 'white', `${OUT}.svg`, '-o', `${OUT}.png`]);
run('magick', [`${OUT}.png`, '-strip', '-quality', '82', `${OUT}.jpg`]);
fs.rmSync(`${OUT}.png`);
run('gzip', ['-9nf', `${OUT}.svg`]); // the site serves the drawing as .svg.gz
console.log(path.relative(process.cwd(), OUT), `${(svg.length / 1024).toFixed(0)} KB svg,`, `${(fs.statSync(`${OUT}.jpg`).size / 1024).toFixed(0)} KB jpg`);
