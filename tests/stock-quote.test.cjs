function loadSavings(){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/coupon-savings.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports});return exports;}
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
function pricing(stock = 0, productExtra={}, variantExtra={},noVariants=false,settingsExtra={}) {
  const exports = {};
  const db = {
    from: (table) => {
      const q = {
        select: () => q,
        in: () => q,
        is: () => q,
        then: (resolve) =>
          Promise.resolve({
            data:
              table === "products"
                ? [{ id: "p", slug: "oud", title: "Oud", price: 100,...productExtra }]
                : noVariants ? [] : [
                    {
                      id: "v",
                      product_id: "p",
                      title: "50ml",
                      price: 100,
                      stock,...variantExtra,
                    },
                  ],
          }).then(resolve),
      };
      return q;
    },
  };
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync("src/lib/pricing.ts", "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    {
      exports,
      Error,
      require: (n) =>
        n === "./storefront-settings" ? {getStorefrontSettings:async()=>({shippingFee:26,freeShippingEnabled:true,freeShippingMinimum:200,minimumOrderValue:0,...settingsExtra})} : n === "./storefront-settings-model" ? {shippingFor:(subtotal,s)=>subtotal===0||(s.freeShippingEnabled&&subtotal>=s.freeShippingMinimum)?0:s.shippingFee} : n === "./coupon-savings" ? loadSavings() : n === "./supabase/service"
          ? { createAdminClient: () => db }
          : { FREE_SHIP_THRESHOLD: 200, FLAT_SHIPPING: 26 },
    },
  );
  return exports;
}
const lines = [{ slug: "oud", variantId: "v", qty: 1 }];
test("sold-out cart still shows real totals and an actionable stock issue in preview", async () => {
  const r = await pricing(0,{out_of_stock:true}).quoteBag({ lines, previewStock: true });
  assert.equal(r.quote.subtotal, 100);
  assert.equal(r.stockIssues[0].available, 0);
  assert.equal(r.stockIssues[0].slug, "oud");
});
test("same sold-out cart remains blocked at order placement", async () => {
  await assert.rejects(pricing(0,{out_of_stock:true}).quoteBag({ lines }), /Out of stock/);
});
test("legacy inventory counts do not constrain quantity", async () => {
  const r = await pricing(2).quoteBag({
    lines: [{ ...lines[0], qty: 3 }],
    previewStock: true,
  });
  assert.equal(r.quote.subtotal, 300);
  assert.equal(r.stockIssues.length,0);
});
test("in-stock order has no stock issues", async () => {
  const r = await pricing(2).quoteBag({ lines });
  assert.equal(r.stockIssues.length, 0);
});

test("manual out-of-stock and archived options cannot be ordered despite positive inventory",async()=>{
 await assert.rejects(pricing(null,{}, {is_active:false}).quoteBag({lines:[{slug:"oud",qty:1}]}),/Out of stock/);
 for(const engine of [pricing(10,{out_of_stock:true})]){
  const preview=await engine.quoteBag({lines,previewStock:true});assert.equal(preview.stockIssues[0].available,0);
  await assert.rejects(engine.quoteBag({lines}),/Out of stock/);
 }
 for(const previewStock of [true,false]){
  await assert.rejects(pricing(10,{}, {is_active:false}).quoteBag({lines,previewStock}),/Unknown variant/);
  await assert.rejects(pricing(10,{is_active:false}).quoteBag({lines,previewStock}),/Unknown product/);
 }
});
test("legacy lines without variant IDs still validate stock and resolve a real option",async()=>{
 const input={lines:[{slug:"oud",qty:1}]};
 const legacy=await pricing(0).quoteBag(input);assert.equal(legacy.priced[0].variantId,"v");
 const result=await pricing(5).quoteBag(input);assert.equal(result.priced[0].variantId,"v");
});

test("unlimited stock quotes successfully without serializing infinite numbers",async()=>{
 const result=await pricing(null).quoteBag({lines:[{...lines[0],qty:20}]});
 assert.equal(result.stockIssues.length,0);assert.equal(result.quote.subtotal,2000);
 assert.ok(!JSON.stringify(result).includes('Infinity'));
 await assert.rejects(pricing(null,{out_of_stock:true}).quoteBag({lines}),/Out of stock/);
});
test("base products without optional variants are unlimited unless manually stopped",async()=>{
 const input={lines:[{slug:'oud',qty:2}]};
 const result=await pricing(0,{}, {},true).quoteBag(input);
 assert.equal(result.quote.subtotal,200);assert.equal(result.stockIssues.length,0);
 const stopped=pricing(0,{out_of_stock:true},{},true);
 await assert.rejects(stopped.quoteBag(input),/Out of stock/);
 const preview=await stopped.quoteBag({...input,previewStock:true});assert.equal(preview.stockIssues[0].available,0);
 await assert.rejects(pricing(0,{}, {},true).quoteBag({lines}),/Unknown variant/);
});

test("configured shipping fee, free delivery toggle, threshold and minimum come from the backend",async()=>{
 const custom=pricing(0,{}, {},false,{shippingFee:13,freeShippingMinimum:150,minimumOrderValue:75});
 const one=await custom.quoteBag({lines});assert.equal(one.quote.shipping,13);assert.equal(one.quote.minimumOrderValue,75);
 const two=await custom.quoteBag({lines:[{...lines[0],qty:2}]});assert.equal(two.quote.shipping,0);
 const disabled=await pricing(0,{}, {},false,{shippingFee:17,freeShippingEnabled:false}).quoteBag({lines:[{...lines[0],qty:20}]});assert.equal(disabled.quote.shipping,17);assert.equal(disabled.quote.freeShipping,false);
 const always=await pricing(0,{}, {},false,{freeShippingMinimum:0}).quoteBag({lines});assert.equal(always.quote.shipping,0);
});
test("a variant can never price a different product",async()=>{await assert.rejects(pricing(0,{}, {product_id:"other"}).quoteBag({lines}),/Unknown variant|no longer belongs/);});
