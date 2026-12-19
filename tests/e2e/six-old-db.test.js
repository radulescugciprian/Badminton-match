const { run } = require('./harness');
// A database without the six-player update refuses mode 6: when six sign up the app must still load, as a 5-player night.
run('six sign up on a database without the six-player update', async h => {
  const { st, mk, signup, until, assert } = h;
  h.defaultNow = st.now = Date.parse('2026-11-18T10:00:00Z'); st.noSix = true;
  st.players.push({ id: 6, name: 'Bela', avatar: null, active: true, user_id: null }); st.seq.p = 6;
  for (const id of [1, 2, 3, 4, 5, 6]) st.rsvps.push({ day_date: '2026-11-19', player_id: id, status: 'in', updated_at: '2026-11-18T08:00:00Z' });
  const A = await mk(); await signup(A, 'Anna', 'a@x.com', '1');
  await A.waitForSelector('.rsvp'); await until(() => st.days.length && st.days[st.days.length - 1].mode === 5, 'falls back to 5 players');
  assert.equal(await A.locator('.skel').count(), 0, 'the app finished loading'); assert(A.errs.length === 0, A.errs.join());
});
