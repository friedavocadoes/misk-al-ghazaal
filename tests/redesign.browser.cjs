/* Read-only browser QA. No orders, payments, reviews or messages are submitted. */
const assert=require('node:assert/strict');
const {chromium}=require(process.env.REDESIGN_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.REDESIGN_QA_URL||'http://localhost:3000';
async function main(){
 const browser=await chromium.launch({headless:true,channel:process.env.REDESIGN_BROWSER_CHANNEL||(process.platform==='win32'?'msedge':undefined)});
 const errors=[];
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  await context.addCookies([{name:'NEXT_LOCALE',value:'en',url:base}]);
  const page=await context.newPage();page.setDefaultNavigationTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
  const check=async(path)=>{console.log('Checking',path);const response=await page.goto(base+path,{waitUntil:'domcontentloaded'});assert.equal(response.status(),200,path);await page.waitForTimeout(700);assert.ok(await page.locator('h1').count(),`${path}: H1`);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${path}: horizontal overflow`);};
  await check('/');
  assert.ok(await page.evaluate(()=>!!window.__lenis),'supplied desktop smooth scroll is active');
  const decline=page.getByRole('button',{name:'Essential only',exact:true});if(await decline.isVisible())await decline.click();
  assert.equal((await context.cookies()).find(c=>c.name==='misk-privacy-v1')?.value,'essential');
  await page.locator('footer').getByRole('button',{name:'Privacy settings',exact:true}).click();
  await page.locator('#privacy-analytics').waitFor();assert.equal(await page.locator('#privacy-analytics').getAttribute('aria-checked'),'false');await page.keyboard.press('Escape');
  let submitted=0;page.on('request',r=>{if(r.method()==='POST'&&/\/api\/(newsletter|contact|checkout)$/.test(r.url()))submitted++;});
  await page.locator('#footer-news-field').fill('qa@example.invalid');
  await page.locator('footer').getByRole('button',{name:'Continue',exact:true}).click();
  assert.equal(await page.locator('#footer-news-field').getAttribute('type'),'text');
  await check('/shop');
  const card=page.locator('.card').filter({has:page.locator('button.card-add')}).first();const product=await card.locator('a').first().getAttribute('href');
  await card.locator('button.card-add').click();
  await page.locator('.drawer[role=dialog]').waitFor();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('misk-cart-v1')||'[]').length===1);
  const bag=await page.evaluate(()=>JSON.parse(localStorage.getItem('misk-cart-v1')||'[]'));
  assert.equal(bag.length,1);assert.ok(bag[0].productSlug);const catalog=await (await page.request.get(base+'/api/catalog?collection=all&limit=24')).json();const source=catalog.products.find(p=>p.slug===bag[0].productSlug);assert.ok(source,'bag product exists in the real backend');if(source.variants.length)assert.ok(source.variants.some(v=>v.id===bag[0].variantId),'real variant identity is retained');else assert.equal(bag[0].variantId,undefined,'variantless products keep their real contract');
  console.log('Cart identity passed');await page.locator('.drawer-head button').click();
  await check('/bag');await check('/checkout');assert.ok(await page.locator('input[autocomplete="name"]').count(),'original checkout contact flow');
  await check(product);assert.ok(await page.locator(product.includes('/originales/')?'[data-originales-route]':'.pdp-buy').count(),'connected buy box or Originales experience');
  await check('/pages/contact');await page.locator('.studio-topic-option').first().click();await page.locator('.studio-form-footer button[type=submit]').click();
  assert.equal(await page.locator('.correspondence-scene').getAttribute('data-open'),'true','original envelope follows form steps');
  await page.screenshot({path:'.next/design-contact-desktop.png'});
  for(const path of ['/account/login','/scent-finder','/our-house','/stores','/journal','/compare','/legal/privacy'])await check(path);
  assert.equal(submitted,0,'QA never submits personal/contact/checkout data');
  await check('/ar/shop');assert.match(await page.locator('.card a').first().getAttribute('href'),/^\/ar\/(?:product|originales)\//);
  console.log('Desktop: privacy, newsletter steps, real variant cart, checkout, product, contact envelope, account, Arabic links and public pages passed.');
  await context.close();
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await mobile.addCookies([{name:'NEXT_LOCALE',value:'en',url:base}]);const phone=await mobile.newPage();phone.setDefaultNavigationTimeout(120000);phone.on('pageerror',e=>errors.push(e.message));
  for(const path of ['/','/shop','/pages/contact','/account/login',product]){const response=await phone.goto(base+path,{waitUntil:'domcontentloaded'});assert.equal(response.status(),200,path);await phone.waitForTimeout(800);assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`Mobile overflow: ${path}`);}
  await phone.screenshot({path:'.next/design-product-mobile.png'});
  assert.equal(await phone.evaluate(()=>!!window.__lenis),false,'native touch scroll matches supplied design');
  assert.deepEqual(errors,[],'no browser runtime errors');
  console.log('Mobile: 390px pages, native touch scrolling and zero runtime errors passed.');
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
