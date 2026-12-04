/* UI-only fixtures: quotes/sample rules are mocked; order creation and telemetry are blocked. */
const assert=require('node:assert/strict');
const {chromium}=require(process.env.REDESIGN_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.REDESIGN_QA_URL||'http://localhost:3100';
async function main(){
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.setDefaultNavigationTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/api/analytics/**',r=>r.fulfill({json:{ok:true}}));
  await page.route('**/api/checkout',r=>r.abort());await page.route('**/api/checkout/payment/start',r=>r.abort());
  await page.route('**/api/account/profile',r=>r.fulfill({json:{userId:null,addresses:[]}}));
  const catalog=await(await page.request.get(base+'/api/catalog?collection=all&limit=100')).json();
  const product=catalog.products.find(p=>!p.slug.startsWith('originales-')&&!p.outOfStock);
  assert.ok(product);const price=Number(product.variants[0]?.price??product.price),first=price+1,highest=price*2+1;
  const sample={id:'10000000-0000-4000-8000-000000000001',name:'Discovery One',image:product.images[0],notes:'Rose · Oud',category_id:null};
  await page.route('**/api/samples',r=>r.fulfill({json:{samples:[sample,{...sample,id:'10000000-0000-4000-8000-000000000002',name:'Discovery Two'}],tiers:[{min_subtotal:first,allowance:1},{min_subtotal:highest,allowance:2}],categories:[]}}));
  await page.route('**/api/quote',async r=>{const body=r.request().postDataJSON();const subtotal=body.lines.reduce((sum,l)=>sum+price*l.qty,0);await r.fulfill({json:{quote:{subtotal,discount:0,referralDiscount:0,shipping:0,total:subtotal,freeShipping:true,minimumOrderValue:0},stockIssues:[]}});});
  await page.addInitScript(({product,price})=>{if(!sessionStorage.getItem('sample-fixture')){localStorage.setItem('misk-cart-v1',JSON.stringify([{productSlug:product.slug,variantId:product.variants[0]?.id,qty:1}]));localStorage.removeItem('misk-samples');localStorage.removeItem('misk-sample-selection-basket');sessionStorage.setItem('sample-fixture','1');}localStorage.setItem('misk-cookie-consent',JSON.stringify({analytics:false,marketing:false}));},{product,price});
  await page.goto(base+'/checkout',{waitUntil:'domcontentloaded'});
  const dialog=page.locator('.sample-dialog:not(.sample-warning)');await dialog.waitFor({timeout:90000});
  assert.match(await dialog.textContent(),/AED 1(?:\.00)?/);assert.ok(await dialog.locator('.sample-upsells article').count()>0);
  await dialog.getByRole('button',{name:'Close dialog'}).click();await dialog.waitFor({state:'hidden'});
  await page.reload({waitUntil:'domcontentloaded'});await dialog.waitFor();await page.locator('#initial-loading-screen').waitFor({state:'hidden'});await page.mouse.click(2,2);await dialog.waitFor({state:'hidden'});await page.reload({waitUntil:'domcontentloaded'});await dialog.waitFor();
  await page.setViewportSize({width:390,height:844});await page.locator('#initial-loading-screen').waitFor({state:'hidden'});await dialog.screenshot({path:process.env.TEMP+'/gazaal-samples-before-unlock.png'});
  assert.ok(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'sample modal horizontal overflow');
  await dialog.locator('.sample-upsells article').first().getByRole('button',{name:/Add to bag/}).click();
  await dialog.locator('.sample-choice').first().waitFor();assert.equal(await dialog.locator('.sample-upsells').count(),0);
  await dialog.screenshot({path:process.env.TEMP+'/gazaal-samples-unlocked.png'});await dialog.locator('.sample-choice').first().click();assert.match(await dialog.locator('.sample-selection-bar').textContent(),/1 of 1/);
  await dialog.getByRole('button',{name:'Continue with my order'}).click();await page.locator('.checkout-sample-row').waitFor();
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('.checkout-sample-row').waitFor();assert.equal(await dialog.count(),0,'unchanged selected basket must not reopen modal');
  await page.goto(base+'/bag',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Remove',exact:true}).first().waitFor();
  // A reduction that still covers the chosen sample must not interrupt the shopper.
  const minus=page.getByRole('button',{name:'−',exact:true}).first(),plus=page.getByRole('button',{name:'+',exact:true}).first();
  await plus.click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('misk-cart-v1')).some(l=>l.qty===2));
  await minus.click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('misk-cart-v1')).every(l=>l.qty===1));assert.equal(await page.locator('.sample-warning').count(),0);
  // Crossing the upper tier and picking its extra sample must make a later partial loss explicit.
  await plus.click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('misk-cart-v1')).some(l=>l.qty===2));
  await page.goto(base+'/checkout',{waitUntil:'domcontentloaded'});await dialog.waitFor();assert.equal(await dialog.locator('.sample-next-tier').count(),0);
  await dialog.locator('.sample-choice[aria-pressed=false]').first().click();assert.match(await dialog.locator('.sample-selection-bar').textContent(),/2 of 2/);await dialog.getByRole('button',{name:'Continue with my order'}).click();
  await page.goto(base+'/bag',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'−',exact:true}).first().click();
  const warning=page.locator('.sample-warning');await warning.waitFor();assert.match(await warning.textContent(),/allows 1 sample/);await warning.getByRole('button',{name:'Continue with change'}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('misk-samples')).length===1);
  await page.getByRole('button',{name:'Remove',exact:true}).first().click();await warning.waitFor();
  const before=await page.evaluate(()=>localStorage.getItem('misk-cart-v1'));
  await warning.getByRole('button',{name:'Keep my bag'}).click();assert.equal(await page.evaluate(()=>localStorage.getItem('misk-cart-v1')),before);
  await page.getByRole('button',{name:'Remove',exact:true}).first().click();await warning.waitFor();await warning.getByRole('button',{name:'Continue with change'}).click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('misk-samples')||'[]').length===0);
  await page.goto(base+'/checkout',{waitUntil:'domcontentloaded'});await dialog.waitFor();
  await page.setViewportSize({width:1440,height:1000});await page.locator('#initial-loading-screen').waitFor({state:'hidden'});await dialog.screenshot({path:process.env.TEMP+'/gazaal-samples-desktop.png'});
  await dialog.getByRole('button',{name:'Close dialog'}).click();
  await page.goto(base+'/product/'+product.slug,{waitUntil:'domcontentloaded'});await page.locator('.pdp-metadata').waitFor();
  assert.match(await page.locator('.pdp-metadata').textContent(),/Unisex|Male|Female/);
  assert.equal(await page.locator('[id="detailed-notes"]').count(),product.notes.length||product.notesImageDesktop||product.notesImageMobile?1:0);
  if(product.notes.length){await page.locator('.pdp-note-preview .link').click();assert.equal(await page.locator('details#detailed-notes').evaluate(e=>e.open),true);}
  await page.goto(base+'/ar/checkout',{waitUntil:'domcontentloaded'});await dialog.waitFor();assert.equal(await dialog.getAttribute('dir'),'rtl');await page.setViewportSize({width:320,height:760});if(!await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1)){console.log(await dialog.evaluate(e=>({box:[e.clientWidth,e.scrollWidth],children:[...e.querySelectorAll('*')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>[n.tagName,n.className,n.clientWidth,n.scrollWidth]).slice(0,15)})));await dialog.screenshot({path:process.env.TEMP+'/gazaal-samples-ar-overflow.png'});}assert.ok(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Arabic sample modal overflow');
  assert.deepEqual(errors,[]);console.log('Passed samples: entry, dismiss/refresh, upsell unlock, selection/summary, unchanged refresh, removal cancel/confirm, mobile overflow and product metadata/notes. No orders submitted.');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
