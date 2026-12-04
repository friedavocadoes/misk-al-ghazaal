/* Local, read-only image/scroll experiment. Never changes next.config or Vercel settings.
 * SCROLL_MEDIA_BASE=http://localhost:3100 SCROLL_MEDIA_MODES=direct,responsive
 * SCROLL_MEDIA_PATHS=/,/shop,/product/amber-oud-100ml-unisex
 * SCROLL_MEDIA_OUTPUT=<json>; SCROLL_MEDIA_CPU=1; SCROLL_MEDIA_TRACE=1 (optional)
 * responsive serves locally resized WebP bytes at the same img URLs to isolate media cost.
 */
const fs=require('node:fs');
const sharp=require('sharp');
const {chromium}=require(process.env.REDESIGN_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.SCROLL_MEDIA_BASE||'http://localhost:3100';
const modes=(process.env.SCROLL_MEDIA_MODES||'direct,responsive').split(',');
const paths=(process.env.SCROLL_MEDIA_PATHS||'/,/shop,/product/amber-oud-100ml-unisex').split(',');
const rate=Number(process.env.SCROLL_MEDIA_CPU||1);
const assets=new Map();
async function main(){
 const browser=await chromium.launch({channel:'msedge'});const results=[];
 try{
  for(const mode of modes){
   const context=await browser.newContext({viewport:{width:1440,height:900}});
   const media=new Map();let failedResponses=0;
   const loadAsset=url=>{
    if(!assets.has(url))assets.set(url,(async()=>{
     const response=await context.request.get(url,{timeout:30000});
     if(!response.ok())throw Error('Image status '+response.status());
     const original=await response.body();const type=response.headers()['content-type']||'image/webp';
     if(/svg|gif/.test(type))return {original,type};
     const info=await sharp(original).metadata();
     const responsive=await sharp(original).rotate().resize({width:960,height:1600,fit:'inside',withoutEnlargement:true}).webp({quality:80,effort:4}).toBuffer();
     const small=await sharp(responsive).metadata();return {original,responsive,type,info,small};
    })().catch(error=>{assets.delete(url);throw error}));
    return assets.get(url);
   };
   await context.addCookies([{name:'misk-privacy-v1',value:'allow',url:base}]);
   if(mode!=='as-served')await context.route('**/*',async route=>{
    const req=route.request();if(req.resourceType()!=='image')return route.continue();
    const url=req.url();
    try{
     const asset=await loadAsset(url);const resized=mode==='responsive'&&asset.responsive;
     const buffer=resized||asset.original;const info=resized?asset.small:asset.info;
     media.set(url,{bytes:buffer.length,originalBytes:asset.original.length,width:info?.width,height:info?.height,originalWidth:asset.info?.width,originalHeight:asset.info?.height});
     return route.fulfill({status:200,contentType:resized?'image/webp':asset.type,body:buffer,headers:{'Cache-Control':'public,max-age=3600'}});
    }catch{failedResponses++;return route.continue();}
   });
   await context.route('**/api/analytics/collect',route=>route.fulfill({json:{ok:true}}));
   await context.route('**/api/analytics/survey',route=>route.fulfill({json:{allowed:false}}));
   const page=await context.newPage();page.setDefaultNavigationTimeout(120000);
   const actualImages=new Map();page.on('response',response=>{if(response.request().resourceType()==='image')actualImages.set(response.url(),response)});
   for(const path of paths){
    media.clear();actualImages.clear();failedResponses=0;
    await page.goto(base+path);await page.waitForFunction(()=>document.documentElement.dataset.loading!=='1');await page.waitForTimeout(1800);
    if(mode!=='as-served'){
     // Generate BOTH payloads before either measured scroll. No resize/decode-server
     // CPU or remote download latency is counted as browser scrolling work.
     const urls=await page.evaluate(()=>[...new Set([...document.images].map(i=>i.currentSrc||i.src))]);
     await Promise.allSettled(urls.map(loadAsset));
     await page.waitForTimeout(500);
    }
    const cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');
    await cdp.send('Emulation.setCPUThrottlingRate',{rate});
    for(const phase of ['first-scroll','repeat-scroll']){
     // Page load is outside the measured interval; the repeat also excludes first exposure/decode.
     await page.evaluate(()=>{
      window.__mediaScroll={tasks:[],frames:[],positions:[],loaf:[],active:true,start:performance.now()};
      const p=window.__mediaScroll;
      p.tasksObserver=new PerformanceObserver(list=>p.tasks.push(...list.getEntries().map(e=>e.duration)));p.tasksObserver.observe({type:'longtask'});
      if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
       p.loafObserver=new PerformanceObserver(list=>p.loaf.push(...list.getEntries().map(e=>({duration:e.duration,blocking:e.blockingDuration,render:e.renderStart?e.startTime+e.duration-e.renderStart:0,scripts:e.scripts.map(s=>({source:s.sourceURL,fn:s.sourceFunctionName,duration:s.duration}))}))));p.loafObserver.observe({type:'long-animation-frame'});
      }
      let last=performance.now();function frame(now){p.frames.push(now-last);p.positions.push(scrollY);last=now;if(p.active)requestAnimationFrame(frame)}requestAnimationFrame(frame);
     });
     const before=(await cdp.send('Performance.getMetrics')).metrics;
     const distance=await page.evaluate(()=>Math.min(4500,document.documentElement.scrollHeight-innerHeight));
     const trace=[];const collect=event=>trace.push(...event.value);
     if(process.env.SCROLL_MEDIA_TRACE){cdp.on('Tracing.dataCollected',collect);await cdp.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline',transferMode:'ReportEvents'});}
     // Stay off product links: stationary-pointer hover should not affect the primary-image A/B.
     await cdp.send('Input.synthesizeScrollGesture',{x:8,y:650,yDistance:-distance,speed:1800,gestureSourceType:'mouse'});
     await page.waitForTimeout(700);
     await cdp.send('Input.synthesizeScrollGesture',{x:8,y:650,yDistance:distance,speed:1800,gestureSourceType:'mouse'});
     await page.waitForTimeout(700);
     if(process.env.SCROLL_MEDIA_TRACE){const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));await cdp.send('Tracing.end');await done;cdp.off('Tracing.dataCollected',collect);}
     const after=(await cdp.send('Performance.getMetrics')).metrics;
     const stats=await page.evaluate(()=>{
      const p=window.__mediaScroll;p.active=false;p.tasksObserver.disconnect();p.loafObserver?.disconnect();
      const moving=p.frames.filter((_,i)=>i&&p.positions[i]!==p.positions[i-1]);
      return {longTasks:p.tasks,loaf:p.loaf,movingFrames:moving.length,slowMovingFrames:moving.filter(n=>n>50),maxMovingGap:Math.max(0,...moving),frameCount:p.frames.length,elapsed:performance.now()-p.start,lenis:!!window.__lenis,images:document.images.length,failedImages:[...document.images].filter(i=>i.complete&&!i.naturalWidth).length,prefetchDuringScroll:performance.getEntriesByType('resource').filter(r=>r.startTime>=p.start&&r.name.includes('_rsc=')).length};
     });
     const metrics={};for(const key of ['ScriptDuration','TaskDuration','LayoutDuration','RecalcStyleDuration'])metrics[key]=Math.round(1000*(after.find(m=>m.name===key).value-before.find(m=>m.name===key).value));
     const traceTotals={};for(const e of trace)if(e.ph==='X'&&e.dur&&/Decode|RasterTask|^Paint$|^Layout$|^UpdateLayoutTree$/.test(e.name)){const t=traceTotals[e.name]??={count:0,ms:0};t.count++;t.ms+=e.dur/1000;}
     if(mode==='as-served'){
      media.clear();failedResponses=0;
      // Inspect only images the browser actually selected, after the timed interval.
      // img.src may be a high-resolution fallback that picture/srcset never requested.
      await Promise.allSettled([...actualImages].map(async([url,response])=>{
       if(!response.ok()){failedResponses++;return;}
       const body=await response.body();try{const m=await sharp(body).metadata();media.set(url,{bytes:body.length,width:m.width,height:m.height})}catch{}
      }));
     }
     const sizes=[...media.values()];
     const result={mode,path,phase,cpu:rate,metrics,stats,traceTotals,media:{unique:sizes.length,bytes:sizes.reduce((s,i)=>s+i.bytes,0),decodedRGBABytes:sizes.reduce((s,i)=>s+(i.width||0)*(i.height||0)*4,0),largest:sizes.slice().sort((a,b)=>b.bytes-a.bytes).slice(0,4),failedResponses}};
     results.push(result);console.log(JSON.stringify(result));
    }
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await cdp.detach();
   }
   await context.close();
  }
  if(process.env.SCROLL_MEDIA_OUTPUT)fs.writeFileSync(process.env.SCROLL_MEDIA_OUTPUT,JSON.stringify(results,null,2));
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1});
