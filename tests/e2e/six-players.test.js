const { run } = require('./harness');
// Six players: three pairs (balanced by rating when the night starts) play a mini round-robin; a pair rests each match,
// one of the resting pair records and the other confirms; after 3 matches the partners change.
run('six players: three pairs, a round-robin, then new partners', async h => {
  const { st, sleep, mk, signup, until, assert } = h;
  h.defaultNow = st.now = Date.parse('2026-11-19T17:20:00Z');
  st.players.push({ id: 6, name: 'Bela', avatar: null, active: true, user_id: null }); st.seq.p = 6;
  // an earlier night gives ratings: Vali and Dani won twice (highest), Costi and Zjepko lost twice (lowest)
  st.days.push({ id: 40, date: '2026-11-12', player_order: [1, 2, 3, 4], mode: 4, started: true, closed: true, photo_path: null, rot_from: 0 });
  [1, 2].forEach(n => st.matches.push({ id: 400 + n, day_id: 40, n, t1: [1, 2], t2: [3, 4], rest: null, win: 1, confirmed: true, created_at: '2026-11-12T17:00:00Z' }));
  st.days.push({ id: 50, date: '2026-11-19', player_order: [3, 4, 5, 6, 1, 2], mode: 6, started: false, closed: false, photo_path: null, rot_from: 0 });
  const A = await mk(), C = await mk(), D = await mk(); await signup(A, 'Anna', 'a@x.com', '1'); await signup(C, 'Cleo', 'c@x.com', '3'); await signup(D, 'Dora', 'd@x.com', '5');   // Anna = Vali (admin), Cleo = Costi, Dora = Ciprian
  await A.waitForSelector('text=Six players: when you start, the pairs are balanced by rating.');
  await A.click('text=Start playing'); await A.waitForSelector('text=Match 1');
  await until(() => st.days.find(d => d.id === 50).started, 'started');
  const order = st.days.find(d => d.id === 50).player_order;
  assert.deepEqual([order.slice(0, 2).sort(), order.slice(4).sort()], [[1, 2], [3, 4]], 'line-up by rating: winners first, losers last: ' + order);
  await A.waitForSelector('.pchips >> text=Round 1 · match 1 of 3'); assert.equal(await A.locator('.rests .rest').count(), 2, 'a pair rests');
  // members: only the resting pair records
  assert.deepEqual(await A.evaluate(() => { const x = nextTeams(cur()); return [x.rest, x.rest2].sort(); }), [5, 6], 'the middle pair (Ciprian and Bela) rests first');
  await C.evaluate(() => { asMember = true; go('play'); refresh(); }); await C.waitForSelector('text=The resting pair records this match.');
  assert(await C.locator('button.team').first().isDisabled(), 'Costi plays: he does not record');
  await D.evaluate(() => { asMember = true; go('play'); refresh(); }); await D.waitForSelector('button.team');
  assert(!(await D.locator('button.team').first().isDisabled()), 'Ciprian rests: he records');
  // the admin plays a whole round: each match names no single resting player; after 3 matches, new teams
  const pairs = new Set();
  for (let i = 1; i <= 3; i++) { if (await A.locator('.winpop').count()) { await A.click('.winpop'); await sleep(300); }
    await sleep(750); await A.click('text=Team 1 Wins'); await until(() => st.matches.filter(m => m.day_id === 50).length === i, 'match ' + i); }
  const ms = st.matches.filter(m => m.day_id === 50); ms.forEach(m => { pairs.add([...m.t1].sort().join()); pairs.add([...m.t2].sort().join()); });
  assert.equal(pairs.size, 3, 'three fixed pairs in the round: ' + [...pairs]); assert(ms.every(m => m.rest === null && m.confirmed === false));
  if (await A.locator('.winpop').count()) await A.click('.winpop');
  await A.waitForSelector('.newteams >> text=New teams'); await A.waitForSelector('.pchips >> text=Round 2 · match 1 of 3');
  const next = await A.evaluate(() => nextTeams(cur())); assert(!pairs.has([...next.t1].sort().join()) && !pairs.has([...next.t2].sort().join()), 'new partners in round 2');
  assert(A.errs.length + C.errs.length + D.errs.length === 0, [A.errs, C.errs, D.errs].join());
});
