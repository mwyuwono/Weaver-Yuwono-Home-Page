// Checks the race's numbers and timing: node --test tools/quick-text-race/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const load = () => { const module = { exports: {} }; new Function('module', fs.readFileSync(new URL('../../projects/quick-text/race.js', import.meta.url), 'utf8'))(module); return module.exports; };
const race = load(), P = race.DEFAULTS.fullPrompt, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);

test('the prompt is the exact text', () => {
  assert.equal(P.length, 259);
  assert.equal(P.replace(/\n/g, '').length, 257);
  assert.equal(P.split(/\s+/).length, 41);
  assert.ok(P.includes('\n\n') && P.includes('I’ll') && P.includes("project's") && P.includes('steps.\n'));
});
test('default numbers', () => {
  const m = race.metrics();
  near(m.standardWords, 51.8); near(m.baselineCharsPerSec, 3.75); near(m.typingDurationSec, 69.0667, 1e-3);
  assert.equal(m.quickTextTypedChars, 36); near(m.quickTextDurationSec, 9.85); assert.equal(m.quickTextWpm, 316); assert.equal(m.speedMultiplier, '7.0');
});
test('shortcut only', () => {
  const m = race.metrics({ typedPrefix: '' });
  assert.equal(m.quickTextTypedChars, 8); near(m.quickTextDurationSec, 2.3833, 1e-3); assert.equal(m.quickTextWpm, 1304); assert.equal(m.speedMultiplier, '29.0');
  assert.match(race.html({ typedPrefix: '' }), /1,304 wpm[\s\S]*versus 45 typing/);
});
test('every setting reaches the words on screen', () => {
  for (const o of [{ baselineWpm: 60 }, { triggerPauseMs: 1000 }, { shortcutTrigger: 'x' }, { typedPrefix: 'I’ll ' }, { fullPrompt: 'I’ll proceed in a new chat. And stop.' }]) {
    const m = race.metrics(o), h = race.html(o);
    assert.notDeepEqual(m, race.metrics());
    assert.ok(h.includes(`${m.speedMultiplier}× faster`) && h.includes(`<em>${m.quickTextWpm.toLocaleString('en-US')} wpm</em>`) && h.includes(`versus ${o.baselineWpm || 45} typing`));
  }
});
test('a prefix that does not begin the prompt is dropped', () => {
  const warn = console.warn; console.warn = () => {};
  assert.deepEqual(race.metrics({ typedPrefix: 'Something else ' }), race.metrics({ typedPrefix: '' }));
  console.warn = warn;
});
test('both rows type the same keys at the same moments until the shortcut ends', () => {
  const line = race.timeline(), m = race.metrics();
  for (let t = 0; t < line.idle + (9.6 / 2.5) * 1000; t += 7) { const f = race.frameAt(t); assert.equal(f.typing, f.quick); assert.equal(f.done, false); }
  let was = 0;
  for (let i = 1; i <= m.characters; i++) { const gap = (race.keyTime(i) - was) * m.baselineCharsPerSec; assert.ok(gap > 0.849 && gap < 1.151, `key ${i}: ${gap}`); was = race.keyTime(i); }
  near(was, m.typingDurationSec); near(race.keyTime(36), 9.6);
});
test('beat, expansion, contrast and the two endings', () => {
  const at = (sec, o) => race.frameAt(500 + (sec / 2.5) * 1000, o);
  assert.equal(at(9.59).phase, 'type'); assert.equal(at(9.7).phase, 'beat'); assert.equal(at(9.7).quick, 36);
  assert.equal(at(9.86).phase, 'contrast'); assert.ok(at(9.86).done && at(9.86).wash > 0.9); assert.equal(at(14).quickSec, race.metrics().quickTextDurationSec);
  assert.ok(at(14).typing > at(10).typing);
  near(race.timeline().simEnd, 14.85); near(race.timeline({ finishMode: 'runToEnd' }).simEnd, 69.0667, 1e-3);
  assert.equal(race.frameAt(race.timeline({ finishMode: 'runToEnd' }).run, { finishMode: 'runToEnd' }).typing, 259);
});
test('the Quick Text window starts closed, opens once with the phrase, and closes after the words have faded', () => {
  const line = race.timeline(), at = (t) => race.frameAt(t);
  assert.equal(at(0).open, 0); assert.equal(at(4430).open, 0); assert.equal(at(line.run).open, 1); assert.equal(at(line.hold).open, 1);
  for (let t = 4400, last = 0; t < line.hold; t += 8) { const f = at(t); assert.ok(f.open >= last && (!f.done || f.open >= f.pour)); last = f.open; }
  for (let t = line.hold, last = 1; t <= line.total; t += 8) { const f = at(t); assert.ok(f.open <= last && (f.open === 1 || f.opacity === 0)); last = f.open; }
  near(at(line.total).open, 0);
});
test('the counts are the characters in each window', () => {
  const line = race.timeline(), at = (t) => { const f = race.frameAt(t); return [f.typingCount, f.quickCount]; };
  assert.deepEqual(at(0), [0, 0]);
  for (let t = 0, last = [0, 0]; t < line.hold; t += 16) { const now = at(t); assert.ok(now[0] >= last[0] && now[1] >= last[1]); last = now; }
  assert.equal(at(4430)[1], 36); assert.deepEqual(at(line.run), [race.frameAt(line.run).typing, 259]);
});
