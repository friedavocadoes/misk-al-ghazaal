/* Guest-only UI checks. Does not submit orders, contact messages or subscriptions. */
const assert=require('node:assert/strict');
const {chromium}=require(process.env.REDESIGN_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.REDESIGN_QA_URL||'http://localhost:3000';
async function main(){
 const browser=await chromium.launch({channel:process.env.REDESIGN_BROWSER_CHANNEL||'msedge'});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  await context.addCookies([{name:'NEXT_LOCALE',value:'en',url:base},{name:'misk-privacy-v1',value:'essential',url:base}]);
  const page=await context.newPage();page.setDefaultNavigationTimeout(120000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  assert.equal((await page.goto(base)).status(),200);await page.locator('.rt-tile').first().waitFor();await page.waitForTimeout(1300);
  const order=await page.locator('main > [data-home-section]').evaluateAll(nodes=>nodes.map(e=>e.dataset.homeSection));
  assert.deepEqual(order,['series','best','wearers','story','ritual','lines','prices','gifts','trust']);
  assert.equal(await page.locator('main').evaluate(e=>e.lastElementChild.className),'marquee');assert.equal(await page.locator('main').evaluate(e=>e.nextElementSibling.tagName),'FOOTER');
  for(const size of [{width:1440,height:1000},{width:1920,height:1080},{width:1280,height:600},{width:390,height:844}]){
   await page.setViewportSize(size);await page.waitForTimeout(300);const bottom=await page.locator('.hs').evaluate(e=>e.getBoundingClientRect().bottom);assert.ok(Math.abs(bottom-size.height)<2,JSON.stringify({size,bottom}));
  }
  await page.setViewportSize({width:1440,height:1000});await page.mouse.move(700,500);await page.waitForTimeout(200);
  assert.ok(await page.locator('.header').evaluate(e=>e.classList.contains('is-transparent')));
  await page.locator('.header-logo').first().hover();await page.waitForTimeout(500);assert.equal(await page.locator('.header').evaluate(e=>e.classList.contains('is-transparent')),false);
  assert.notEqual(await page.locator('.header-bar').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  assert.equal(await page.locator('.nav-desktop > a[href="/shop/oud"]').count(),0);
  await page.locator('.nav-desktop > a[href="/shop/perfumes"]').hover();await page.locator('.mega a[href="/shop/oud"]').waitFor();
  await page.mouse.move(700,500);await page.locator('.rt-step').nth(1).hover();await page.waitForTimeout(1000);assert.equal(await page.locator('.rt-mosaic').getAttribute('data-active'),'2');
  assert.equal(await page.locator('.rt-tile').count(),3);assert.equal(await page.locator('.rt-total strong').textContent(),'AED 420');
  await page.locator('.rt-buy button').click();await page.locator('.drawer[role=dialog]').waitFor();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('misk-cart-v1')||'[]').length===3);
  const bag=await page.evaluate(()=>JSON.parse(localStorage.getItem('misk-cart-v1')));assert.deepEqual(bag.map(p=>p.productSlug),['al-aqeedha-from-misk-al-ghazal-best-bakhoor','dukhoon-misk-al-ghazaal','amber-oud-100ml-unisex']);assert.ok(bag.every(p=>p.qty===1));await page.keyboard.press('Escape');
  await page.goto(base);await page.waitForTimeout(800);await page.locator('.announce-close').click();await page.waitForTimeout(400);assert.ok(Math.abs((await page.locator('.hs').boundingBox()).height-1000)<2);
  await page.goto(base+'/ar');await page.waitForTimeout(1000);assert.equal(await page.locator('.rt-tile').count(),3);assert.equal(await page.locator('.rt-step-product').first().getAttribute('href').then(x=>x.startsWith('/ar/')),true);
  assert.deepEqual(errors,[]);console.log('Passed: responsive full-height hero, header hover, exact home layout, Oud dropdown, Arabian Ritual and real guest-cart bundle.');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
