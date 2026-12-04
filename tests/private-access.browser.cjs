/* Anonymous, read-only API/page access checks. No real private tokens or customer writes. */
const assert=require('node:assert/strict');
const {chromium}=require(process.env.REDESIGN_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.REDESIGN_QA_URL||'http://localhost:3100';
async function main(){
 const browser=await chromium.launch({channel:'msedge'});
 try{
  const context=await browser.newContext();const request=context.request;
  for(const path of ['/api/account/profile','/api/admin/orders','/api/admin/orders/export','/api/admin/products/export','/api/admin/analytics','/api/admin/analytics/export','/api/admin/notifications','/api/admin/leads/template','/api/search/index?scope=admin','/api/search/suggest?q=oud&scope=admin','/api/orders/10000000-0000-4000-8000-000000000001/invoice']){
   const r=await request.get(base+path);assert.ok([401,403].includes(r.status()),path+' '+r.status());
  }
  const token='a'.repeat(64);
  for(const path of ['/api/preferences/'+token,'/api/preferences/'+token+'/unsubscribe','/api/orders/access','/api/auth/ensure']){
   const r=await request.post(base+path,{headers:{origin:base},data:{token,emailPromo:false,waOrders:false,waPromo:false}});assert.equal(r.status(),401,path);
  }
  const page=await context.newPage();page.setDefaultNavigationTimeout(120000);
  for(const path of ['/preferences/'+token,'/orders/'+token]){
   await page.goto(base+path);await page.waitForURL(/\/account\/login\?next=/);
   assert.ok(decodeURIComponent(new URL(page.url()).searchParams.get('next')).endsWith(path));
  }
  const catalog=await(await request.get(base+'/api/catalog?collection=all&limit=2')).json();assert.ok(catalog.products.length);
  for(const p of catalog.products){assert.equal(p.demandScore,undefined);assert.equal(p.salesCount,undefined);for(const v of p.variants)assert.equal(v.sku,undefined);}
  console.log('Passed: anonymous private API denial, login redirects, admin-scope denial, public catalog retained. No customer data or writes.');
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
