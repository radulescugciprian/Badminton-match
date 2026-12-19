const { run } = require('./harness');
// Confirmations and name entry use the app's bottom sheet: Cancel, Escape or a tap outside change nothing; the button does it.
// Settings that apply at once are switches; Play's tab counts what waits for you.
run('bottom sheet, switches', async h => {
  const { st, sleep, mk, signup, until, assert } = h;
  const A = await mk({ now: Date.parse('2026-11-18T10:00:00Z') }); await signup(A, 'Anna', 'a@x.com', '1');
  await A.evaluate(() => { window.__sheetManual = true; });   // answer the sheets by hand here
  await A.click('text=+ Add guest player'); await A.waitForSelector('#sheet [role=dialog] input:focus');
  await A.keyboard.press('Escape'); await A.waitForSelector('#sheet', { state: 'detached' }); await sleep(300);
  assert.equal(st.players.length, 5, 'Escape adds nobody');
  await A.click('text=+ Add guest player'); await A.fill('#sheet input', 'Mara'); await A.keyboard.press('Enter');
  await until(() => st.players.some(p => p.name === 'Mara'), 'the guest was added');
  // a destructive question has a red button; a tap outside cancels
  await A.evaluate(() => { adminPage = 'players'; go('admin'); }); await A.waitForSelector('[aria-label="Remove Mara"]');
  await A.click('[aria-label="Remove Mara"]'); await A.waitForSelector('#sheet .dangerbtn');
  await A.mouse.click(195, 60); await A.waitForSelector('#sheet', { state: 'detached' }); await sleep(300);
  assert(st.players.find(p => p.name === 'Mara').active, 'a tap outside removes nobody');
  await A.click('[aria-label="Remove Mara"]'); await A.click('#sheet .dangerbtn'); await until(() => !st.players.find(p => p.name === 'Mara').active, 'removed');
  // an error is a sheet too, with one button
  await A.evaluate(() => tell('You need at least 4 players.')); await A.waitForSelector('#sheet [role=alertdialog] >> text=You need at least 4 players.');
  assert.equal(await A.locator('#sheet button').count(), 1); await A.click('#sheet [data-ok]'); await A.waitForSelector('#sheet', { state: 'detached' });
  // switches
  await A.evaluate(() => { profPanel = 'fx'; go('profile'); }); await A.waitForSelector('.check input[role=switch]');
  assert.equal(await A.evaluate(() => getComputedStyle(document.querySelector('.check input[role=switch]')).width), '46px', 'drawn as a switch');
  assert(A.errs.length === 0, A.errs.join());
});
