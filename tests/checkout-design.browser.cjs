/* Checkout UI fixtures only. POST /api/checkout is blocked; no orders or payments are created. */
const assert=require('node:assert/strict');
const {chromium}=require(process.env.REDESIGN_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.REDESIGN_QA_URL||'http://localhost:3000';
const address={label:'home',line:'Example Street',building:'Example Building',countryCode:'AE',state:'Dubai',city:'Dubai',postcode:'',lat:25.2,lng:55.2};
const offers=[{id:'eligible',code:'TEST10',kind:'fixed',amount:10,minSubtotal:50,firstOrderOnly:false,active:true,icon:'tag',isPublic:true,usedCount:0},{id:'minimum',code:'BIGGER',kind:'percent',amount:15,minSubtotal:1000,firstOrderOnly:false,active:true,icon:'percent',isPublic:true,usedCount:0}];
async function main(){const browser=await chromium.launch({channel:process.env.REDESIGN_BROWSER_CHANNEL||'msedge'});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});await context.addCookies([{name:'NEXT_LOCALE',value:'en',url:base},{name:'misk-privacy-v1',value:'essential',url:base}]);
  const page=await context.newPage();page.setDefaultNavigationTimeout(120000);const errors=[];page.on('pageerror',e=>errors.push(e.message));let orders=0,quoteRequests=[];
  await page.route('**/api/checkout',async route=>{orders++;await route.fulfill({status:403,json:{error:'Orders blocked during UI QA'}});});
  await page.route('**/api/account/profile',route=>route.fulfill({json:{userId:'fixture-only',name:'Checkout Example',email:'checkout@example.invalid',phone:'+971501234567',savedAddresses:[{id:'home-fixture',address}]}}));
  await page.route('**/api/countries',route=>route.fulfill({json:{countries:[{code:'AE',name:'United Arab Emirates',nameAr:'الإمارات العربية المتحدة',states:[{en:'Dubai',ar:'دبي'},{en:'Ajman',ar:'عجمان'}]}]}}));
  await page.route('**/api/coupons',route=>route.fulfill({json:{coupons:offers}}));
  await page.route('**/api/samples',route=>route.fulfill({json:{samples:[],tiers:[],categories:[]}}));
  await page.route('**/api/checkout/payment/options',route=>route.fulfill({json:{origin:base,sandbox:false,sdk:null,methods:{card:{min:0},apple_pay:{min:0},tabby:{min:100},tamara:{min:100}}}}));
  let subtotal=200;
  await page.route('**/api/quote',async route=>{const data=route.request().postDataJSON();quoteRequests.push(data);const discount=data.couponCode==='TEST10'?10:0;await route.fulfill({json:{quote:{subtotal,discount,shipping:0,total:subtotal-discount,couponCode:discount?'TEST10':'',referralCode:'',referralDiscount:0,freeShipping:true,minimumOrderValue:0},stockIssues:[],...(data.couponCode==='INVALID'?{couponError:'coupon:unknown'}:{})}});});
  await page.route('https://nominatim.openstreetmap.org/**',route=>route.fulfill({json:{address:{country_code:'ae',state:'Dubai',city:'Dubai',road:'Example Street'}}}));
  await page.route('https://server.arcgisonline.com/**',route=>route.fulfill({status:204}));
  await page.goto(base+'/shop',{waitUntil:'domcontentloaded'});const data=await (await page.request.get(base+'/api/catalog?collection=all&limit=24')).json();const product=data.products[0];assert.ok(product);subtotal=product.variants[0]?.price??product.price;
  await page.addInitScript(line=>{if(location.origin===new URL(location.href).origin)localStorage.setItem('misk-cart-v1',JSON.stringify([line]));},{productSlug:product.slug,variantId:product.variants[0]?.id,qty:1});
  await page.goto(base+'/checkout',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Continue to delivery',exact:true}).click();const saved=page.locator('.checkout-address-card');try{await saved.waitFor();}catch(error){console.log(await page.evaluate(()=>({url:location.href,cart:localStorage.getItem('misk-cart-v1'),radios:document.querySelectorAll('[name=delivery-address]').length,text:document.querySelector('main')?.textContent.slice(0,700)})));throw error;}
  const style=await saved.evaluate(e=>({radius:parseFloat(getComputedStyle(e).borderRadius),bg:getComputedStyle(e).backgroundColor}));assert.ok(style.radius>=16);assert.equal(style.bg,'rgb(237, 245, 242)');
  await page.getByRole('button',{name:'+ Add another address',exact:true}).click();await page.getByRole('combobox',{name:'Country',exact:true}).waitFor();
  const country=page.getByRole('combobox',{name:'Country',exact:true});const field=await country.evaluate(e=>({border:parseFloat(getComputedStyle(e).borderTopWidth),bg:getComputedStyle(e).backgroundColor,radius:parseFloat(getComputedStyle(e).borderRadius),height:e.getBoundingClientRect().height}));assert.ok(field.border>=1&&field.radius>=12&&field.height>=48);assert.notEqual(field.bg,'rgba(0, 0, 0, 0)');
  await country.click();await page.getByRole('option',{name:'United Arab Emirates',exact:true}).click();await page.getByRole('combobox',{name:'Emirate',exact:true}).click();await page.getByRole('option',{name:'Ajman',exact:true}).click();assert.match(await page.getByRole('combobox',{name:'Emirate',exact:true}).textContent(),/Ajman/);
  await saved.locator('input').check();await page.getByRole('button',{name:'Continue to payment',exact:true}).click();await page.locator('.checkout-step-heading h2').waitFor();
  assert.equal(await page.locator('.checkout-step-content').getAttribute('data-step'),'payment');assert.equal(await page.locator('.checkout-step-content').evaluate(e=>getComputedStyle(e).animationName),'checkout-step-enter');
  await page.waitForTimeout(900);assert.equal(await page.evaluate(()=>document.activeElement?.textContent),'Payment');const heading=await page.locator('.checkout-step-heading h2').boundingBox();assert.ok(heading.y>=0&&heading.y<450,'new step is brought into view');
  const sequence=await page.locator('.checkout-step-content > .checkout-payment-methods,.checkout-step-content > .checkout-offers').evaluateAll(nodes=>nodes.map(e=>e.className));assert.ok(sequence[0].includes('checkout-payment-methods')&&sequence[1].includes('checkout-offers'));
  assert.equal(await page.locator('.checkout-offer-card').count(),2);assert.ok(await page.getByRole('button',{name:'Apply BIGGER',exact:true}).isDisabled());assert.ok(await page.locator('.checkout-offer-minimum').isVisible());
  await page.getByRole('button',{name:'Apply TEST10',exact:true}).click();await page.locator('.checkout-applied-offer').waitFor();assert.match(await page.locator('.checkout-applied-offer').textContent(),/TEST10/);assert.ok(quoteRequests.some(q=>q.couponCode==='TEST10'));
  await page.locator('.checkout-applied-offer button').click();await page.locator('#coupon-input').fill('INVALID');await page.locator('.checkout-code-apply').click();await page.locator('.checkout-offer-error').waitFor();assert.equal(await page.locator('#coupon-input').getAttribute('aria-invalid'),'true');
  const apple=page.getByRole('radio',{name:'Apple Pay',exact:true});assert.ok(await apple.isDisabled());await page.getByRole('radio',{name:'Credit or debit card',exact:true}).check();assert.equal(await page.locator('.checkout-method-option[data-selected=true] .checkout-method-label').textContent(),'Credit or debit card');
  await page.locator('.checkout-offers').scrollIntoViewIfNeeded();await page.screenshot({path:process.env.TEMP+'/gazaal-checkout-offers.png'});
  for(const viewport of [{width:1440,height:1000},{width:390,height:844},{width:320,height:760}]){await page.setViewportSize(viewport);await page.waitForTimeout(200);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),JSON.stringify(viewport));}
  await page.locator('.checkout-step-heading').scrollIntoViewIfNeeded();await page.screenshot({path:process.env.TEMP+'/gazaal-checkout-payment-mobile.png'});
  await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('.checkout-step-content').evaluate(e=>getComputedStyle(e).animationName),'none');
  await page.evaluate(()=>localStorage.removeItem('misk-coupon'));
  await page.goto(base+'/ar/checkout',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'المتابعة إلى التوصيل',exact:true}).click();await page.getByRole('button',{name:'المتابعة إلى الدفع',exact:true}).click();
  await page.locator('.checkout-step-heading h2').waitFor();assert.equal(await page.locator('.checkout-step-heading h2').textContent(),'الدفع');assert.equal(await page.locator('.checkout-offer-card').count(),2);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Arabic overflow');
  assert.equal(orders,0);assert.deepEqual(errors,[]);console.log('Passed: saved/map addresses, country/emirate dropdowns, step animation/focus, payment-first layout, coupon apply/remove/errors/minimums, payment eligibility and responsive/reduced-motion UI. No orders submitted.');
 }finally{await browser.close();}}
main().catch(e=>{console.error(e);process.exitCode=1;});
