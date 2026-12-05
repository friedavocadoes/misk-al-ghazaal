const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),vm=require('node:vm');
function load(file,imports={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:n=>imports[n]??require(n),Request,Response});return exports;}
const options=load('src/lib/checkout-delivery-options.ts'),phone=load('src/lib/whatsapp-shared.ts'),validation=load('src/lib/checkout-validation.ts',{'./whatsapp-shared':phone});
test('checkout names accept international letters/punctuation, email accepts digits, missing/invalid contact is rejected',()=>{
 for(const name of ['Gautham M','أحمد محمد',"Anne-Marie O’Neill",'José'])assert.equal(validation.validCustomerName(name),true,name);
 for(const name of ['Guest 42','أحمد ٣','<Buyer>',''])assert.equal(validation.validCustomerName(name),false,name);
 assert.equal(validation.validCheckoutEmail('buyer42+gift@example.co.uk'),true);assert.equal(validation.validCheckoutEmail('buyer example.com'),false);
 assert.equal(validation.contactIssues({name:'Buyer',email:'',phone:'+971501234567'}).email,'required');assert.equal(validation.contactIssues({name:'Buyer',email:'buyer@test.invalid',phone:'123'}).phone,'phone');
});
test('delivery options are admin editable, bounded and snapshotted; gift data cannot override price rules',()=>{
 const windows=options.parseDeliveryWindowLines('morning | Morning | صباحاً\nevening | Evening | مساءً');assert.equal(windows.length,2);
 for(const line of ['morning | M | م\nmorning | duplicate | م','bad ID | Label | ا','missing'])assert.throws(()=>options.parseDeliveryWindowLines(line));
 assert.equal(options.parseDeliveryWindowLines('').length,0);
 const prefs=options.readCheckoutPreferences({delivery_time_window:'morning',delivery_time_label:'tampered',is_gift:true,gift_message:' Happy birthday ',gift_hide_prices:true,gift_wrap_fee:999},windows,true);
 assert.equal(prefs.delivery_time_label,'Morning');assert.equal(prefs.gift_message,'Happy birthday');assert.equal(prefs.gift_hide_prices,true);assert.equal('gift_wrap_fee' in prefs,false);
 assert.throws(()=>options.readCheckoutPreferences({delivery_time_window:'unknown'},windows,true));assert.throws(()=>options.readCheckoutPreferences({is_gift:true},windows,false));assert.throws(()=>options.readCheckoutPreferences({is_gift:true,gift_message:'x'.repeat(241)},windows,true));
 assert.equal(options.readCheckoutPreferences({is_gift:false,gift_message:'stale',gift_hide_prices:true},windows,true).gift_message,null);
});
test('flat numbers are retained in address books and distinguish otherwise identical addresses',()=>{
 const saved=load('src/lib/saved-address.ts');const base={line:'Example Street',building:'Palm Residence',flat:'201',countryCode:'AE',state:'Dubai',city:'Dubai',postcode:'00000',label:'home'};
 const a=saved.normalizeAddress(base),b=saved.normalizeAddress({...base,flat:'202'});assert.equal(a.flat,'201');assert.notEqual(saved.addressKey(a),saved.addressKey(b));assert.ok(saved.addressSummary(a).includes('201'));assert.ok(!saved.addressSummary(a).includes('00000'));
});
test('checkout rejects invalid contact before any order/database mutation',async()=>{
 let reads=0;
 const route=load('src/app/api/checkout/route.ts',{
  '@/lib/private-access':{},'@/lib/checkout-validation':validation,'@/lib/checkout-delivery-options':options,'@/lib/storefront-settings':{},
  '@/lib/checkout-terms':{CHECKOUT_TERMS_VERSION:'fixture'},'@/lib/telegram':{},'@/lib/whatsapp-shared':phone,'@/lib/order-access':{},'@/lib/checkout-effects':{},'@/lib/checkout-tap':{},'@/lib/checkout-payment':{isTapMethod:()=>false},'@/lib/tap':{},'@/lib/analytics/server':{},'next/server':{NextResponse:Response},'@/lib/supabase/server':{},'@/lib/supabase/service':{createAdminClient:()=>{reads++;throw Error('Unexpected database access');}},'@/lib/pricing':{},
 });
 for(const patch of [{customer_name:'Buyer 1'},{email:'invalid'},{email:''},{phone:'123'}]){
  const r=await route.POST(new Request('https://shop.test/api/checkout',{method:'POST',body:JSON.stringify({checkout_terms_version:'fixture',customer_name:'Buyer',email:'buyer@example.test',phone:'+971501234567',address:'Example Street',items:[{slug:'oud',qty:1}],...patch})}));assert.equal(r.status,400);
 }assert.equal(reads,0);
});
test('API checks migration readiness before charging/committing and takes time labels from backend configuration',async()=>{
 let ready=false,committed;
 const q={select(){return q;},eq(){return q;},single:async()=>({data:{id:'ae'},error:null})};
 const db={from:()=>q,rpc:async(name,args)=>name==='checkout_flow_ready'?{data:ready,error:null}:(committed=args.p_order,{data:{id:'fixture',order_no:'FIXTURE'},error:null})};
 const route=load('src/app/api/checkout/route.ts',{
  '@/lib/private-access':{},'@/lib/checkout-validation':validation,'@/lib/checkout-delivery-options':options,
  '@/lib/storefront-settings':{getStorefrontSettings:async()=>({deliveryTimeWindows:options.DEFAULT_DELIVERY_TIME_WINDOWS,features:{checkoutGifts:true}})},
  '@/lib/checkout-terms':{CHECKOUT_TERMS_VERSION:'fixture'},'@/lib/telegram':{},'@/lib/whatsapp-shared':phone,
  '@/lib/order-access':{getOrderAccessPath:async()=>null},'@/lib/checkout-effects':{saveCheckoutCustomer:async()=>{}},'@/lib/checkout-tap':{},'@/lib/checkout-payment':{isTapMethod:()=>false},'@/lib/tap':{},'@/lib/analytics/server':{},'next/server':{NextResponse:Response,after:()=>{}},
  '@/lib/supabase/server':{createClient:async()=>({auth:{getUser:async()=>({data:{user:null}})}})},'@/lib/supabase/service':{createAdminClient:()=>db},
  '@/lib/pricing':{quoteBag:async()=>({priced:[{slug:'oud',title:'Oud',qty:1,unit:100}],quote:{subtotal:100,total:100,shipping:0,discount:0}})},
 });
 const request=()=>new Request('https://shop.test/api/checkout',{method:'POST',body:JSON.stringify({checkout_terms_version:'fixture',customer_name:'Buyer',email:'buyer@example.test',phone:'+971501234567',address:'Street, Building, 204',address_line:'Street',address_building:'Building',address_flat:'204',country_code:'AE',postcode:'00000',city:'Dubai',state:'Dubai',emirate:'Dubai',items:[{slug:'oud',qty:1}],delivery_time_window:'morning',delivery_time_label:'Untrusted label',is_gift:true,gift_message:'Happy birthday',gift_hide_prices:true})});
 assert.equal((await route.POST(request())).status,503);assert.equal(committed,undefined);
 ready=true;const response=await route.POST(request());assert.equal(response.status,200,JSON.stringify(await response.json()));assert.equal(committed.address_flat,'204');assert.equal(committed.delivery_time_label,options.DEFAULT_DELIVERY_TIME_WINDOWS[1].label);assert.equal(committed.gift_message,'Happy birthday');assert.equal(committed.postcode,'');
});
test('actual SQL: COD and captured online orders atomically preserve structured address, time and gift preferences',{skip:!process.env.ANALYTICS_PGLITE_MODULE},async()=>{
 const {PGlite}=require(process.env.ANALYTICS_PGLITE_MODULE);const db=new PGlite();const id=n=>`${String(n).padStart(8,'0')}-1111-4111-8111-111111111111`;
 try{
  const tap=fs.readFileSync('tests/tap-checkout.test.cjs','utf8'),setup=tap.slice(tap.indexOf('test("actual SQL: stock and coupon holds'));await db.exec(/await db\.exec\(`([\s\S]*?)`\);/.exec(setup)[1]);
  await db.exec(`create schema auth;create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to anon,authenticated;create function public.is_super_admin(p uuid) returns boolean language sql stable security definer set search_path=public as $$select exists(select 1 from profiles where id=p and role='super_admin')$$;`);
  await db.exec(fs.readFileSync('supabase/migration_tap_checkout.sql','utf8'));await db.exec(fs.readFileSync('supabase/migration_storefront_redesign.sql','utf8'));const migration=fs.readFileSync('supabase/migration_checkout_steps_20261205.sql','utf8');await db.exec(migration);await db.exec(migration);
  await db.query("insert into products(id,slug,price) values($1,'oud',100)",[id(1)]);await db.query('insert into variants(id,product_id,price,stock) values($1,$2,100,null)',[id(2),id(1)]);
  const order={customer_name:'Gift Buyer',phone:'+971501234567',email:'buyer@example.test',address:'Street, Palm Residence, 201',address_line:'Street',address_building:'Palm Residence',address_flat:'201',city:'Dubai',emirate:'Dubai',state_name:'Dubai',country_code:'AE',postcode:'',subtotal:100,shipping:26,total:126,payment_method:'cod',sample_ids:[],is_gift:true,gift_message:'Happy birthday',gift_hide_prices:true,delivery_time_window:'morning',delivery_time_label:'Morning',delivery_time_label_ar:'صباحاً'};
  const lines=[{slug:'oud',variantId:id(2),title:'Oud',qty:1,unit:100}];
  await db.query('select storefront_checkout_commit($1,$2)',[JSON.stringify(order),JSON.stringify(lines)]);
  await db.query("select tap_checkout_begin($1,'proof','card','1',false,'https://shop.test','en',$2,$3,'{}')",[id(3),JSON.stringify({...order,payment_method:'card'}),JSON.stringify(lines)]);await db.query("select tap_checkout_update($1,'chg_fixture','paid')",[id(3)]);
  const rows=(await db.query('select address_line,address_building,address_flat,delivery_time_window,delivery_time_label,is_gift,gift_message,gift_hide_prices,total from orders')).rows;assert.equal(rows.length,2);
  for(const row of rows){assert.equal(row.address_flat,'201');assert.equal(row.address_building,'Palm Residence');assert.equal(row.delivery_time_label,'Morning');assert.equal(row.gift_message,'Happy birthday');assert.equal(row.gift_hide_prices,true);assert.equal(Number(row.total),126);}
  assert.equal((await db.query('select checkout_flow_ready() ready')).rows[0].ready,true);
  await db.exec('set role anon');await assert.rejects(db.query('select storefront_checkout_commit($1,$2)',[JSON.stringify(order),JSON.stringify(lines)]));await assert.rejects(db.query('select checkout_flow_ready()'));await db.exec('reset role');
 }finally{await db.close();}
});
