// The match rules for 2-5 players, checked over thousands of random evenings (logic taken straight from js/data.js).
const fs = require('fs'), assert = require('assert');
const { winnerStays } = require('../analytics.js');
const src = fs.readFileSync(require('path').join(__dirname, '../js/data.js'), 'utf8');
const grab = re => src.match(re)[0];
eval([grab(/const C5 = \[[\s\S]*?\n\];/), grab(/const C6 = .*;/), grab(/const C4 = .*;/), grab(/const series = .*;/), grab(/const cycAt = [\s\S]*?;\n/), grab(/const slots = .*;/), grab(/function nextTeams\(d\) \{[\s\S]*?\n\}/)].join('\n').replace(/const (\w+) =/g, 'global.$1 ='));
const P = [1, 2, 3, 4, 5], P6 = [1, 2, 3, 4, 5, 6], key = (a, b) => [a, b].sort().join();
const play = (mode, wins, quickFrom = null) => { const d = { order: P6.slice(0, mode), mode, matches: [], rotFrom: 0, quickFrom }; for (const w of wins) d.matches.push({ ...nextTeams(d), win: w }); return d.matches; };
const rnd = n => Array.from({ length: n }, () => 1 + (Math.random() < .5));
// 6 players: rounds of 3 matches with fixed pairs (each pair rests once per round); round 1 is 1+6, 2+5, 3+4;
// over 5 rounds everyone partners everyone, plays 10 and rests 5
{ const ms = play(6, rnd(15)), games = id => ms.filter(m => [...m.t1, ...m.t2].includes(id)).length, partners = new Map();
  assert.deepEqual([...new Set(ms.slice(0, 3).flatMap(m => [key(...m.t1), key(...m.t2)]))].sort(), ['1,6', '2,5', '3,4'], 'round 1: strongest with weakest');
  for (let r = 0; r < 5; r++) { const c = ms.slice(r * 3, r * 3 + 3);
    assert.deepEqual(c.flatMap(m => [m.rest, m.rest2]).sort(), P6, 'everyone rests once per round');
    assert.equal(new Set(c.flatMap(m => [key(...m.t1), key(...m.t2)])).size, 3, 'three fixed pairs per round');
    for (const m of c) { assert.equal(new Set([...m.t1, ...m.t2, m.rest, m.rest2]).size, 6, 'all six in every match'); assert.equal(key(m.rest, m.rest2), [...new Set(c.flatMap(x => [key(...x.t1), key(...x.t2)]))].find(p => p !== key(...m.t1) && p !== key(...m.t2)), 'the third pair rests'); } }
  for (const m of ms) for (const t of [m.t1, m.t2]) partners.set(key(...t), (partners.get(key(...t)) || 0) + 1);
  assert.equal(partners.size, 15, 'everyone partners everyone'); assert([...partners.values()].every(v => v === 2));
  for (const id of P6) assert.equal(games(id), 10);
  assert.deepEqual(play(6, rnd(16))[15].t1, ms[0].t1, 'then it starts again'); }
// 5 players: per 5 matches everyone rests once and partners each other player once
for (let k = 0; k < 200; k++) { const ms = play(5, rnd(10));
  for (let r = 0; r < 2; r++) { const c = ms.slice(r * 5, r * 5 + 5), rests = c.map(m => m.rest).sort(), pairs = c.flatMap(m => [key(...m.t1), key(...m.t2)]);
    assert.deepEqual(rests, P); assert.equal(new Set(pairs).size, 10); } }
// 4 players: same teams until one side has 2 wins, then the next split; 3 splits = everyone partners everyone
for (let k = 0; k < 2000; k++) { const ms = play(4, rnd(12)); let w = [0, 0], split = 0, seen = [];
  for (const m of ms) { assert.equal(m.rest, null); const s = [key(...m.t1), key(...m.t2)].sort().join('|');
    if (!seen.length || seen[seen.length - 1] !== s) { if (seen.length) assert(Math.max(...w) === 2, 'teams only change after a best of 3'); seen.push(s); w = [0, 0]; }
    w[m.win - 1]++; assert(Math.max(...w) <= 2); }
  const firstThree = new Set(seen.slice(0, 3).flatMap(s => s.split('|'))); if (seen.length >= 3) assert.equal(firstThree.size, 6, 'all 6 partnerships in one cycle'); }
// 4 players, short on time: after the switch every match is a new pairing, never the one being played at the switch,
// and any 3 matches in a row after it are the 3 pairings (all 6 partnerships)
for (let k = 0; k < 2000; k++) { const q = Math.floor(Math.random() * 7), ms = play(4, rnd(q + 6), q), split = m => [key(...m.t1), key(...m.t2)].sort().join('|');
  for (let i = Math.max(q, 1); i < ms.length; i++) if (i > q || ms.slice(0, q).length) assert.notEqual(split(ms[i]), split(ms[i - 1]), 'a new pairing every match after the switch');
  for (let i = q; i + 3 <= ms.length; i++) assert.equal(new Set(ms.slice(i, i + 3).flatMap(m => [key(...m.t1), key(...m.t2)])).size, 6, 'three in a row cover every partnership'); }
// 3 players: singles, winner stays, nobody plays more than 3 in a row, the resting player always comes on next
for (let k = 0; k < 2000; k++) { const ms = play(3, rnd(30)); let run = {};
  ms.forEach((m, i) => { assert(m.t1.length === 1 && m.rest); const on = [m.t1[0], m.t2[0]];
    if (i) { assert(on.includes(ms[i - 1].rest), 'the one who rested plays next');
      const prevWin = (ms[i - 1].win === 1 ? ms[i - 1].t1 : ms[i - 1].t2)[0]; if (on.includes(prevWin)) assert(true); else assert.equal(m.rest, prevWin, 'a winner only leaves to rest'); }
    for (const p of P.slice(0, 3)) run[p] = on.includes(p) ? (run[p] || 0) + 1 : 0; assert(Math.max(...Object.values(run)) <= 3, 'max 3 in a row'); }); }
// 2 players: singles, nobody rests
for (const m of play(2, rnd(5))) assert(m.t1.length === 1 && m.t2.length === 1 && m.rest === null);
console.log('rules tests passed');
