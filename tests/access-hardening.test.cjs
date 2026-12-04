const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file,mocks={},globals={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:n=>n in mocks?mocks[n]:require(n),URL,Request,Response,console,...globals});return exports;}
test('analytics cookie refresh is bounded, follows consent and detects session clearing',()=>{
 const id='10000000-0000-4000-8000-000000000001';let now=0,choice='allow',writes=0;
 const jar=new Map([['_as_id',id],['_av_id',id],['_utm_first','first'],['_utm_last','last']]);
 const document={get cookie(){return [...jar].map(([k,v])=>`${k}=${v}`).join('; ')},set cookie(value){writes++;const [pair]=value.split(';');const at=pair.indexOf('=');jar.set(pair.slice(0,at),pair.slice(at+1))}};
 const shared=load('src/lib/analytics/shared.ts');
 const client=load('src/lib/analytics/client.ts',{'./shared':shared,'./consent-client':{browserPrivacyChoice:()=>choice},'./survey-memory':{},'./product-engagement':load('src/lib/analytics/product-engagement.ts')},{document,Date:{now:()=>now},location:{protocol:'https:'},crypto:require('node:crypto').webcrypto});
 assert.equal(client.ensureAnalyticsIdentity(),id);assert.equal(writes,1);
 assert.equal(client.ensureAnalyticsIdentity(),id);assert.equal(writes,1);
 now=60001;assert.equal(client.ensureAnalyticsIdentity(),id);assert.equal(writes,2);
 choice='essential';assert.equal(client.ensureAnalyticsIdentity(),'');assert.equal(writes,2);
 choice='allow';jar.delete('_as_id');assert.notEqual(client.ensureAnalyticsIdentity(),id);assert.equal(writes,3);
});
test('JSON-LD cannot close its script element through stored product or SEO text',()=>{
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
 const {SeoJsonLd}=load('src/components/blocks/SeoJsonLd.tsx');const name='</script><script>alert(1)</script>';
 const html=renderToStaticMarkup(React.createElement(SeoJsonLd,{blocks:[{name}]}));
 assert.equal((html.match(/<script/g)||[]).length,1);assert.equal((html.match(/<\/script>/g)||[]).length,1);
 assert.equal(JSON.parse(html.replace(/^<script[^>]*>|<\/script>$/g,'')).name,name);
});
function access({user=null,role='customer',email='owner@test',roleError=null}={}){
 let reads=0;const query=result=>{const q={select(){return q},eq(){return q},maybeSingle:async()=>result};return q};
 const api=load('src/lib/private-access.ts',{'server-only':{},react:{cache:f=>f},'@/lib/supabase/server':{createClient:async()=>({auth:{getUser:async()=>({data:{user},error:null})},from:()=>query({data:{role},error:roleError})})},'@/lib/supabase/service':{createAdminClient:()=>({from:()=>{reads++;return query({data:{email},error:null})}})}});
 return {...api,reads:()=>reads};
}
test('private identity fails closed and never trusts an unverified email or metadata role',async()=>{
 assert.equal(await access().privateViewer(),null);
 assert.equal(await access({user:{id:'a',email:'owner@test'},roleError:Error('offline')}).privateViewer(),null);
 const api=access({user:{id:'a',email:'OWNER@test',user_metadata:{role:'super_admin'}}});
 const viewer=await api.privateViewer();assert.equal(viewer.email,null);assert.equal(viewer.superAdmin,false);
 assert.equal(await api.preferenceAccess('a'.repeat(64),viewer),false);assert.equal(api.reads(),0);
 const verified=access({user:{id:'a',email:' OWNER@test ',email_confirmed_at:'today'}});
 assert.equal((await verified.privateViewer()).email,'owner@test');
});
test('preference token is only a locator; exact verified owner or real super admin required',async()=>{
 for(const [email,viewerEmail,superAdmin,expected] of [['owner@test','owner@test',false,true],['other@test','owner@test',false,false],[null,'owner@test',false,false],['other@test',null,true,true]]){
  const api=access({email});assert.equal(await api.preferenceAccess('a'.repeat(64),{id:'a',email:viewerEmail,superAdmin}),expected);
  assert.equal(await api.preferenceAccess('bad',{id:'a',email:viewerEmail,superAdmin}),false);
 }
 const api=access();const viewer={id:'a',email:'owner@test',superAdmin:false};
 assert.equal(api.ownsPrivateOrder(viewer,{user_id:'b',email:'owner@test'}),false);
 assert.equal(api.ownsPrivateOrder(viewer,{user_id:'a',email:'other@test'}),true);
 assert.equal(api.ownsPrivateOrder(viewer,{user_id:null,email:'OWNER@test'}),true);
 assert.equal(api.ownsPrivateOrder({...viewer,email:null},{email:'owner@test'}),false);
});
test('preference write matrix rejects anonymous, unrelated and cross-origin requests without mutation',async()=>{
 for(const mode of ['anonymous','other','owner','super','cross-origin']){
  let writes=0;const token='a'.repeat(64);const identity=access({email:'owner@test'});
  const route=load('src/app/api/preferences/[token]/route.ts',{'@/lib/private-access':{privateViewer:async()=>mode==='anonymous'?null:{id:'u',email:mode==='other'?'other@test':'owner@test',superAdmin:mode==='super'},preferenceAccess:identity.preferenceAccess},'@/lib/leads':{validPreferenceToken:()=>true},'@/lib/supabase/service':{createAdminClient:()=>({rpc:async(name,args)=>{assert.equal(name,'save_owned_communication_preferences');assert.equal(args.p_actor,'u');writes++;return{error:null}}})}});
  const response=await route.POST(new Request('https://shop.test/api/preferences/'+token,{method:'POST',headers:{origin:mode==='cross-origin'?'https://evil.test':'https://shop.test'},body:JSON.stringify({emailPromo:false,waOrders:false,waPromo:false,p_actor:'victim'})}),{params:Promise.resolve({token})});
  assert.equal(response.status,mode==='anonymous'?401:mode==='other'?404:mode==='cross-origin'?403:200,mode);assert.equal(writes,mode==='owner'||mode==='super'?1:0);
 }
});
test('database privileges prevent direct role escalation, private reads and unsafe RPC execution',async t=>{
 if(!process.env.ANALYTICS_PGLITE_MODULE)return t.skip('Set ANALYTICS_PGLITE_MODULE');
 const {PGlite}=require(process.env.ANALYTICS_PGLITE_MODULE),db=new PGlite();
 const owner='10000000-0000-4000-8000-000000000001',other='10000000-0000-4000-8000-000000000002';
 try{
  await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;
   grant usage on schema public,auth to anon,authenticated,service_role;
   create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
   insert into auth.users values('${owner}','owner@test',now()),('${other}','other@test',now());
   create table profiles(id uuid primary key,email text not null,role text,full_name text,phone text,referral_uses integer default 0,promo_opt_in boolean,order_updates_opt_in boolean);
   insert into profiles(id,email,role) values('${owner}','forged@test','customer'),('${other}','other@test','customer');
   alter table profiles enable row level security;grant all on profiles to anon,authenticated,service_role;
   create policy "users read own profile" on profiles for select using(true);
   create policy "users update own email" on profiles for update using(auth.uid()=id) with check(auth.uid()=id);
   create function is_super_admin(uuid) returns boolean language sql security definer set search_path='' as $$select exists(select 1 from public.profiles where id=$1 and role='super_admin')$$;
   create function is_staff(uuid) returns boolean language sql security definer set search_path='' as $$select public.is_super_admin($1)$$;
   create function unsafe_customer_export() returns text language sql security definer as $$select 'private customer details'::text$$;
   create table whatsapp_accounts(user_id uuid primary key,phone text);
   create table whatsapp_contacts(phone text primary key,orders_opt_in boolean,marketing_opt_in boolean,stopped_at timestamptz);
   create function whatsapp_consent(text,boolean,boolean,text) returns void language sql set search_path=public as $$insert into whatsapp_contacts values($1,$2,$3,null) on conflict(phone) do update set orders_opt_in=$2,marketing_opt_in=$3$$;
   create table customer_leads(email text,preference_token text,marketing_email boolean,unsubscribed_at timestamptz,updated_at timestamptz,phone text);grant all on customer_leads to anon,authenticated;
   insert into customer_leads(email,preference_token,marketing_email,phone) values('owner@test','${'a'.repeat(64)}',true,'+971501234567'),('other@test','${'b'.repeat(64)}',true,'+971501234567');
   create view admin_lead_channels as select * from customer_leads;grant select on admin_lead_channels to public;
   create table products(id integer primary key,is_active boolean,deleted_at timestamptz);
   create table variants(id integer,product_id integer,is_active boolean);
   create table product_collections(product_id integer);
   create table collections(deleted_at timestamptz);create table articles(deleted_at timestamptz);create table notes(is_active boolean);
   create table reviews(user_id uuid,approved boolean);
   alter table products enable row level security;alter table variants enable row level security;alter table product_collections enable row level security;
   grant select on products,variants,product_collections to anon,authenticated;grant all on reviews to authenticated;
   create policy "public read products" on products for select using(true);
   create policy "public read variants" on variants for select using(true);
   insert into products values(1,true,null),(2,false,null),(3,true,now());
   insert into variants values(1,1,true),(2,2,true),(3,1,false);
  `);
  const sql=fs.readFileSync('supabase/migration_access_hardening_20261204.sql','utf8');await db.exec(sql);await db.exec(sql);
  assert.equal((await db.query(`select email from profiles where id='${owner}'`)).rows[0].email,'owner@test');
  await db.exec(`update auth.users set email='changed@test' where id='${owner}'`);
  assert.equal((await db.query(`select email from profiles where id='${owner}'`)).rows[0].email,'changed@test');
  await db.exec(`update auth.users set email='owner@test' where id='${owner}'`);
  await db.exec(`set role authenticated;select set_config('request.jwt.claim.sub','${owner}',false)`);
  assert.equal((await db.query('select count(*)::int as n from profiles')).rows[0].n,1);
  await db.exec(`update profiles set full_name='Allowed' where id='${owner}'`);
  for(const patch of ["role='super_admin'","email='other@test'","referral_uses=100"]){await assert.rejects(db.exec(`update profiles set ${patch} where id='${owner}'`),/permission denied|Protected profile/)}
  await assert.rejects(db.exec('select unsafe_customer_export()'),/permission denied/);
  await assert.rejects(db.exec('update reviews set approved=true'),/permission denied/);
  await assert.rejects(db.exec(`select claim_browser_orders('${owner}',array['${'a'.repeat(64)}'])`),/permission denied/);
  await assert.rejects(db.exec(`select save_owned_communication_preferences('${owner}','${'a'.repeat(64)}',false,false,false)`),/permission denied/);
  await db.exec('reset role;set role anon');
  for(const table of ['profiles','customer_leads','admin_lead_channels'])await assert.rejects(db.exec('select * from '+table),/permission denied/);
  assert.deepEqual((await db.query('select id from products')).rows.map(r=>r.id),[1]);
  assert.deepEqual((await db.query('select id from variants')).rows.map(r=>r.id),[1]);
  await assert.rejects(db.exec('select unsafe_customer_export()'),/permission denied/);
  await db.exec('reset role;set role service_role');assert.equal((await db.query('select unsafe_customer_export() as value')).rows[0].value,'private customer details');
  await db.exec(`reset role;insert into whatsapp_contacts(phone) values('+971501234567')`);
  await assert.rejects(db.exec(`select whatsapp_save_preferences('${owner}','+971501234567',true,true)`),/requires owner verification/);
  await db.exec(`select whatsapp_save_preferences('${owner}','+971509876543',true,false)`);
  await assert.rejects(db.exec(`select whatsapp_save_preferences('${other}','+971509876543',false,false)`),/another account/);
  await db.exec(`update whatsapp_contacts set orders_opt_in=true,marketing_opt_in=false where phone='+971501234567';insert into whatsapp_accounts values('${other}','+971501234567')`);
  await db.exec(`select save_owned_communication_preferences('${owner}','${'a'.repeat(64)}',false,false,true)`);
  const contacts=(await db.query('select * from whatsapp_contacts order by phone')).rows;
  assert.equal(contacts[0].phone,'+971501234567');assert.equal(contacts[0].orders_opt_in,true);assert.equal(contacts[0].marketing_opt_in,false);
  assert.equal(contacts[1].phone,'+971509876543');assert.equal(contacts[1].orders_opt_in,false);assert.equal(contacts[1].marketing_opt_in,true);
  await assert.rejects(db.exec(`select save_owned_communication_preferences('${owner}','${'b'.repeat(64)}',false,false,false)`),/Forbidden/);
  assert.equal((await db.query("select marketing_email from customer_leads where email='other@test'")).rows[0].marketing_email,true);
 }finally{await db.close()}
});
