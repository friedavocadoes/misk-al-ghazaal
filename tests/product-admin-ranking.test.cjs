const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),vm=require('node:vm');
function load(file,imports={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:n=>imports[n]??require(n),Request,Response});return exports;}
const ranking=load('src/lib/product-ranking.ts'),engagement=load('src/lib/analytics/product-engagement.ts');
test('admin ranking matches storefront weights, demand sort is independent of manual/bestseller priority',()=>{
 const rows=[{slug:'new',title:'New',created_at:'2026-12-04'},{slug:'demand',title:'Demand',demand_score:10},{slug:'pin',title:'Pinned',is_best_seller:true},{slug:'manual',title:'Manual',sort:-6000}];
 assert.equal(ranking.sortAdminProducts(rows,'rank').map(p=>p.slug).join(','),'manual,pin,demand,new');
 assert.equal(ranking.sortAdminProducts(rows,'demand')[0].slug,'demand');assert.equal(rows[0].slug,'new','sorting does not mutate source');
 assert.equal(ranking.productRankWeight({sortRank:2,isBestSeller:true,demandScore:.55,salesCount:3}),-5006.5);
 assert.equal(ranking.sortAdminProducts([{slug:'old',title:'A',created_at:'2026-01-01'},{slug:'new',title:'Z',created_at:'2026-12-01'}],'rank')[0].slug,'new');
});
test('product reading seconds follow the current route and never inherit time from the previous product',()=>{
 engagement.beginProductEngagement('oud','/product/oud',1000);
 assert.equal(engagement.productEngagementHeartbeat('/product/oud',30,6000).product_active_seconds,5);
 assert.equal(engagement.productEngagementHeartbeat('/shop',30,6000).product_id,undefined);
 engagement.beginProductEngagement('rose','/ar/product/rose',10000);
 assert.equal(engagement.productEngagementHeartbeat('/ar/product/rose',30,12000).product_active_seconds,2);
 assert.equal(engagement.productEngagementHeartbeat('/ar/product/rose',300,100000).product_active_seconds,30);
});
test('collector rejects mismatched paths and unbounded/malformed dwell claims',()=>{
 const base={event_type:'heartbeat',page_path:'/ar/originales/oud',product_id:'oud',product_active_seconds:1000};
 assert.equal(engagement.heartbeatProduct(base).seconds,30);
 for(const extra of [{page_path:'/shop'},{product_id:'rose'},{product_active_seconds:NaN},{product_active_seconds:-2},{event_type:'product_view'},{product_active_seconds:'30'}])assert.equal(engagement.heartbeatProduct({...base,...extra}),null);
});
test('heartbeat ingestion stays deferred, respects bot filtering and refreshes even when a visit has reached its cap',async()=>{
 const callbacks=[],calls=[];let refreshed=0,session={id:'session',is_bot:false};
 const route=load('src/app/api/analytics/collect/route.ts',{
  'next/server':{NextResponse:Response,after:fn=>callbacks.push(fn)},
  '@/lib/demand-ranking':{refreshDemandRanking:async()=>{refreshed++;}},
  '@/lib/analytics/server':{sameOrigin:()=>true,readSmallBody:r=>r.json(),analyticsSession:async()=>session},
  '@/lib/analytics/shared':load('src/lib/analytics/shared.ts'),
  '@/lib/analytics/product-engagement':engagement,
  '@/lib/supabase/service':{createAdminClient:()=>({rpc:async(name,args)=>{calls.push([name,args]);return{error:null,data:false};}})},
 });
 const post=body=>route.POST(new Request('https://shop.test/api/analytics/collect',{method:'POST',body:JSON.stringify({event_type:'heartbeat',page_path:'/product/oud',product_id:'oud',product_active_seconds:1000,...body})}));
 assert.equal((await post({})).status,204);assert.equal(calls.length,0);await callbacks.pop()();assert.equal(calls[1][0],'record_product_engagement');assert.equal(calls[1][1].p_seconds,30);assert.equal(refreshed,1);
 calls.length=0;await post({page_path:'/shop'});await callbacks.pop()();assert.equal(calls.length,1);
 session={id:'session',is_bot:true};calls.length=0;await post({});await callbacks.pop()();assert.equal(calls.length,1);assert.equal(refreshed,1);
 session=null;calls.length=0;await post({});await callbacks.pop()();assert.equal(calls.length,0);
});
test('audience belongs to the product save form, never to deletion; every editor navigation anchor exists',()=>{
 const source=fs.readFileSync('src/app/admin/products/[id]/page.tsx','utf8');const ast=ts.createSourceFile('page.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let fields=0;
 function walk(node,forms=[]){
  if(ts.isJsxElement(node)){
   const tag=node.openingElement.tagName.getText(ast);
   if(tag==='form'||tag==='AdminForm')forms=[...forms,node.openingElement.getText(ast)];
   if(tag==='select'&&node.openingElement.getText(ast).includes('name="gender"')){fields++;assert.match(forms.at(-1),/action=\{saveProduct\}/);}
  }
  ts.forEachChild(node,n=>walk(n,forms));
 }walk(ast);assert.equal(fields,1);
 for(const match of source.matchAll(/\["([\w-]+)", "\d\d · /g))assert.ok(source.includes(`id="${match[1]}"`),match[1]);
});
test('actual SQL: reading adds a small capped boost without extra views, and excludes bots/staff',{skip:!process.env.ANALYTICS_PGLITE_MODULE},async()=>{
 const {PGlite}=require(process.env.ANALYTICS_PGLITE_MODULE);const db=new PGlite();
 try{
  const fixture=fs.readFileSync('tests/demand-ranking-sql.test.cjs','utf8');await db.exec(/await db\.exec\(`([\s\S]*?)`\);/.exec(fixture)[1]);
  await db.exec(fs.readFileSync('supabase/migration_analytics.sql','utf8'));await db.exec(fs.readFileSync('supabase/migration_demand_ranking.sql','utf8'));
  const migration=fs.readFileSync('supabase/migration_product_engagement_20261204.sql','utf8');await db.exec(migration);await db.exec(migration);
  await db.exec("insert into products(slug,title) values('oud','Oud')");
  const sid='10000000-0000-4000-8000-000000000001';
  await db.query('select ingest_analytics_event($1,$2)',[JSON.stringify({id:sid,visitor_id:sid}),JSON.stringify({event_type:'product_view',product_id:'oud',page_path:'/product/oud'})]);
  assert.equal((await db.query('select record_product_engagement($1,$2,30) credited',[sid,'oud'])).rows[0].credited,false,'cannot credit unelapsed time');
  await db.exec("update analytics_events set created_at=now()-interval '30 seconds'");
  assert.equal((await db.query('select record_product_engagement($1,$2,30) credited',[sid,'oud'])).rows[0].credited,true);
  assert.equal((await db.query('select record_product_engagement($1,$2,30) credited',[sid,'oud'])).rows[0].credited,false,'rapid replay earns no extra time');
  await db.exec('select refresh_product_demand(true)');assert.equal(Number((await db.query("select demand_score from products where slug='oud'")).rows[0].demand_score),.55);
  await db.exec("update analytics_events set created_at=now()-interval '5 minutes'");for(let i=0;i<20;i++)await db.query('select record_product_engagement($1,$2,100000)',[sid,'oud']);
  await db.exec('select refresh_product_demand(true)');assert.equal(Number((await db.query("select demand_score from products where slug='oud'")).rows[0].demand_score),.8);
  assert.equal(Number((await db.query('select count(*) n from analytics_events')).rows[0].n),1,'heartbeats do not inflate product view counts');
  await db.exec("update analytics_sessions set is_bot=true");assert.equal((await db.query('select record_product_engagement($1,$2,30) credited',[sid,'oud'])).rows[0].credited,false);await db.exec('select refresh_product_demand(true)');assert.equal(Number((await db.query('select demand_score from products')).rows[0].demand_score),0);
  await db.exec('set role anon');await assert.rejects(db.query('select record_product_engagement($1,$2,30)',[sid,'oud']));await db.exec('reset role');
 }finally{await db.close();}
});
