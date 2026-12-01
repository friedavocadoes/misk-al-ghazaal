/* Guest navigation and admin login styling only. Never authenticates or saves. */
const assert=require('node:assert/strict');
const {chromium}=require(process.env.REDESIGN_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.REDESIGN_QA_URL||'http://localhost:3000';
async function main(){
 const browser=await chromium.launch({channel:process.env.REDESIGN_BROWSER_CHANNEL||'msedge'});
 try{
  for(const width of [1440,390]){
   const context=await browser.newContext({viewport:{width,height:900}});
   await context.addCookies([{name:'misk-privacy-v1',value:'essential',url:base},{name:'NEXT_LOCALE',value:'en',url:base}]);
   const page=await context.newPage();page.setDefaultNavigationTimeout(120000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'/shop?gender=women');await page.waitForFunction(()=>!document.documentElement.dataset.loading);
   for(const target of ['ar','en']){
    const mobile=width<900;
    if(mobile)await page.locator('.header-start button.only-mobile').click();
    const link=page.locator(mobile?'.mm-lang':'.lang-switch');
    await link.click();
    await page.waitForFunction(lang=>document.documentElement.lang===lang,target);
    await page.waitForURL(url=>url.pathname===(target==='ar'?'/ar/shop':'/shop'));
    assert.equal(new URL(page.url()).search,'?gender=women');
    assert.equal((await context.cookies()).find(c=>c.name==='NEXT_LOCALE')?.value,target);
   }
   await page.reload();assert.equal(new URL(page.url()).pathname,'/shop');assert.equal(await page.locator('html').getAttribute('lang'),'en');
   assert.deepEqual(errors,[]);await context.close();console.log('Language round trip passed:',width);
  }
  const context=await browser.newContext();const page=await context.newPage();await page.goto(base+'/admin/login');
  const button=page.locator('button[type=submit]');const style=await button.evaluate(e=>({bg:getComputedStyle(e).backgroundColor,color:getComputedStyle(e).color,padding:parseFloat(getComputedStyle(e).paddingTop)}));
  assert.notEqual(style.bg,'rgba(0, 0, 0, 0)');assert.notEqual(style.bg,style.color);assert.ok(style.padding>=8);
  await page.screenshot({path:process.env.TEMP+'/gazaal-admin-button.png'});await context.close();
  console.log('Passed: EN → AR → EN, cookie persistence, path/query preservation, mobile menu and admin button fill/padding. No sign-ins or writes.');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
