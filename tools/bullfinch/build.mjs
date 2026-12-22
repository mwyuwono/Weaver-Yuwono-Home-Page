// Builds the two HTML files of the Bullfinch case page: node tools/bullfinch/build.mjs
// Edit words in page.mjs, the demo's drawing in demo.mjs, and everything else directly in projects/bullfinch/.
import fs from 'fs';
import { page } from './page.mjs';
import { stage, CAPS } from './demo.mjs';
const OUT = new URL('../../projects/bullfinch/', import.meta.url);
const TITLE = 'Bullfinch',
  SITE = 'https://weaver-yuwono.com/projects/';
const ABOUT =
  'Bullfinch is the AI chief of staff I designed and built. It draws insights from our messages, email, calendar and files, prepares the next step before we ask, and keeps me learning.';
const FONTS =
  'https://fonts.googleapis.com/css2?family=Bodoni+Moda:wght@400;500&family=Inter:opsz,wght@14..32,400..700&family=Newsreader:ital,opsz,wght@0,6..72,300..800;1,6..72,300..800&family=Noto+Sans:wght@400&display=swap';

// The footer follows the order of projects-data.js, as case.js does for the other pages. Run the build again if that order changes.
const win = {};
new Function('window', fs.readFileSync(new URL('../projects-data.js', OUT), 'utf8'))(win);
const pages = win.WY_PROJECTS.filter((p) => !p.href),
  here = pages.findIndex((p) => p.slug === 'bullfinch');
if (here < 0) throw new Error('Add bullfinch to projects/projects-data.js first.');

fs.writeFileSync(
  new URL('index.html', OUT),
  `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${TITLE} — Weaver-Yuwono</title>
    <meta name="description" content="${ABOUT}">
    <link rel="canonical" href="${SITE}bullfinch/">
    <meta property="og:type" content="article">
    <meta property="og:title" content="${TITLE}">
    <meta property="og:description" content="${ABOUT}">
    <meta property="og:url" content="${SITE}bullfinch/">
    <meta property="og:image" content="${SITE}assets/social/bullfinch.jpg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="${FONTS.replaceAll('&', '&amp;')}" rel="stylesheet">
    <link rel="stylesheet" href="bullfinch.css">
    <script src="orb.js" defer></script>
    <script src="bullfinch.js" defer></script>
    <script src="/analytics.js" defer></script>
</head>
<body data-project="bullfinch">
${page(pages[(here + 1) % pages.length])}
</body>
</html>
`,
);

fs.writeFileSync(
  new URL('demo/index.html', OUT),
  `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex">
    <title>Bullfinch checks a claim worksheet</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&amp;family=Newsreader:ital,opsz,wght@0,6..72,300..800;1,6..72,300..800&amp;display=swap" rel="stylesheet">
    <link rel="stylesheet" href="demo.css">
</head>
<body>
<p class="sr-only">A Mac or an iPhone shows an unsent email to an insurance adjuster with a claim worksheet. A Bullfinch notification reads: One line does not add up. It opens over the email and shows the check. ${CAPS.join(' ')}</p>
<div id="frame">
<p class="sr-only" id="status" role="status"></p>
<div class="stage wide" id="wide"><div class="art" aria-hidden="true">
${stage(false).html}
</div></div>
<div class="stage phone" id="phone"><div class="art" aria-hidden="true">
${stage(true).html}
</div></div>
<div class="transport" id="transport">
<button type="button" id="play" aria-label="Play"><svg viewBox="0 0 16 16" aria-hidden="true"><path id="icon" d="M4.5 2.5 L13 8 L4.5 13.5 Z"/></svg></button>
<input type="range" id="scrub" min="0" max="16000" step="50" value="0" aria-label="Playback position">
</div>
</div>
<script src="../orb.js"></script>
<script src="demo.js"></script>
</body>
</html>
`,
);
