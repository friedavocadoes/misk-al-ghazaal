/* Layout fixtures contain invented identity data; no real login or profile writes. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const {chromium}=require(process.env.REDESIGN_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.REDESIGN_QA_URL||'http://localhost:3000';
function load(file,mocks={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,{exports,require:name=>name in mocks?mocks[name]:require(name)});return exports;}
function preferencesFixture(){
 const ui=load('src/components/ui/button.tsx',{'@/lib/utils':{cn:(...x)=>x.filter(Boolean).join(' ')}});
 const NotificationsForm=load('src/app/[locale]/(storefront)/account/notifications/notifications-form.tsx',{'../actions':{saveEmailPrefs(){throw Error('No writes in layout QA')}},'@/components/ui/button':ui}).NotificationsForm;
 const WhatsAppPreferences=load('src/components/account/WhatsAppPreferences.tsx',{'@/components/ui/button':ui}).WhatsAppPreferences;
 return React.createElement('div',{className:'mx-auto max-w-xl px-5 py-12'},React.createElement('h1',null,'Notification preferences'),React.createElement('div',{className:'mt-6 border border-ink/10 bg-white p-6'},React.createElement(NotificationsForm,{initialOrder:true,initialPromo:true,accountEmail:'member@example.invalid',labels:{orderTitle:'Order updates',orderText:'Essential confirmation, delivery and tracking emails cannot be disabled.',promoTitle:'Private offers & new arrivals',promoText:'News and offers from the maison',save:'Save',saving:'Saving…',saved:'Saved',to:'Mails go to'}})),React.createElement(WhatsAppPreferences,{}));
}
async function fixture(path='/account'){
 const strings=JSON.parse(fs.readFileSync('src/messages/en.json','utf8')).Account;
 const t=key=>strings[key]||key,Link=({href,children,...props})=>React.createElement('a',{href,...props},children);
 const identity=load('src/lib/shopper-identity.ts');const avatar=load('src/components/ui/avatar.tsx',{'@/lib/utils':{cn:(...x)=>x.filter(Boolean).join(' ')}});
 const shopper={user:{id:'fixture-only',email:'member@example.invalid',user_metadata:{full_name:'Maison Member'},app_metadata:{providers:['email']}},supabase:{from:()=>({select:()=>({eq:()=>({single:async()=>({data:{role:'super_admin',full_name:'Maison Member',phone:'+971 50 000 0000',referral_code:'EXAMPLE',referral_uses:0}})})})})}};
 const signout=load('src/components/blocks/ShopperSignOut.tsx',{'next-intl':{useTranslations:()=>t},'@/i18n/navigation':{useRouter:()=>({})},'@/lib/utils':{cn:(...x)=>x.filter(Boolean).join(' ')},'@/lib/supabase/client':{}}).ShopperSignOut;
 const content=path==='/account'?await load('src/app/[locale]/(storefront)/account/page.tsx',{
  'next-intl/server':{setRequestLocale(){},getTranslations:async()=>t},'@/i18n/navigation':{Link},'next/link':{default:Link,__esModule:true},'@/components/blocks/AuthTabs':{},'@/components/ui/copy-code':{CopyCode:()=>React.createElement('button',null,'Copy')},'@/components/blocks/AvatarUploader':{AvatarUploader:({children,className})=>React.createElement('button',{className,type:'button'},children)},'@/components/ui/avatar':avatar,'@/components/blocks/ShopperSignOut':{ShopperSignOut:signout},'@/lib/shopper-identity':identity,'@/lib/shopper':{requireShopper:async()=>shopper},'@/lib/i18n':{toLocale:()=> 'en'},
 }).default({params:Promise.resolve({locale:'en'})}):preferencesFixture();
 const frame=load('src/features/design/components/account-frame.tsx',{'@/i18n/navigation':{Link,usePathname:()=>path},'@/components/blocks/ShopperSignOut':{ShopperSignOut:signout},'./providers':{useLocale:()=>({locale:'en',t:{more:{acct:{account:'Account',nav:{overview:'Overview',orders:'Orders',addresses:'Addresses',wishlist:'Wishlist',settings:'Settings'}}}}})}}).AccountFrame;
 return renderToStaticMarkup(React.createElement(frame,{signedIn:true},content));
}
async function main(){const browser=await chromium.launch({channel:process.env.REDESIGN_BROWSER_CHANNEL||'msedge'});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});await context.addCookies([{name:'NEXT_LOCALE',value:'en',url:base},{name:'misk-privacy-v1',value:'essential',url:base}]);
  const page=await context.newPage();page.setDefaultNavigationTimeout(120000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  let returnTarget='';await page.route('**/auth/google/start',async route=>{returnTarget=route.request().postDataJSON().next;await route.fulfill({json:{nonce:'a'.repeat(64),state:'b'.repeat(32)}});});
  await page.route('https://accounts.google.com/gsi/client**',route=>route.fulfill({contentType:'application/javascript',body:'window.google={accounts:{id:{initialize(){},renderButton(){}}}};'}));
  console.log('Checking login return paths');await page.goto(base+'/shop?gender=women',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>sessionStorage.getItem('misk-login-return-v1')==='/shop?gender=women');await page.locator('.header-end a[href*="account/login"]').click();await page.waitForURL(/account\/login/,{waitUntil:'domcontentloaded'});await page.waitForTimeout(800);assert.equal(returnTarget,'/shop?gender=women');
  await page.goto(base+'/ar/shop?gender=men',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>sessionStorage.getItem('misk-login-return-v1')==='/ar/shop?gender=men');await page.goto(base+'/ar/account/login',{waitUntil:'domcontentloaded'});await page.waitForTimeout(800);assert.equal(returnTarget,'/ar/shop?gender=men');
  console.log('Checking contact loading feedback');
  await context.addCookies([{name:'NEXT_LOCALE',value:'en',url:base}]);
  await page.goto(base+'/shop',{waitUntil:'domcontentloaded'});await page.waitForTimeout(1000);
  await page.route('**/contact?**',async route=>{if(route.request().headers().rsc==='1')await new Promise(done=>setTimeout(done,1200));await route.continue();});
  await page.locator('.nav-desktop a[href="/contact"]').click();
  await page.locator('[data-storefront-skeleton]').waitFor({timeout:2000});
  await page.locator('.contact-intro h1').waitFor({timeout:15000});assert.equal(new URL(page.url()).pathname,'/contact');
  await page.goto(base+'/shop',{waitUntil:'domcontentloaded'});await page.waitForTimeout(800);
  const shell=await page.evaluate(()=>({classes:document.documentElement.className,bodyClass:document.body.className,css:[...document.querySelectorAll('link[rel=stylesheet]')].map(e=>e.outerHTML).join(''),header:document.querySelector('.header').outerHTML}));
  for(const path of ['/account','/account/notifications'])for(const viewport of [{width:1440,height:1000},{width:390,height:844},{width:320,height:760}]){
   console.log('Layout fixture',path,viewport.width);await page.setViewportSize(viewport);await page.setContent(`<html class="${shell.classes}" lang="en"><head>${shell.css}</head><body class="${shell.bodyClass}">${shell.header}<main class="design-main">${await fixture(path)}</main></body></html>`);await page.evaluate(()=>document.fonts.ready);
   assert.equal(await page.locator('.account-nav').count(),0);
   const sign=await page.locator('.account-signout').boundingBox();assert.ok(sign.y+sign.height<viewport.height,'sign-out visible without scrolling');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(path==='/account'){
    assert.equal(await page.locator('.account-toolbar').count(),0);
    assert.equal(await page.locator('.account-identity').evaluate(e=>getComputedStyle(e).backgroundImage),'none');
    const layout=await page.locator('.account-action-items').evaluate(e=>({gap:parseFloat(getComputedStyle(e).gap),bg:getComputedStyle(e).backgroundColor}));assert.ok(layout.gap>=12);assert.equal(layout.bg,'rgba(0, 0, 0, 0)');
    await page.screenshot({path:process.env.TEMP+`/gazaal-account-${viewport.width}.png`});
   }else{
    const buttons=await page.locator('.account-page-content button').evaluateAll(nodes=>nodes.map(e=>({size:parseFloat(getComputedStyle(e).fontSize),width:e.getBoundingClientRect().width,overflow:e.scrollWidth>e.clientWidth+1})));
    assert.ok(buttons.every(b=>b.size<=16&&!b.overflow),'Preference button text fits at a compact size');
    assert.equal(await page.locator('.account-preference-row.is-required input').isDisabled(),true);
    assert.equal(await page.locator('.account-preference-row:not(.is-required) input').isEnabled(),true);
    await page.screenshot({path:process.env.TEMP+`/gazaal-preferences-${viewport.width}.png`});
    await page.locator('.account-section-menu summary').click();const entry=page.locator('.account-section-menu nav a[href="/account/notifications"]');assert.ok(await entry.isVisible());assert.equal(await entry.evaluate(e=>e.scrollWidth<=e.clientWidth),true);const box=await page.locator('.account-section-menu nav').boundingBox();assert.ok(box.x>=0&&box.x+box.width<=viewport.width+1);}
  }
  assert.deepEqual(errors,[]);console.log('Passed: contact loading feedback, EN/AR return targets, account overview cards, mobile sign-out, complete menu labels and no duplicate navigation.');
 }finally{await browser.close();}}
main().catch(e=>{console.error(e);process.exitCode=1;});
