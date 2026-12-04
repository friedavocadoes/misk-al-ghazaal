/* Public presentation checks only. No review, order or account writes. */
const assert = require('node:assert/strict');
const { chromium } = require(process.env.REDESIGN_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.REDESIGN_QA_URL || 'http://localhost:3000';
async function main() {
  const browser = await chromium.launch({ channel: process.env.REDESIGN_BROWSER_CHANNEL || 'msedge' });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.addCookies([{ name: 'NEXT_LOCALE', value: 'en', url: base }, { name: 'misk-privacy-v1', value: 'essential', url: base }]);
    const page = await context.newPage();
    page.setDefaultNavigationTimeout(120000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/reviews', async route => {
      assert.equal(route.request().method(), 'GET', 'Do not submit real reviews');
      await route.continue();
    });
    const data = await (await page.request.get(base + '/api/catalog?collection=all&limit=60')).json();
    const products = data.products.filter(p => !p.slug.startsWith('originales-') && p.notes.length);
    assert.ok(products.length);
    await page.addInitScript(slug => localStorage.setItem('misk-recent', JSON.stringify([slug])), products[1]?.slug || data.products.find(p => p.slug !== products[0].slug).slug);
    for (const locale of ['en', 'ar']) {
      await page.goto(base + (locale === 'ar' ? '/ar' : '') + '/product/' + products[0].slug);
      await page.locator('#reviews .rating-stars:visible').waitFor();
      assert.equal(await page.locator('#fragrance-story').count(), 0, 'Product story is not duplicated below details');
      const note = page.locator('.pdp-note-preview li > span').first();
      await note.scrollIntoViewIfNeeded();
      const before = await note.boundingBox();
      const bg = await note.evaluate(e => getComputedStyle(e).backgroundColor);
      await note.hover();
      await page.waitForTimeout(300);
      const after = await note.boundingBox();
      assert.ok(Math.abs(before.x - after.x) < 1 && Math.abs(before.width - after.width) < 1, 'Notes highlight without shifting');
      assert.notEqual(await note.evaluate(e => getComputedStyle(e).backgroundColor), bg);
      await page.locator('.pdp-note-preview .link').click();
      assert.equal(await page.locator('details#detailed-notes').evaluate(e=>e.open),true);
      assert.equal(await page.locator('.note-tooltip-card').count(),0);
      assert.ok(await page.locator('.pdp-metadata').textContent());
      const review = page.locator('#reviews');
      assert.ok(await review.evaluate(e => parseFloat(getComputedStyle(e).marginTop) <= 32));
      assert.ok(await review.evaluate(e => parseFloat(getComputedStyle(e).borderRadius) >= 18));
      const order = await page.locator('.maison-product-page').evaluate(e => {
        const reviews = e.querySelector('#reviews');
        const last = e.lastElementChild;
        return { reviewBeforeLast: !!(reviews.compareDocumentPosition(last) & Node.DOCUMENT_POSITION_FOLLOWING), lastText: last.querySelector('h2')?.textContent };
      });
      assert.ok(order.reviewBeforeLast);
      assert.match(order.lastText, locale === 'ar' ? /شاهد|مؤخر/ : /recently/i);
      assert.ok(await page.evaluate(() => getComputedStyle(document.body).fontFamily.includes('afacad') || getComputedStyle(document.body).fontFamily.toLowerCase().includes('alexandria')), 'App fonts are loaded');
      for (const width of [1440, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${locale} ${width} overflow`);
        const stars = await page.locator('#reviews .rating-stars button').evaluateAll(nodes => nodes.map(e => e.getBoundingClientRect().y));
        assert.ok(Math.max(...stars) - Math.min(...stars) < 1, 'Five stars stay in one row');
      }
      await review.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1400);
      await page.screenshot({ path: process.env.TEMP + '/gazaal-product-reviews-' + locale + '.png' });
      await page.setViewportSize({ width: 1440, height: 1000 });
      if (await page.locator('.pdp-composition').count()) {
        await page.locator('.pdp-composition').scrollIntoViewIfNeeded();
        await page.waitForTimeout(1400);
        await page.screenshot({ path: process.env.TEMP + '/gazaal-product-notes-' + locale + '.png' });
      }
    }
    assert.deepEqual(errors, []);
    console.log('Passed: stable note highlight, compact rounded reviews, reviews before recently viewed, app fonts and EN/AR desktop/mobile sizing. No submissions.');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
