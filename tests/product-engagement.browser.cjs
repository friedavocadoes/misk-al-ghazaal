/* Intercept every analytics write. Only public storefront reads; no customer/admin mutations. */
const assert=require('node:assert/strict');
const {chromium}=require(process.env.REDESIGN_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.REDESIGN_QA_URL||'http://localhost:3000';
async function main(){const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const context=await browser.newContext();await context.addCookies([{name:'misk-privacy-v1',value:'allow',url:base}]);
 const page=await context.newPage();await page.clock.install();page.setDefaultNavigationTimeout(120000);const events=[];
 await page.route('**/api/analytics/**',r=>{try{events.push(r.request().postDataJSON());}catch{}return r.fulfill({status:204});});
 const data=await(await page.request.get(base+'/api/catalog?collection=all&limit=24')).json();const p=data.products.find(p=>!p.slug.startsWith('originales-'));assert.ok(p);
 await page.goto(base+'/product/'+p.slug,{waitUntil:'domcontentloaded'});await page.locator('.pdp-title').waitFor();
 await page.waitForFunction(()=>document.cookie.includes('_as_id='));await page.waitForTimeout(500);
 assert.ok(events.some(e=>e.event_type==='product_view'&&e.product_id===p.slug));
 await page.clock.fastForward(31000);await page.waitForTimeout(100);
 const reading=events.filter(e=>e.event_type==='heartbeat'&&e.product_active_seconds>0);assert.ok(reading.length);assert.equal(reading.at(-1).product_id,p.slug);assert.ok(reading.at(-1).product_active_seconds<=30);
 const before=reading.length;
 await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'hidden'});document.dispatchEvent(new Event('visibilitychange'));});
 await page.clock.fastForward(31000);assert.equal(events.filter(e=>e.product_active_seconds>0).length,before,'hidden time must not count');
 await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'visible'});document.dispatchEvent(new Event('visibilitychange'));});
 await page.goto(base+'/shop',{waitUntil:'domcontentloaded'});const at=events.length;await page.clock.fastForward(31000);await page.waitForTimeout(100);
 assert.equal(events.slice(at).filter(e=>e.product_active_seconds>0).length,0,'shop time must not credit a previous perfume');
 await page.evaluate(()=>{document.cookie='misk-privacy-v1=essential; Path=/; SameSite=Lax';window.dispatchEvent(new Event('misk-privacy-change'));});await page.waitForTimeout(50);const paused=events.length;await page.clock.fastForward(31000);assert.equal(events.length,paused,'opt-out removes the heartbeat');
 console.log('Passed: actual product heartbeat attribution, 30-second cap, hidden-time exclusion, navigation isolation and consent teardown. All telemetry intercepted.');
}finally{await browser.close();}}
main().catch(e=>{console.error(e);process.exitCode=1;});
