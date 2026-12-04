/* Public/guest-only regression. No checkout, account, contact or analytics writes. */
const assert=require('node:assert/strict');const {chromium}=require(process.env.REDESIGN_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.REDESIGN_QA_URL||'http://localhost:3100';
async function ready(page,path){await page.goto(base+path);await page.waitForFunction(()=>document.documentElement.dataset.loading!=='1');await page.waitForTimeout(400)}
async function main(){const browser=await chromium.launch({channel:'msedge'});try{
 const context=await browser.newContext({viewport:{width:1440,height:900}});await context.addCookies([{name:'misk-privacy-v1',value:'essential',url:base}]);
 const page=await context.newPage();page.setDefaultNavigationTimeout(120000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const optimized=[];page.on('request',r=>{if(r.url().includes('/_next/image?'))optimized.push(r.url())});
 await ready(page,'/');
 const cards=await page.locator('.line-card').evaluateAll(cards=>cards.map(card=>{
  const copy=card.querySelector('div').getBoundingClientRect(),img=card.querySelector('img').getBoundingClientRect();
  return Math.abs(copy.y+copy.height/2-img.y-img.height/2);
 }));assert.ok(cards.every(d=>d<2),'Picture sources must not add grid rows or stretch the stacked cards');
 await ready(page,'/shop');assert.equal(await page.evaluate(()=>!!window.__lenis),true);
 await page.evaluate(()=>{window.__motionSamples=[];let n=0;function sample(){window.__motionSamples.push(scrollY);if(++n<60)requestAnimationFrame(sample)}requestAnimationFrame(sample)});
 await page.mouse.move(8,600);await page.mouse.wheel(0,700);await page.waitForTimeout(850);
 const motion=await page.evaluate(()=>({samples:window.__motionSamples,target:window.__lenis.targetScroll,y:scrollY}));
 assert.ok(new Set(motion.samples.map(Math.round)).size>6,'Wheel input eases across multiple frames');assert.ok(Math.abs(motion.y-motion.target)<3);
 // Scroll beneath a stationary pointer without decoding alternate packshots on the way.
 await page.mouse.move(800,650);for(let n=0;n<3;n++){await page.mouse.wheel(0,500);await page.waitForTimeout(80)}await page.waitForTimeout(220);
 assert.equal(await page.locator('.card-media img.alt').count(),0,'Passing cards do not request hover artwork');
 await ready(page,'/shop');const image=page.locator('.card-media img.main').first();await image.waitFor();
 await page.waitForFunction(()=>{const i=document.querySelector('.card-media img.main');return i?.naturalWidth>0&&i.currentSrc.includes('/media-derived/')});
 const picture=await image.evaluate(i=>({src:i.src,current:i.currentSrc,width:i.naturalWidth,box:i.getBoundingClientRect().width}));assert.ok(picture.width<=1600);assert.ok(picture.box>100);
 const response=await context.request.get(picture.current);assert.equal(response.status(),200);assert.match(response.headers()['cache-control'],/immutable/);assert.deepEqual(optimized,[],'No Vercel optimizer calls');
 await page.mouse.move(8,400);await page.mouse.wheel(0,700);await page.waitForTimeout(800);
 await page.mouse.wheel(0,-120);await page.waitForTimeout(650);
 const before=await page.evaluate(()=>scrollY);await page.locator('[data-bag-target]').click();await page.waitForTimeout(250);
 assert.equal(await page.evaluate(()=>window.__lenis.isStopped),true);await page.mouse.wheel(0,600);await page.waitForTimeout(250);assert.ok(Math.abs((await page.evaluate(()=>scrollY))-before)<3);
 await page.keyboard.press('Escape');await page.waitForTimeout(350);assert.equal(await page.evaluate(()=>window.__lenis.isStopped),false);await page.mouse.wheel(0,400);await page.waitForTimeout(700);assert.ok((await page.evaluate(()=>scrollY))>before+100);
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>!window.__lenis);await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForFunction(()=>!!window.__lenis);
 // A missing derivative must fall back to the original source, not leave a broken picture.
 const fallbackContext=await browser.newContext({viewport:{width:1440,height:900}});await fallbackContext.addCookies([{name:'misk-privacy-v1',value:'essential',url:base}]);
 const fallback=await fallbackContext.newPage();await fallback.route('**/media-derived/*.webp',r=>r.fulfill({status:404,body:''}));await ready(fallback,'/shop');
 await fallback.waitForFunction(()=>{const i=document.querySelector('.card-media img.main');return i?.naturalWidth>0&&!i.currentSrc.includes('/media-derived/')});
 assert.deepEqual(errors,[]);console.log('Passed: reference wheel inertia, no scroll-triggered hover fetches, static responsive images, CDN caching, original fallback, overlay locks and live reduced-motion changes.');
 await fallbackContext.close();await context.close();
}finally{await browser.close()}}
main().catch(error=>{console.error(error);process.exitCode=1});
