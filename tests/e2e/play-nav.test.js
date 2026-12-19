const { run } = require('./harness');
// Play is labelled: "Sign-up" with a chip per play day (a mark on the ones not answered yet) and the line-up under its own
// heading. Results waiting for me sit under the live match, and two or more after the night fold into one bar.
run('play: headings, day chips, waiting results', async h => {
  const { st, sleep, mk, signup, until, assert } = h;
  h.defaultNow = st.now = Date.parse('2026-11-18T10:00:00Z');
  const A = await mk(), B = await mk(); await signup(A, 'Anna', 'a@x.com', '1'); await signup(B, 'Bob', 'b@x.com', '2');
  await B.waitForSelector('h2.zh >> text=Sign-up'); await B.waitForSelector('h2.zh >> text=Line-up · Thursday 19 Nov');
  assert.equal(await B.locator('.daychips button').count(), 3); assert.equal(await B.locator('.daychips .todo').count(), 3, 'nothing answered yet');
  await B.click('.daychips button >> nth=1'); await B.waitForFunction(() => slideIdx === 1 && document.querySelector('.slides').scrollLeft > 0);
  assert.equal(await B.getAttribute('.daychips button >> nth=1', 'aria-pressed'), 'true');
  await B.click('.daychips button >> nth=0'); await B.waitForFunction(() => slideIdx === 0);
  await B.click(".rsvp[data-day='2026-11-19'] >> text=I'm in"); await B.waitForFunction(() => document.querySelectorAll('.daychips .todo').length === 2);
  // two unconfirmed matches of a closed night: one bar, opened by a tap
  const ua = st.players.find(p => p.id === 1).user_id;
  st.days.push({ id: 60, date: '2026-11-17', player_order: [1, 2, 3, 4], mode: 4, started: true, closed: true, photo_path: null, rot_from: 0 });
  [1, 2].forEach(n => st.matches.push({ id: 600 + n, day_id: 60, n, t1: [1, 3], t2: [2, 4], rest: null, win: 1, confirmed: false, confirm_player: 2, created_by: ua, created_at: '2026-11-17T17:30:00Z' }));
  await B.evaluate(() => refresh()); await B.waitForSelector('.todos summary >> text=2 results to confirm');
  assert(!(await B.isVisible('.rescard')), 'folded'); await B.click('.todos summary'); await B.click('.rescard >> text=Right');
  await until(() => st.matches.find(m => m.id === 601).confirmed, 'confirmed from the opened bar');
  assert(A.errs.length + B.errs.length === 0, [A.errs, B.errs].join());
});
