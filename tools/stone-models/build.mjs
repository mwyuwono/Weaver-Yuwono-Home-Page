// Writes projects/stone/urn.js, the copy of models.js that the Projects page loads, with the urn alone: node tools/stone-models/build.mjs
import fs from 'fs';
const src = fs.readFileSync(new URL('models.js', import.meta.url), 'utf8');
const only = (names) => {
  const [head, ...rest] = src.split('  // model: '),
    parts = Object.fromEntries(rest.map((p) => [p.slice(0, p.indexOf('\n')), p.slice(p.indexOf('\n') + 1)]));
  const last = Object.keys(parts).pop(),
    [end, tail] = parts[last].split('  // models end\n');
  if (tail === undefined) throw new Error('models.js has lost its "models end" line');
  parts[last] = end;
  return head.slice(head.indexOf('(function')) + names.map((n) => { if (!parts[n]) throw new Error(`no model ${n}`); return parts[n]; }).join('') + tail;
};
fs.writeFileSync(new URL('../../projects/stone/urn.js', import.meta.url), `/* The urn on the Projects page. Written by tools/stone-models/build.mjs from models.js, which explains it. Edit that file, not this one. */\n${only(['urn'])}`);
