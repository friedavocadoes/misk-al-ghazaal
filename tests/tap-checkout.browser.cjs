// Real checkout UI, simulated SDK callbacks. Every order/payment POST is intercepted.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.REDESIGN_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.REDESIGN_QA_URL || 'http://localhost:3000';
async function main() {
  const browser = await chromium.launch({ channel: process.env.REDESIGN_BROWSER_CHANNEL || 'msedge' });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    page.setDefaultNavigationTimeout(120000);
    const errors = [], posts = [];
    page.on('pageerror', error => errors.push(error.message));
    const catalog = await (await page.request.get(base + '/api/catalog?collection=all&limit=1')).json();
    const product = catalog.products[0];
    assert.ok(product, 'real catalog fixture available');
    await page.addInitScript(line => {
      localStorage.setItem('misk-cart-v1', JSON.stringify([line]));
      window.ApplePaySession = { canMakePayments: () => true };
      window.__cardMode = 'valid';
    }, { productSlug: product.slug, variantId: product.variants[0]?.id, qty: 1 });
    await page.route('**/api/account/profile', r => r.fulfill({ json: { userId: null, name: 'Payment Example', email: 'checkout@example.invalid', phone: '+971501234567', savedAddresses: [{ id: 'fixture', address: { line: 'Example Street', building: 'Example Building', city: 'Dubai', state: 'Dubai', countryCode: 'AE', label: 'home', postcode: '', lat: 25.2, lng: 55.2 } }] } }));
    await page.route('**/api/countries', r => r.fulfill({ json: { countries: [{ code: 'AE', name: 'United Arab Emirates', states: [{ en: 'Dubai', ar: 'دبي' }] }] } }));
    await page.route('**/api/samples', r => r.fulfill({ json: { samples: [], tiers: [], categories: [] } }));
    await page.route('**/api/coupons', r => r.fulfill({ json: { coupons: [] } }));
    await page.route('**/api/quote', r => r.fulfill({ json: { quote: { subtotal: 200, discount: 0, shipping: 0, total: 200, referralDiscount: 0, minimumOrderValue: 0 }, stockIssues: [] } }));
    await page.route('**/api/checkout/payment/options', r => r.fulfill({ json: { origin: base, sandbox: false, sdk: { publicKey: 'pk_live_fixture', merchantId: '12345678' }, methods: { card: { min: .1 }, apple_pay: { min: .1 }, tabby: { min: 10 }, tamara: { min: 100, max: 20000 } } } }));
    let associationPresent = true;
    await page.route('**/.well-known/apple-developer-merchantid-domain-association', r => r.fulfill({ status: associationPresent ? 200 : 404, contentType: 'text/plain', body: associationPresent ? 'a'.repeat(128) : '' }));
    await page.route('https://tap-sdks.b-cdn.net/card/**', r => r.fulfill({ contentType: 'application/javascript', body: `window.CardSDK={renderTapCard(id,options){window.__cardOptions=options;const root=document.getElementById(id);root.innerHTML='<input aria-label="SDK card fixture" />';setTimeout(()=>{if(window.__cardMode==='error')options.onError({errors:[{code:'1220'}]});else{options.onReady();options.onInvalidInput();}},20);return{unmount(){root.innerHTML=''}}},tokenize(){window.__cardOptions.onSuccess({id:'tok_card_fixture'})}};` }));
    await page.route('https://tap-sdks.b-cdn.net/apple-pay/**', r => r.fulfill({ contentType: 'application/javascript', body: `window.TapApplepaySDK={render(options,id){window.__appleOptions=options;const root=document.getElementById(id);root.innerHTML='<button type="button" aria-label="Pay with Apple Pay"> Pay</button>';root.querySelector('button').onclick=()=>options.onSuccess({id:'tok_apple_fixture'});setTimeout(()=>options.onReady(),20);return{unmount(){root.innerHTML=''}}},abortApplePaySession(){}};` }));
    await page.route('**/api/checkout', async r => {
      const body = r.request().postDataJSON(); posts.push(body);
      await r.fulfill({ json: { state: 'failed', failureReason: ['tabby', 'tamara'].includes(body.payment_method) ? 'method_unavailable' : 'provider_error' } });
    });
    const paymentStep = async () => {
      await page.goto(base + '/checkout', { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'Continue to delivery', exact: true }).click();
      await page.getByRole('button', { name: 'Continue to payment', exact: true }).click();
    };
    await paymentStep();
    await page.getByRole('radio', { name: 'Credit or debit card', exact: true }).check();
    await page.getByRole('textbox', { name: 'SDK card fixture' }).waitFor();
    assert.ok(await page.getByRole('button', { name: /^Pay AED/ }).isDisabled());
    await page.evaluate(() => window.__cardOptions.onValidInput());
    await page.getByRole('button', { name: /^Pay AED/ }).click();
    await page.getByRole('alert').filter({ hasText: 'Tap couldn’t start' }).waitFor();
    assert.equal(posts[0].payment_token, 'tok_card_fixture');
    assert.equal(posts[0].payment_ui, undefined);
    for (const [label, method] of [['Pay later with Tabby', 'tabby'], ['Pay later with Tamara', 'tamara']]) {
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: /^Pay AED/ }).click();
      await page.waitForFunction(m => document.querySelector('input[value="' + m + '"]').disabled, method);
      assert.equal(posts.at(-1).payment_method, method);
      assert.ok(await page.getByRole('radio', { name: label, exact: true }).isDisabled());
    }
    await page.getByRole('radio', { name: 'Apple Pay', exact: true }).check();
    const apple = page.getByRole('button', { name: 'Pay with Apple Pay', exact: true });
    await apple.waitFor();
    assert.equal(await page.locator('aside .checkout-wallet-action').count(), 1);
    assert.equal(await page.locator('.checkout-step-content .checkout-wallet-action').count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Use the Apple Pay button', exact: true }).count(), 0);
    await page.waitForTimeout(100);
    await page.evaluate(() => { window.__appleOptions.onError({}); window.__appleOptions.onCancel(); });
    await apple.click();
    await page.waitForFunction(() => !sessionStorage.getItem('misk-tap-attempt'));
    assert.equal(posts.at(-1).payment_method, 'apple_pay');
    assert.equal(posts.at(-1).payment_token, 'tok_apple_fixture');
    await page.screenshot({ path: process.env.TEMP + '/tap-checkout-apple-summary.png', fullPage: true });
    for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 760 }]) {
      await page.setViewportSize(viewport);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    }
    await page.reload();
    await page.getByRole('button', { name: 'Continue to delivery', exact: true }).click();
    await page.getByRole('button', { name: 'Continue to payment', exact: true }).click();
    await page.evaluate(() => window.__cardMode = 'error');
    await page.getByRole('radio', { name: 'Credit or debit card', exact: true }).check();
    await page.getByRole('button', { name: 'Retry secure payment', exact: true }).waitFor();
    assert.ok(await page.getByRole('button', { name: /^Pay AED/ }).isDisabled());
    assert.equal(await page.getByRole('button', { name: 'Continue on Tap', exact: true }).count(), 0);
    await page.evaluate(() => window.__cardMode = 'valid');
    await page.getByRole('button', { name: 'Retry secure payment', exact: true }).click();
    await page.getByRole('textbox', { name: 'SDK card fixture' }).waitFor();
    associationPresent = false;
    await paymentStep();
    await page.getByText('Apple Pay is not available for this store yet.', { exact: false }).waitFor();
    assert.ok(await page.getByRole('radio', { name: 'Apple Pay', exact: true }).isDisabled());
    assert.deepEqual(errors, []);
    console.log('Passed embedded card tokenization/retry, single Apple Pay summary action, wallet recovery, missing verification-file eligibility, BNPL permission rejection and mobile widths. All payment POSTs intercepted.');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
