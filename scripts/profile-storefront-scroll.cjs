/* Read-only Chromium CPU/scroll profile. Optional Playwright supplied by caller.
 * SCROLL_PROFILE_BASE=http://localhost:3100 SCROLL_PROFILE_OUTPUT=<file.json>
 * REDESIGN_PLAYWRIGHT_MODULE=<installed Playwright directory>
 */
const fs = require('node:fs');
const {chromium} = require(process.env.REDESIGN_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.SCROLL_PROFILE_BASE || 'http://localhost:3100';
async function main() {
 const browser = await chromium.launch({channel:process.env.REDESIGN_BROWSER_CHANNEL || 'msedge'});
 try {
  const context = await browser.newContext({viewport:{width:1440,height:900}});
  await context.addCookies([{name:'misk-privacy-v1',value:'allow',url:base}]);
  // Exercise consented tracking without writing QA analytics to the real database.
  await context.route('**/api/analytics/collect',route=>route.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'}));
  await context.route('**/api/analytics/survey',route=>route.fulfill({status:200,contentType:'application/json',body:'{"eligible":false}'}));
  const page = await context.newPage();page.setDefaultNavigationTimeout(120000);
  const data = await (await page.request.get(base+'/api/catalog?collection=all&limit=24')).json();
  const product = data.products.find(p=>!p.slug.startsWith('originales-'));
  const results=[];
  for(const path of ['/', '/shop', '/product/'+product.slug]) {
   await page.goto(base+path);await page.waitForFunction(()=>!document.documentElement.dataset.loading);await page.waitForTimeout(1200);
   const cdp = await context.newCDPSession(page);
   await cdp.send('Performance.enable');await cdp.send('Profiler.enable');
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.SCROLL_PROFILE_CPU || 4)});
   await cdp.send('Profiler.start');
   await page.evaluate(()=>{
    window.__scrollProfile={longTasks:[],frames:[],hitTests:0,hitTestMs:0,running:true};
    const original=Document.prototype.elementsFromPoint;
    Document.prototype.elementsFromPoint=function(...args){const start=performance.now();const result=original.apply(this,args);window.__scrollProfile.hitTests++;window.__scrollProfile.hitTestMs+=performance.now()-start;return result;};
    window.__scrollProfile.observer=new PerformanceObserver(list=>window.__scrollProfile.longTasks.push(...list.getEntries().map(e=>e.duration)));
    window.__scrollProfile.observer.observe({type:'longtask'});
    let last=performance.now();function frame(now){window.__scrollProfile.frames.push(now-last);last=now;if(window.__scrollProfile.running)requestAnimationFrame(frame);}requestAnimationFrame(frame);
   });
   const before=(await cdp.send('Performance.getMetrics')).metrics;
   const distance=await page.evaluate(()=>Math.min(4500,document.documentElement.scrollHeight-innerHeight));
   await cdp.send('Input.synthesizeScrollGesture',{x:8,y:650,yDistance:-distance,speed:1500,gestureSourceType:'mouse'});
   await page.waitForTimeout(350);
   await cdp.send('Input.synthesizeScrollGesture',{x:8,y:650,yDistance:distance,speed:1500,gestureSourceType:'mouse'});
   await page.evaluate(()=>{window.__scrollProfile.running=false;window.__scrollProfile.observer.disconnect();});
   const after=(await cdp.send('Performance.getMetrics')).metrics;
   const {profile}=await cdp.send('Profiler.stop');
   const stats=await page.evaluate(()=>{const p=window.__scrollProfile;return {longTasks:p.longTasks,slowFrames:p.frames.filter(ms=>ms>50),frameCount:p.frames.length,hitTests:p.hitTests,hitTestMs:p.hitTestMs,nodes:document.querySelectorAll('*').length,images:document.images.length,videos:[...document.querySelectorAll('video')].map(v=>({paused:v.paused,width:v.videoWidth,height:v.videoHeight})),scrollY};});
   const metrics={};for(const key of ['LayoutCount','LayoutDuration','RecalcStyleCount','RecalcStyleDuration','ScriptDuration','TaskDuration'])metrics[key]=after.find(m=>m.name===key).value-before.find(m=>m.name===key).value;
   const top=profile.nodes.filter(n=>n.hitCount).sort((a,b)=>b.hitCount-a.hitCount).slice(0,20).map(n=>({name:n.callFrame.functionName,hits:n.hitCount,url:n.callFrame.url,line:n.callFrame.lineNumber}));
   results.push({path,metrics,stats,top});console.log(JSON.stringify(results.at(-1)));
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await cdp.detach();
  }
  if(process.env.SCROLL_PROFILE_OUTPUT)fs.writeFileSync(process.env.SCROLL_PROFILE_OUTPUT,JSON.stringify(results,null,2));
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
