// Real npm SDKs + checkout UI; provider iframe/network and Apple hardware are fixtures.
// Every charge/order POST is intercepted: no real payments or orders.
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
      window.ApplePaySession = class {
        static canMakePayments() { return true; }
        static supportsVersion() { return true; }
        static STATUS_SUCCESS = 0;
        static STATUS_FAILURE = 1;
        begin() { setTimeout(() => this.onvalidatemerchant?.({ validationURL: 'https://apple-pay-gateway.apple.com/fixture' }), 20); }
        completeMerchantValidation() { setTimeout(() => this.onpaymentauthorized?.({ payment: { token: { paymentData: { data: 'fixture', signature: 'fixture', header: {} }, paymentMethod: { network: 'Visa', type: 'credit' }, transactionIdentifier: 'fixture' } } }), 20); }
        completePayment(result) { window.__appleCompletion = result.status; }
        abort() {}
      };
    }, { productSlug: product.slug, variantId: product.variants[0]?.id, qty: 1 });
    await page.route('**/api/account/profile', r => r.fulfill({ json: { userId: null, name: 'Payment Example', email: 'checkout@example.invalid', phone: '+971501234567', savedAddresses: [{ id: 'fixture', address: { line: 'Example Street', building: 'Example Building', city: 'Dubai', state: 'Dubai', countryCode: 'AE', label: 'home', postcode: '', lat: 25.2, lng: 55.2 } }] } }));
    await page.route('**/api/countries', r => r.fulfill({ json: { countries: [{ code: 'AE', name: 'United Arab Emirates', states: [{ en: 'Dubai', ar: 'دبي' }] }] } }));
    await page.route('**/api/samples', r => r.fulfill({ json: { samples: [], tiers: [], categories: [] } }));
    await page.route('**/api/coupons', r => r.fulfill({ json: { coupons: [] } }));
    await page.route('**/api/quote', r => r.fulfill({ json: { quote: { subtotal: 200, discount: 0, shipping: 0, total: 200, referralDiscount: 0, minimumOrderValue: 0 }, stockIssues: [] } }));
    await page.route('**/api/checkout/payment/options', r => r.fulfill({ json: { origin: base, sandbox: false, sdk: { publicKey: 'pk_live_fixture', merchantId: '12345678' }, methods: { card: { min: .1 }, apple_pay: { min: .1 }, tabby: { min: 10 }, tamara: { min: 100, max: 20000 } } } }));
    let fileRequests = 0, cardMode = 'valid';
    await page.route('**/.well-known/apple-developer-merchantid-domain-association', r => { fileRequests++; return r.fulfill({ status: 404, body: '' }); });
    await page.route('https://sdk.tap.company/v2/card/index.html**', r => r.fulfill({ contentType: 'text/html', body: `<html><body style="background:#fff;font:16px sans-serif"><label>Card number <input aria-label="SDK card fixture"></label><script>
      const send=(event,data)=>parent.postMessage({event,data},'*');
      setTimeout(()=>{${cardMode === 'error' ? "send('error',{errors:[{code:'1220'}]});" : "send('dimension',{height:150,inputsHeight:150});send('onCardReady',{});send('cardInputs',{isAllInputsValid:false});"}},150);
      document.querySelector('input').oninput=()=>send('cardInputs',{isAllInputsValid:true});
      addEventListener('message',e=>{if(e.data.event==='tokenize')send('token',{token:{id:'tok_card_fixture'}})});
      </script></body></html>` }));
    await page.route('https://applepay.cdn-apple.com/**', r => r.fulfill({ contentType: 'application/javascript', body: `if(!customElements.get('apple-pay-button'))customElements.define('apple-pay-button',class extends HTMLElement{connectedCallback(){const root=this.attachShadow({mode:'open'});root.innerHTML='<button type="button" aria-label="Pay with Apple Pay" style="width:100%;height:48px;background:#000;color:white;border:0;border-radius:8px;font-size:20px"> Pay</button>'}});` }));
    await page.route('https://mw-sdk.tap.company/**', r => {
      const path = new URL(r.request().url()).pathname;
      const headers = { 'access-control-allow-origin': base, 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST,OPTIONS' };
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
      const json = path.endsWith('/checkoutprofile') ? { merchant: { id: '12345678', name: 'Example Store', country_code: 'AE' }, session: 'fixture-session', payment_options: { id: 'fixture', currency: 'AED', country: 'AE', payment_methods: [{ id: 'src_apple_pay', name: 'apple_pay', payment_type: 'apple_pay', supported_card_brands: ['visa', 'masterCard', 'amex'], supported_currencies: ['AED'] }] } }
        : path.endsWith('/token') ? { id: 'tok_apple_fixture' } : {};
      return r.fulfill({ headers, json });
    });
    await page.route('**/api/checkout', async r => {
      const body = r.request().postDataJSON(); posts.push(body);
      await r.fulfill({ json: { state: 'failed', failureReason: ['tabby', 'tamara'].includes(body.payment_method) ? 'method_unavailable' : 'provider_error' } });
    });
    const paymentStep = async (ar = false) => {
      await page.goto(base + (ar ? '/ar' : '') + '/checkout', { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: ar ? 'المتابعة إلى التوصيل' : 'Continue to delivery', exact: true }).click();
      await page.getByRole('button', { name: ar ? 'المتابعة إلى الدفع' : 'Continue to payment', exact: true }).click();
    };
    await paymentStep();
    await page.getByRole('radio', { name: 'Credit or debit card', exact: true }).check();
    const card = page.frameLocator('#tap-card-iframe').getByRole('textbox', { name: 'SDK card fixture' });
    await card.waitFor();
    await page.getByText('Complete your card details in the payment form to enable Pay.', { exact: true }).waitFor();
    assert.equal(await page.locator('#payment-card-fields #tap-card-iframe').count(), 1);
    assert.equal(await page.locator('#payment-card-fields').evaluate(e => getComputedStyle(e).animationName), 'checkout-method-reveal');
    await page.screenshot({ path: process.env.TEMP + '/tap-card-inline-npm.png', fullPage: true });
    assert.ok(await page.getByRole('button', { name: /^Pay AED/ }).isDisabled());
    await card.fill('fixture-valid');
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
    await page.waitForTimeout(500);
    await apple.click();
    await page.waitForFunction(() => window.__appleCompletion === 1);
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
    cardMode = 'error';
    await page.getByRole('radio', { name: 'Credit or debit card', exact: true }).check();
    await page.getByRole('button', { name: 'Retry secure payment', exact: true }).waitFor();
    assert.ok(await page.getByRole('button', { name: /^Pay AED/ }).isDisabled());
    assert.equal(await page.getByRole('button', { name: 'Continue on Tap', exact: true }).count(), 0);
    cardMode = 'valid';
    await page.getByRole('button', { name: 'Retry secure payment', exact: true }).click();
    await page.frameLocator('#tap-card-iframe').getByRole('textbox', { name: 'SDK card fixture' }).waitFor();
    await paymentStep();
    assert.ok(await page.getByRole('radio', { name: 'Apple Pay', exact: true }).isEnabled());
    assert.equal(fileRequests, 0, 'a custom file fetch must not preempt Tap merchant validation');
    await paymentStep(true);
    await page.locator('input[value="card"]').check();
    const iframe = page.locator('#payment-card-fields #tap-card-iframe');
    await iframe.waitFor();
    assert.equal(JSON.parse(new URL(await iframe.getAttribute('src')).searchParams.get('paymentOptions')).locale, 'ar');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await page.locator('#payment-card-fields').evaluate(e => getComputedStyle(e).animationName), 'none');
    assert.deepEqual(errors, []);
    console.log('Passed real npm Card SDK inline expansion/tokenization/retry, real npm Apple Pay merchant/token flow, rejected-charge wallet failure, no file heuristic, BNPL rejection and mobile widths. Provider/hardware responses intercepted; no real payments.');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
