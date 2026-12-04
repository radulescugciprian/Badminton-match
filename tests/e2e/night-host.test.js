const { run } = require('./harness');
// The admin is not playing: in Admin tools they hand today's match day to Bob. On that day Bob runs it like an admin
// (starts it outside the play window, answers for others, records and confirms, closes it); other members see who hosts.
run('a stand-in host runs the night', async h => {
  const { st, sleep, mk, signup, until, assert } = h;
  h.defaultNow = st.now = Date.parse('2026-11-19T09:00:00Z');   // Thursday 10:00 in Berlin, long before the play window
  const A = await mk(), B = await mk(), C = await mk();
  await signup(A, 'Anna', 'a@x.com', '1'); await signup(B, 'Bob', 'b@x.com', '2'); await signup(C, 'Cleo', 'c@x.com', '3');
  // Anna (admin) picks Bob for today
  await A.evaluate(() => { adminPage = ''; admPanel = 'host'; go('admin'); });
  await A.waitForSelector('[data-adm=host]');
  const ub = st.players.find(p => p.id === 2).user_id;
  await A.selectOption('.spanel select >> nth=0', ub); await until(() => st.day_hosts.some(x => x.day_date === '2026-11-19' && x.user_id === ub), 'Bob hosts today');
  // Bob sees it and runs the night
  await B.evaluate(() => { asMember = true; go('play'); refresh(); }); await B.waitForSelector('text=You are the host today');
  await C.evaluate(() => refresh()); await C.waitForSelector('.hostline >> text=Host: Dani');   // everyone sees who hosts (Bob plays as Dani)
  await B.click('.rsvp[data-day="2026-11-19"] [aria-label="Answer for Zjepko"]'); await until(() => st.rsvps.some(r => r.player_id === 4 && r.status === 'in'), 'Bob answers for a guest');
  assert(!(await B.locator('button:has-text("Start playing")').isDisabled()), 'Bob starts outside the play window');
  await B.click('text=Start playing'); await B.waitForSelector('text=Match 1');
  assert(!(await B.locator('button.team').first().isDisabled()), 'Bob records any match');
  await sleep(800); await B.click('text=Team 1 Wins'); await until(() => st.matches.length === 1, 'recorded');
  assert.equal(st.matches[0].confirmed, false, 'a match still waits for its confirmation');
  // members get nothing more
  assert.equal(await C.evaluate(() => runs('2026-11-19')), false, 'Cleo is not the host');
  // tomorrow Bob is a member again
  const B2 = await mk({ now: Date.parse('2026-11-20T09:00:00Z') }); await B2.goto(h.base + '/index.html');
  await B2.evaluate(s => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, await B.evaluate(() => Object.fromEntries(Object.entries(localStorage))));
  await B2.reload(); await B2.waitForSelector('nav'); await sleep(600);
  assert.equal(await B2.evaluate(() => runs('2026-11-19') || runs('2026-11-20')), false, 'the rights end with the day');
  assert(A.errs.length + B.errs.length + C.errs.length === 0, [A.errs, B.errs, C.errs].join());
});
