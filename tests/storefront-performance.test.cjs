const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file,imports){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:name=>{if(name in imports)return imports[name];throw Error('Unexpected dependency '+name);}});return exports;}
function dataCache(){const registered=[];return {registered,unstable_cache(fn,key,options){let pending;const wrap=(...args)=>pending??=(Promise.resolve().then(()=>fn(...args)).catch(e=>{pending=undefined;throw e;}));registered.push({tags:options.tags,expire:()=>pending=undefined});return wrap;},revalidatePath(){},revalidateTag(tag){for(const entry of registered)if(entry.tags.includes(tag))entry.expire();}};}
test('public catalog joins execute concurrently, reuse the snapshot and invalidate after an edit',async()=>{
 const cache=dataCache();let productReads=0,title='Before edit',pending=[];
 const product={id:'product-1',slug:'oud',title,description_html:'',lineup_id:'lineup-1',price:100,images:[],is_active:true};
 const client={from(table){const q={select(){return q},is(){return q},in(){return q},order(){return q},then(resolve,reject){if(table==='products'){productReads++;return Promise.resolve({data:[{...product,title}],error:null}).then(resolve,reject);}
  return new Promise(done=>{pending.push(()=>done({data:[],error:null}));if(pending.length===4){const batch=pending;pending=[];batch.forEach(f=>f());}}).then(resolve,reject);}};return q;}};
 const store=load('src/lib/store.ts',{'react':{cache:f=>f},'next/cache':cache,'./supabase/public':{createPublicClient:()=>client},'./supabase/keys':{isSupabaseConfigured:()=>true},'./search-index':{},'./product-ranking':load('src/lib/product-ranking.ts',{}),'./product-options':{productAvailable:p=>!p.outOfStock},'@/lib/banner-config':{BANNER_PLACEMENTS:[]}});
 const rows=await Promise.race([store.getProducts(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Relations waited serially')),500))]);
 assert.equal(rows[0].title,'Before edit');assert.equal((await store.getProductBySlug('oud')).title,'Before edit');assert.equal(productReads,1);
 title='After edit';cache.revalidateTag('catalog-search');assert.equal((await store.getProductBySlug('oud')).title,'After edit');assert.equal(productReads,2);
});
test('anonymous chrome is reused and admin navigation invalidation expires it',async()=>{
 const cache=dataCache();let reads=0;const getProducts=async()=>{reads++;return [{slug:'oud'}]};
 const boot=load('src/lib/storefront-bootstrap.ts',{'server-only':{},'next/cache':cache,'./store':{getNavigationBanners:async()=>[],getProducts,getLineups:async()=>[],getCollections:async()=>[]},'./storefront-settings':{getStorefrontSettings:async()=>({shippingFee:26})}});
 await boot.getStorefrontBootstrap();await boot.getStorefrontBootstrap();assert.equal(reads,1);
 const invalidation=load('src/lib/revalidate.ts',{'next/cache':cache,'@/lib/product-path':{ORIGINALES_ENABLED:true}});invalidation.revalidateNavigation();await boot.getStorefrontBootstrap();assert.equal(reads,2);
});
