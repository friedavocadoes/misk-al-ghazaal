/* Browser regressions for V2. Guest cart only; no orders/messages/auth submissions. */
const assert = require('node:assert/strict');
const { chromium } = require(process.env.REDESIGN_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.REDESIGN_QA_URL || 'http://localhost:3000';
async function main() {
 const browser = await chromium.launch({channel:process.env.REDESIGN_BROWSER_CHANNEL || 'msedge'});
 try {
  const context = await browser.newContext({viewport:{width:1440,height:900}});
  await context.addCookies([{name:'NEXT_LOCALE',value:'en',url:base},{name:'misk-privacy-v1',value:'essential',url:base}]);
  const page = await context.newPage(), errors=[];
  page.setDefaultNavigationTimeout(120000); page.on('pageerror',e=>errors.push(e.message));
  async function visit(path) {console.log('Checking',path);const r=await page.goto(base+path);assert.equal(r.status(),200);await page.waitForTimeout(1700);}
  async function bottom() {
   await page.mouse.move(600,500);
   for(let i=0;i<22;i++){await page.mouse.wheel(0,1000);await page.waitForTimeout(85);}
   await page.waitForTimeout(750);
   const state=await page.evaluate(()=>({y:scrollY,max:document.documentElement.scrollHeight-innerHeight,limit:window.__lenis?.limit,stopped:window.__lenis?.isStopped}));
   assert.ok(Math.abs(state.y-state.max)<4,JSON.stringify(state));
   if(state.limit!==undefined)assert.ok(Math.abs(state.limit-state.max)<4,JSON.stringify(state));
  }
  await visit('/');
  assert.equal(await page.locator('.header-bar').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  const story=await page.locator('.musk-story .word').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize));assert.ok(story>=36,'large source story typography survives');
  assert.ok(await page.locator('.hs').evaluate(e=>e.getBoundingClientRect().top<60),'hero sits under transparent navbar');
  await bottom();
  // Native scrolling must reach content added after hydration.
  await page.evaluate(()=>{const extra=document.createElement('div');extra.style.height='1200px';extra.id='qa-late-content';document.querySelector('main').append(extra);});
  await page.waitForTimeout(550);await bottom();
  await visit('/account/login');
  assert.ok(await page.locator('[class*=experience]').first().evaluate(e=>e.getBoundingClientRect().width>=800));
  assert.ok(await page.locator('input[type=email]').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize)<=16));
  await bottom();
  await visit('/pages/contact');assert.equal(await page.locator('.contact-hero').count(),0);
  const feature=await page.locator('.studio-channel-featured strong').evaluate(e=>({color:getComputedStyle(e).color,bg:getComputedStyle(e.closest('.magnetic-contact-surface')).backgroundColor}));assert.notEqual(feature.color,feature.bg);
  const widths=await page.locator('.studio-channel-pairs .magnetic-contact').evaluateAll(links=>links.map(e=>e.getBoundingClientRect().width));assert.ok(widths.every(w=>w>300),JSON.stringify(widths));
  await bottom();
  await visit('/shop');const capsule=page.locator('a[href^="/originales/"]').first();await capsule.hover();await page.getByRole('tooltip').waitFor();
  await capsule.click();await page.waitForURL(/\/originales\//);await page.waitForTimeout(3000);
  assert.equal(await page.evaluate(()=>document.body.dataset.originales),'true');assert.equal(await page.evaluate(()=>!!window.__lenis),false);assert.equal(await page.locator('.design-main').count(),0);
  await visit('/originales');assert.equal(await page.evaluate(()=>document.body.dataset.originales),'true');
  await page.goto(base+'/collections/originales');await page.waitForURL(url=>url.pathname==='/originales');
  await visit('/shop');assert.equal(await page.evaluate(()=>document.body.dataset.originales),undefined);assert.equal(await page.evaluate(()=>!!window.__lenis),false);await bottom();
  const catalog=await (await page.request.get(base+'/api/catalog?collection=all&limit=24')).json();
  const product=catalog.products.find(p=>!/^originales-/.test(p.slug)&&p.notes.length);
  assert.ok(product);await visit('/product/'+product.slug);
  assert.ok(await page.locator('.pdp-note-preview li').count()<=3);assert.equal(await page.locator('.acc-notes').count(),0);assert.equal(await page.locator('#detailed-notes').count(),1);await bottom();
  await page.evaluate(line=>localStorage.setItem('misk-cart-v1',JSON.stringify([line])),{productSlug:product.slug,variantId:product.variants[0]?.id,qty:1});
  await visit('/checkout');assert.ok(await page.locator('input[autocomplete=name]').count());assert.ok(await page.locator('.checkout-surface h2').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize)<=22));await bottom();
  await context.close();
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await mobile.addCookies([{name:'misk-privacy-v1',value:'essential',url:base}]);const phone=await mobile.newPage();phone.setDefaultNavigationTimeout(120000);phone.on('pageerror',e=>errors.push(e.message));
  for(const path of ['/account/login','/pages/contact','/originales','/originales/originales-sultanic','/ar/shop']){console.log('Mobile',path);assert.equal((await phone.goto(base+path)).status(),200);await phone.waitForTimeout(1200);assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path);}
  assert.deepEqual(errors,[]);console.log('V2 desktop/mobile scroll, late content, typography, contact, notes, checkout and Originales isolation passed.');
 } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
