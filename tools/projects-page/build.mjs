// Writes projects/index.html, the Personal tab of the Projects page: node tools/projects-page/build.mjs
// Words, pictures and order come from projects/projects-data.js; the layout is here. Styles and motion: projects/hub.css, projects/hub.js.
import fs from 'fs';
const OUT = new URL('../../projects/', import.meta.url),
  read = (f) => fs.readFileSync(new URL(f, OUT), 'utf8');
const win = {};
new Function('window', read('projects-data.js'))(win);
const ORB = new Function(`${read('bulfinch/orb.js')}; return ORB;`)();
const PROFESSIONAL = 'https://work.weaver-yuwono.com/',
  HERE = 'https://weaver-yuwono.com/projects/';
const ABOUT = 'Personal projects by Matt Weaver-Yuwono: architecture, artworks, software tools and built projects.';
const FONTS =
  'https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,500&family=Inter:opsz,wght@14..32,400..700&family=Newsreader:ital,opsz,wght@0,6..72,300..800;1,6..72,300..800&display=swap';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const projects = win.WY_PROJECTS;
const at = (slug) => projects.find((p) => p.slug === slug) || (() => { throw new Error(`projects-data.js has no ${slug}`); })();
const link = (p) => p.href || `${p.slug}/`;

const words = (p) => {
  const type = p.cardType || p.type,
    place = [p.location, p.year].filter(Boolean).join(' · ');
  return `<div class="pp-t">
<h2>${esc(p.title)}</h2>
<p>${esc(p.cardHeadline || p.headline)}</p>
<p class="pp-meta"><span>${esc(place)}</span><span>${esc(type)}</span></p>
</div>`;
};
// sizes and srcset come before src, or the browser may fetch the wrong file first
const picture = ({ card: c }, sizes) =>
  `<img loading="lazy" decoding="async"${c.srcset ? ` sizes="${sizes}" srcset="${esc(c.srcset)}"` : ''} src="${esc(c.src)}" alt="${esc(c.alt)}"${c.position ? ` style="object-position:${c.position}"` : ''}>`;

// The opening: a Bulfinch finding on glass, in front of the arch that also inverts the page's title
const opening = (p) => {
  const f = p.card.finding,
    title = f.title.split(' ').map((w, i) => `<span style="--n:${i};display:inline-block">${esc(w)}</span>`).join(' ');
  return `<a class="pp-lead" href="${link(p)}">
<div class="pp-stage pp-find" data-sun="96">
<div class="bf-niche" aria-hidden="true"><div class="bf-sh"></div><div class="bf-name">Projects</div><div class="bf-lit"><div class="bf-name">Projects</div></div></div>
<div class="pp-obj pp-glass"><div class="bf-cast"></div>
<div class="bf-glass bf-finding" data-near role="img" aria-label="${esc(p.card.alt)}">
<div class="bf-halo" aria-hidden="true"><span><i></i></span><i></i></div>
<div class="bf-who"><span class="bf-mk">${ORB.html('100%', null, { id: 'hub', crop: true, boost: 1.7 })}</span><b>Bulfinch</b><small>${esc(f.where)}</small></div>
<p class="bf-big"><span class="bf-words">${title}</span></p><span class="bf-btn">${esc(f.action)}</span>
</div>
</div>
</div>
${words(p)}
</a>`;
};

// Quick Text: hub.js steps the simulation; without it the finished prompt shows
const typing = ({ card: { typing: t, alt } }) => {
  const each = (list, tag, n) => list.map((x, i) => `<${tag}${n ? ` style="--i:${i}"` : ''}>${esc(x)}</${tag}>`).join('');
  return `<div class="qt" role="img" aria-label="${esc(alt)}"><div class="qt-set"><div class="qt-field"><span class="bf-halo bf-calm"><i></i><span><i></i></span></span><div class="qt-line"><span class="qt-ask">${esc(t.ask)}</span><span class="qt-code">${each([...t.code], 'i')}</span><span class="qt-full">${each(t.phrase.split(' '), 'span', true)}</span><span class="qt-caret"></span></div><div class="qt-send"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></path></svg></div></div><div class="qt-tip"><span>${esc(t.phrase)}</span><b>Space</b></div></div></div>`;
};
const front = (p) => `<a class="rl-link" href="${link(p)}">
<div class="rl" data-sun="56"><svg class="rl-wall" aria-hidden="true"></svg><div class="rl-pic">${typing(p)}</div><svg class="rl-front" aria-hidden="true"></svg><div class="rl-text">${words(p)}</div></div>
</a>`;

const house = (p) => `<a class="pp-card pn-card pn-2 hl-house" href="${link(p)}">
<div class="rl-arch" data-sun="44">${picture(p, '(max-width: 680px) 100vw, 50vw')}<svg aria-hidden="true"><path fill="var(--shade)" fill-rule="evenodd"></path></svg></div>
${words(p)}
</a>`;
const bay = (p) => `<a class="ra-bay" href="${link(p)}"><div class="ra-pic">${picture(p, '(max-width: 680px) 80vw, 30vw')}</div>${words(p)}</a>`;

// Each project has its own setting. A new one needs a place here as well as in projects-data.js.
const [lead, second] = ['bulfinch', 'quick-text'].map(at),
  houses = ['connecticut-cottage', 'rome-renovation'].map(at),
  bays = projects.filter((p) => ![lead, second, ...houses].includes(p));
if (bays.length !== 3) throw new Error(`The arcade has three bays; ${bays.length} projects are left for it: ${bays.map((p) => p.slug).join(', ')}`);

fs.writeFileSync(
  new URL('index.html', OUT),
  `<!DOCTYPE html>
<html lang="en" class="no-js">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <!-- Written by tools/projects-page/build.mjs. Edit projects-data.js or the build file, not this one. -->
    <title>Personal projects — Matt Weaver-Yuwono</title>
    <meta name="description" content="${ABOUT}">
    <link rel="canonical" href="${HERE}">
    <meta property="og:type" content="website">
    <meta property="og:title" content="Personal projects — Matt Weaver-Yuwono">
    <meta property="og:description" content="Architecture, artworks, software tools and built projects.">
    <meta property="og:url" content="${HERE}">
    <meta property="og:image" content="${HERE}assets/social/projects.jpg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="theme-color" content="#ece7dd">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="${esc(FONTS)}" rel="stylesheet">
    <link rel="stylesheet" href="hub.css">
    <link rel="stylesheet" href="/transitions.css">
    <script src="/transitions.js"></script>
    <script src="hub.js" defer></script>
    <script src="/analytics.js" defer></script>
</head>
<body>
<div class="bf">
<div class="pp-page">
<main class="pp pp-own">
<div class="bf-top"><a href="/"><img src="assets/images/wy-logo.svg" alt="" width="40" height="30"><span>Weaver - Yuwono</span></a></div>
<header class="pp-hero">
<h1 class="bf-name">Projects</h1>
<div class="pp-id">
<p class="pp-who">Matt Weaver-Yuwono</p>
<p class="pp-role">Principal Product Designer<br>Greater Boston</p>
<ul class="pp-contact">
<li><a href="https://www.linkedin.com/in/mattweaveryuwono/">LinkedIn</a></li>
</ul>
<nav class="pp-tabs" aria-label="Projects">
<a class="pp-tab" href="${PROFESSIONAL}">Professional</a>
<a class="pp-tab" href="/projects/" aria-current="page">Personal</a>
</nav>
</div>
${opening(lead)}
</header>
${front(second)}
<div class="pn-list hl-list">
${houses.map(house).join('\n')}
</div>
<div class="ra-row" data-sun="42">
${bays.map(bay).join('\n')}
</div>
</main>
<nav class="bf-onward pp-foot hl-ground" aria-label="More"><a href="/">Home</a><a class="bf-next" href="${PROFESSIONAL}"><small>Projects</small>Professional</a></nav>
</div>
</div>
</body>
</html>
`,
);
