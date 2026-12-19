const { run } = require('./harness');
// In the last hour before the answers close, the sign-up card says how long is left (only to players who have not answered).
run('the sign-up counts down its last hour', async h => {
  const { st, mk, signup, assert } = h;
  const A = await mk({ now: Date.parse('2026-11-19T15:05:00Z') });   // Thursday 16:05 in Berlin: answers close at 16:30
  await signup(A, 'Anna', 'a@x.com', '1');
  await A.waitForSelector(".rsvp[data-day='2026-11-19'] .soon >> text=closes in 25 min");
  await A.click(".rsvp[data-day='2026-11-19'] >> text=I'm in"); await A.waitForSelector(".rsvp[data-day='2026-11-19'] .rcount >> text=1 in");
  assert.equal(await A.locator(".rsvp[data-day='2026-11-19'] .soon").count(), 0, 'not once you have answered');
  const B = await mk({ now: Date.parse('2026-11-19T12:00:00Z') }); await signup(B, 'Bob', 'b@x.com', '2');
  assert.equal(await B.locator('.soon').count(), 0, 'not hours before');
  assert(A.errs.length + B.errs.length === 0, A.errs.concat(B.errs).join());
});
