const { run } = require('./harness');
// Profile -> Colours: five colour sets besides the app's green. The choice is kept on the phone, each set is dark or light
// as a whole (the Theme row is only for green), and green brings everything back.
run('colour sets', async h => {
  const { mk, signup, assert } = h;
  const A = await mk(); await signup(A, 'Anna', 'a@x.com', '1');
  const look = () => A.evaluate(() => [document.documentElement.dataset.colors || '', document.documentElement.dataset.theme, getComputedStyle(document.body).backgroundColor, document.querySelector('meta[name=theme-color]').content]);
  await A.evaluate(() => { profPanel = 'colors'; go('profile'); }); await A.waitForSelector('.swatches');
  assert.equal(await A.locator('.swatches button').count(), 6); assert.equal(await A.getAttribute('.swatches button >> nth=0', 'aria-pressed'), 'true', 'green by default');
  assert.equal(await A.locator('[data-row=theme]').count(), 1);
  await A.click('.swatches >> text=Oat');
  assert.deepEqual(await look(), ['oat', 'light', 'rgb(243, 236, 228)', '#F3ECE4']); assert.equal(await A.locator('[data-row=theme]').count(), 0, 'a set is light or dark as a whole');
  await A.reload(); await A.waitForSelector('nav'); assert.equal((await look())[0], 'oat', 'kept on the phone');
  await A.evaluate(() => { profPanel = 'colors'; go('profile'); }); await A.click('.swatches >> text=Amber'); assert.deepEqual((await look()).slice(0, 3), ['amber', 'dark', 'rgb(12, 9, 6)']);
  await A.click('.swatches >> text=Green'); assert.equal((await look())[0], ''); assert.equal(await A.locator('[data-row=theme]').count(), 1);
  assert(A.errs.length === 0, A.errs.join());
});
