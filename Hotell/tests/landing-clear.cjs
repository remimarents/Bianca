const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 700 }, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('https://biancanoor.no/hotell/');
    await page.locator('#contact-remi').waitFor();

    assert.equal(await page.locator('[data-opening-countdown]').count(), 0);
    assert.match(await page.locator('body').evaluate(body => getComputedStyle(body).backgroundImage), /hotell-kort\.jpg/);
    for (const [width, height] of [[390, 700], [320, 568], [1280, 800]]) {
      await page.setViewportSize({ width, height });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal(await page.locator('main').evaluate(main => getComputedStyle(main).backgroundColor), 'rgba(0, 0, 0, 0)');
    }

    await page.locator('#landing-help').click();
    await page.locator('#help-dialog[open]').waitFor();
    await page.locator('#close-help').click();
    await page.locator('.device-pair summary').click();
    assert(await page.locator('#pair-code').isVisible());
    assert((await page.locator('#contact-remi').getAttribute('href')).startsWith('sms:'));
    await page.goto('https://biancanoor.no/hotell/#invite=qa-visual-only');
    assert(await page.locator('#activate').isVisible());
    assert.equal(await page.locator('#message').innerText(), '');
    assert.deepEqual(errors, []);
    console.log('PASS landing: background, 320/390/1280 widths, help, device form, SMS and invitation start');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
