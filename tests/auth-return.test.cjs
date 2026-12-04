const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const exports0={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/auth-return.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:exports0});
const {safeShopperReturn,rememberableShopperPage,shopperAuthDestination,shopperNavigationTarget}=exports0;
test('shopper return keeps product, catalog filters, checkout and Arabic destinations',()=>{
 for(const route of ['/product/oud','/shop?gender=women&sort=popular','/checkout','/ar/originales/originales-sultanic','/account/orders'])assert.equal(safeShopperReturn(route),route);
 assert.equal(shopperAuthDestination('/shop?q=oud','ar'),'/ar/shop?q=oud');
 assert.equal(shopperAuthDestination('/ar/shop?q=oud','ar'),'/ar/shop?q=oud');
 assert.equal(shopperNavigationTarget('/ar/shop?q=oud').href,'/shop?q=oud');
 assert.equal(shopperNavigationTarget('/ar/shop?q=oud').locale,'ar');
 assert.equal(shopperAuthDestination(null,'en'),'/');assert.equal(shopperAuthDestination(null,'ar'),'/ar');
});
test('return targets reject open redirects, auth loops and private token pages',()=>{
 for(const route of ['https://evil.test','//evil.test','/\\evil.test','/\n/evil.test','/auth/callback?code=x','/ar/account/login','/account/reset','/orders/private-key','/preferences/private-token','/api/orders/access','/admin','/checkout/payment/receipt'])assert.equal(safeShopperReturn(route),null,route);
 assert.equal(rememberableShopperPage('/ar/account/orders'),false);
 assert.equal(rememberableShopperPage('/ar/checkout'),true);
 assert.equal(rememberableShopperPage('/contact?topic=meeting'),true);
});

test('explicit authenticated private destinations survive login without entering public route memory',()=>{
 const token='a'.repeat(64);
 for(const path of ['/preferences/'+token,'/orders/'+token]){
  assert.equal(exports0.safeExplicitAuthReturn(path),path);
  assert.equal(shopperAuthDestination(path,'ar'),'/ar'+path);
  assert.equal(safeShopperReturn(path),null);assert.equal(rememberableShopperPage(path),false);
  assert.equal(exports0.safeExplicitAuthReturn(path+'?next=https://evil.test'),null);
 }
 const payment='/checkout/payment?attempt=10000000-0000-4000-8000-000000000001&tap_id=chg_TEST';
 assert.equal(exports0.safeExplicitAuthReturn(payment),payment);assert.equal(safeShopperReturn(payment),null);
 assert.equal(exports0.safeExplicitAuthReturn(payment+'&key=secret'),null);
});
