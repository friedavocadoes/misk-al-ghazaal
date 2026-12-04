const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),vm=require('node:vm');
function load(file,globals={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,FormData,...globals});return exports;}
const metadata=load('src/lib/product-metadata.ts');
test('concentration aliases use full labels and custom concentrations remain plain bounded text',()=>{
 assert.equal(metadata.normalizeConcentration(' edp '),'Eau de Parfum');assert.equal(metadata.normalizeConcentration('EDT'),'Eau de Toilette');
 assert.equal(metadata.normalizeConcentration('  Pure   Attar '),'Pure Attar');
 assert.equal(metadata.normalizeConcentration('constructor'),'constructor');
 for(const value of ['<script>', 'x'.repeat(81),'bad\x00'])assert.throws(()=>metadata.normalizeConcentration(value));
});
test('quantity and audience validation preserve grams without interpreting them as millilitres',()=>{
 const form=new FormData();form.set('quantity_value','100');form.set('quantity_unit','gm');
 assert.equal(metadata.readProductQuantity(form).unit,'gm');assert.equal(metadata.variantSize({quantityValue:100,quantityUnit:'gm'}),'100gm');assert.equal(metadata.variantSize({capacityMl:50}),'50ml');
 for(const bad of ['0','-1','Infinity','100001']){form.set('quantity_value',bad);assert.throws(()=>metadata.readProductQuantity(form));}
 assert.throws(()=>metadata.readProductGender('admin'));assert.equal(metadata.readProductGender('female'),'female');
 assert.equal(metadata.productGender({gender:'unisex',categorySlugs:['for-him']}),'unisex');
});
test('sample identity ignores line order but detects quantity, variant and price changes; money is cent accurate',()=>{
 const {sampleAllowance,sampleBasketKey}=load('src/lib/sample-tiers.ts');
 assert.equal(sampleAllowance([{min_subtotal:100,allowance:1}],99.9).remaining,.1);
 const a={productSlug:'a',qty:1},b={productSlug:'b',variantId:'b1',qty:2};
 assert.equal(sampleBasketKey([a,b],200),sampleBasketKey([b,a],200));
 assert.notEqual(sampleBasketKey([a,b],200),sampleBasketKey([{...a,qty:2},b],200));
 assert.notEqual(sampleBasketKey([a],200),sampleBasketKey([a],201));
});
test('cart guard postpones mutation until confirmation and unregisters without affecting replacement guards',()=>{
 const api=load('src/lib/cart-change-guard.ts');let commits=0,resume;
 const stop=api.registerCartChangeGuard((next,commit)=>{assert.equal(next.length,0);resume=commit;});
 api.guardedCartChange([],()=>commits++);assert.equal(commits,0);resume();assert.equal(commits,1);
 const stopNew=api.registerCartChangeGuard((_,commit)=>commit());stop();api.guardedCartChange([],()=>commits++);assert.equal(commits,2);stopNew();api.guardedCartChange([],()=>commits++);assert.equal(commits,3);
});
test('metadata migration is repeatable, preserves legacy options and protects saved concentrations',{skip:!process.env.ANALYTICS_PGLITE_MODULE},async()=>{
 const {PGlite}=require(process.env.ANALYTICS_PGLITE_MODULE);const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create schema auth;create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to anon,authenticated;
  create table profiles(id uuid primary key,role text);grant select on profiles to authenticated;
  create table products(id int primary key);create table variants(id int primary key,product_id int,title text,capacity_ml numeric,concentration text);
  insert into products values(1);insert into variants values(1,1,'EDP 50ml',50,'Eau de Parfum'),(2,1,'100 gm',null,null);`);
  const sql=fs.readFileSync('supabase/migration_product_metadata_20261204.sql','utf8');await db.exec(sql);await db.exec(sql);
  const rows=(await db.query('select quantity_value::float,quantity_unit,capacity_ml::float from variants order by id')).rows;
  assert.deepEqual(rows,[{quantity_value:50,quantity_unit:'ml',capacity_ml:50},{quantity_value:100,quantity_unit:'gm',capacity_ml:null}]);
  await db.exec("set role anon");assert.equal((await db.query('select count(*)::int n from product_concentrations')).rows[0].n,5);await assert.rejects(db.exec("insert into product_concentrations values('Forbidden')"));await db.exec('reset role');
  const id='10000000-0000-4000-8000-000000000001';await db.query("insert into profiles values($1,'customer')",[id]);await db.exec(`set role authenticated;set request.jwt.claim.sub='${id}'`);await assert.rejects(db.exec("insert into product_concentrations values('Forbidden')"));await db.exec('reset role');await db.exec("update profiles set role='super_admin'");await db.exec('set role authenticated');await db.exec("insert into product_concentrations values('Pure Attar')");await db.exec('reset role');
  await db.exec("update variants set concentration='Pure Attar' where id=1");assert.equal((await db.query('select concentration from variants where id=1')).rows[0].concentration,'Pure Attar');
 }finally{await db.close();}
});
