const { run } = require('./harness');
const path = require('path');
// Every player adds photos to a match night, as many as they like: to an earlier night from the Photos tab (several at once),
// from the Board's Day view (⋯, one cropped). The first photo is the night's cover; deleting it makes the next one the cover.
// Each player deletes their own photos; admins any.
run('photos of a night, by every player', async h => {
  const { mk, signup, st, assert, until } = h;
  st.days.push({ id: 77, date: '2026-10-29', player_order: [1, 2, 3, 4, 5], mode: 5, started: true, closed: true, photo_path: null, rot_from: 0 });
  st.matches.push({ id: 770, day_id: 77, n: 1, t1: [1, 2], t2: [3, 4], rest: 5, win: 1, created_at: '2026-10-29T17:00:00Z' });
  const A = await mk(); await signup(A, 'Anna', 'a@x.com', '1');
  const B = await mk(); await signup(B, 'Bob', 'b@x.com', '2');
  const img = n => path.join(__dirname, '..', '..', n);
  // Bob (a member) adds two photos to that night at once (no cropping for several)
  await B.click('nav >> text=Photos'); await B.waitForSelector('.addold >> text=Add photos to an earlier day');
  const [fc] = await Promise.all([B.waitForEvent('filechooser'), B.click('.addold button.primary')]); await fc.setFiles([img('icon-192.png'), img('icon-512.png')]);
  await until(() => st.day_photos.filter(p => p.day_id === 77).length === 2, 'two photos stored');
  const first = st.day_photos[0].path; assert(first.startsWith('days/77/') && st.files[first], 'the file is stored under that night');
  await until(() => st.days.find(d => d.id === 77).photo_path === first, 'the first photo is the cover');
  // Anna adds one more from the Board (one photo: cropped)
  await A.click('nav >> text=Board'); await A.click('.seg >> text=Day'); await A.evaluate(() => { dayMore = true; render(); });
  const [fc2] = await Promise.all([A.waitForEvent('filechooser'), A.click('.more >> text=Add photos')]); await fc2.setFiles(img('icon-512.png')); await A.click('#crop [data-ok]');
  await until(() => st.day_photos.length === 3, 'a third photo');
  await A.click('nav >> text=Photos'); await A.waitForSelector('.grid .pcount >> text=3');
  const potn = await A.evaluate(() => player(playerOfNight(analyse(db.days, db.players), 77).id).name);
  assert((await A.textContent('.grid .cell')).includes('🏆 ' + potn) || (await A.innerHTML('.grid .cell')).includes(potn), 'the trophy goes to the player of the night: ' + potn);
  // Bob deletes his first photo (the cover): the next photo becomes the cover; Anna's stays
  await B.evaluate(() => { go('photos'); }); await B.waitForSelector('.grid img');
  await B.click('.grid button'); await B.waitForSelector('#lb img'); await B.click('#lb #rm');
  await until(() => st.day_photos.length === 2 && !st.files[first] && st.days.find(d => d.id === 77).photo_path === st.day_photos[0].path, 'deleted; the next photo is the cover');
  assert(B.errs.length === 0 && A.errs.length === 0, A.errs.concat(B.errs).join());
});
