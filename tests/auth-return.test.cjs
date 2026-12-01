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
