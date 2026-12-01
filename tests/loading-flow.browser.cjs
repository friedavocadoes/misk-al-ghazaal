/* Cold-document and delayed-navigation regression. No submissions or real accounts. */
const assert = require('node:assert/strict');
const {chromium} = require(process.env.REDESIGN_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.REDESIGN_QA_URL || 'http://localhost:3000';
async function main() {
 const browser = await chromium.launch({channel:process.env.REDESIGN_BROWSER_CHANNEL || 'msedge'});
 try {
  for (const path of ['/', '/legal/privacy', '/legal/terms']) {
   const context = await browser.newContext({viewport:{width:1440,height:900}});
   await context.addCookies([{name:'misk-privacy-v1',value:'essential',url:base}]);
   const page = await context.newPage(); page.setDefaultNavigationTimeout(120000);
   const errors=[]; page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(() => {
    window.loadingStates=[];
    const observe=()=>new MutationObserver(()=>{window.loadingStates.push(document.documentElement.dataset.loading || 'ready');if(!document.documentElement.dataset.loading)window.readyHadVisibleMain=!!document.querySelector('#main')?.getClientRects().length;}).observe(document.documentElement,{attributes:true,attributeFilter:['data-loading']});
    if(document.documentElement)observe();else new MutationObserver((_,o)=>{if(document.documentElement){o.disconnect();observe();}}).observe(document,{childList:true});
   });
   let release; const gate=new Promise(resolve=>{release=resolve});
   await page.route('**/_next/static/**/*.js*', async route=>{await gate;await route.continue();});
   const navigation=page.goto(base+path,{waitUntil:'domcontentloaded'});
   await page.locator('#initial-loading-screen').waitFor({state:'visible'});
   assert.equal(await page.evaluate(()=>document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('#initial-loading-screen')?.id),'initial-loading-screen','Initial screen covers content before hydration');
   assert.equal(await page.locator('#initial-loading-screen.loader svg').count(),1,'Original animated calligraphy design is server-rendered');
   assert.equal(await page.locator('#initial-loading-screen svg').evaluate(e=>getComputedStyle(e).width),'120px');
   assert.equal(await page.locator('#initial-loading-screen').innerText(),'','No replacement loading text');
   release();await navigation;
   await page.waitForFunction(()=>!document.documentElement.dataset.loading && !document.getElementById('initial-loading-screen'));
   await page.locator('#main').waitFor();
   await page.waitForTimeout(600);
   const states=await page.evaluate(()=>window.loadingStates);
   assert.equal(await page.evaluate(()=>window.readyHadVisibleMain),true,'Handoff waits for visible streamed shell');
   const ready=states.indexOf('ready');assert.ok(ready>=0);assert.ok(!states.slice(ready+1).includes('1'),'Loading never restarts after content is exposed');
   console.log('Cold loading order passed:',path);
   if(path==='/'){
    await page.route('**/contact?**',async route=>{if(route.request().headers().rsc==='1')await new Promise(done=>setTimeout(done,1600));await route.continue();});
    await page.locator('.nav-desktop a[href="/contact"]').click();
    await page.locator('[data-storefront-skeleton]').waitFor({timeout:5000});
    assert.equal(await page.locator('#initial-loading-screen').count(),0);
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.loading),undefined);
    await page.locator('.contact-intro h1').waitFor();
    await page.evaluate(()=>window.__lenis?.scrollTo(100,{immediate:true}) || scrollTo(0,100));
    await page.waitForTimeout(600);
    const header=await page.locator('.header').evaluate(e=>({top:e.getBoundingClientRect().top,bleed:getComputedStyle(e.querySelector('.header-bar'),'::before').top}));
    assert.ok(header.top<=.1);assert.equal(header.bleed,'-1px');
   }
   assert.deepEqual(errors,[]);await context.close();
  }
  const capsule=await browser.newContext();await capsule.addCookies([{name:'misk-privacy-v1',value:'essential',url:base}]);const alias=await capsule.newPage();await alias.goto(base+'/collections/originales');await alias.waitForURL(url=>url.pathname==='/originales');await alias.waitForFunction(()=>!document.documentElement.dataset.loading);assert.equal(await alias.locator('#initial-loading-screen').isVisible(),false);await capsule.close();
  const nojs=await browser.newContext({javaScriptEnabled:false});const page=await nojs.newPage();await page.goto(base+'/legal/privacy');assert.ok(await page.locator('#main').isVisible());assert.equal(await page.locator('#initial-loading-screen').isVisible(),false);await nojs.close();
  console.log('Passed: initial screen first, no replay, delayed route skeleton handoff, navbar seam and no-JavaScript access.');
 } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
