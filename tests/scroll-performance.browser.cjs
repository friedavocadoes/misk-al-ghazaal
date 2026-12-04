/* Public read-only scroll/media regression. Use the production preview for profiling. */
const assert=require('node:assert/strict');
const {chromium}=require(process.env.REDESIGN_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.REDESIGN_QA_URL||'http://localhost:3000';
async function main(){
 const browser=await chromium.launch({channel:process.env.REDESIGN_BROWSER_CHANNEL||'msedge'});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  await context.addCookies([{name:'misk-privacy-v1',value:'essential',url:base}]);
  await context.addInitScript(()=>{window.__themeHitTests=0;const original=Document.prototype.elementsFromPoint;Document.prototype.elementsFromPoint=function(...args){window.__themeHitTests++;return original.apply(this,args)};});
  const page=await context.newPage();page.setDefaultNavigationTimeout(120000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const data=await(await page.request.get(base+'/api/catalog?collection=all&limit=24')).json();const product=data.products.find(p=>!p.slug.startsWith('originales-'));
  for(const path of ['/','/shop','/product/'+product.slug]){
   await page.goto(base+path);await page.waitForFunction(()=>!document.documentElement.dataset.loading);await page.waitForTimeout(500);
   assert.equal(await page.evaluate(()=>!!window.__lenis),true,'Reference smooth wheel scrolling is enabled');
   const easing=await page.evaluate(()=>({lerp:window.__lenis.options.lerp,multiplier:window.__lenis.options.wheelMultiplier}));
   assert.deepEqual(easing,{lerp:.12,multiplier:.9});
   const cdp=await context.newCDPSession(page);
   for(const expression of ['window','document']){
    const {result}=await cdp.send('Runtime.evaluate',{expression});
    const {listeners}=await cdp.send('DOMDebugger.getEventListeners',{objectId:result.objectId});
    for(const type of ['wheel','touchmove'])assert.ok(listeners.filter(l=>l.type===type&&!l.passive).length<=1,`No duplicate ${type} loops on ${expression}`);
   }
   await cdp.detach();
   await page.evaluate(()=>window.__themeHitTests=0);
   for(let i=0;i<24;i++){await page.mouse.wheel(0,850);await page.waitForTimeout(65)}
   await page.waitForTimeout(650);
   const stats=await page.evaluate(()=>({hits:window.__themeHitTests,y:scrollY,max:document.documentElement.scrollHeight-innerHeight}));
   assert.ok(stats.hits<30,`Theme must not hit-test each frame: ${JSON.stringify(stats)}`);
   assert.ok(Math.abs(stats.y-stats.max)<5,`Footer remains reachable: ${JSON.stringify(stats)}`);
   if(path==='/')assert.ok(await page.locator('.hs video').evaluateAll(videos=>videos.every(v=>v.paused)),'Offscreen hero videos stop decoding');
   console.log('Scroll passed:',path,JSON.stringify(stats));
  }
  await page.goto(base+'/shop');await page.waitForFunction(()=>!document.documentElement.dataset.loading);
  assert.equal(await page.locator('.card-media img.alt').count(),0,'Do not load secondary images without intent');
  const main=page.locator('.card-media img.main').first();assert.doesNotMatch(await main.getAttribute('src'),/_next\/image/);
  await page.waitForFunction(()=>document.querySelector('.card-media img.main')?.naturalWidth>0);
  assert.ok((await page.request.get(new URL(await main.getAttribute('src'),base).href)).ok(),'Direct image source works without the Vercel optimizer');
  const withAlt=data.products.find(p=>p.images.length>1);if(withAlt){
   const card=page.locator(`.card[data-flip-id="${withAlt.slug}"]`).first();
   if(await card.count()){await card.locator('.card-media-wrap > a').hover();await card.locator('img.alt').waitFor();await card.locator('img.main.has-alt').waitFor({timeout:20000});}
  }
  await context.close();
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});await mobile.addCookies([{name:'misk-privacy-v1',value:'essential',url:base}]);const phone=await mobile.newPage();await phone.goto(base+'/');await phone.waitForFunction(()=>!document.documentElement.dataset.loading);assert.equal(await phone.locator('.hs video').count(),0,'Reduced motion loads posters without video');assert.equal(await phone.evaluate(()=>!!window.__lenis),false);await mobile.close();
  assert.deepEqual(errors,[]);console.log('Passed: bounded scroll work, footer reachability, offscreen video pause, lazy hover images, direct media and native reduced-motion mobile scroll. No submissions.');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
