const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file,mocks={},globals={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:n=>n in mocks?mocks[n]:require(n),URL,Request,Response,console,...globals});return exports;}
const shared=load('src/lib/order-access-shared.ts'),analytics=load('src/lib/analytics/shared.ts'),contact=load('src/lib/contact-message.ts');
const key='a'.repeat(64);
test('opaque order keys are validated, cookie memory bounded, analytics paths and attribution redact links',()=>{
 for(const value of ['', 'a'.repeat(63),'A'.repeat(64),'../../order','1'])assert.equal(shared.validOrderToken(value),false);
 assert.equal(shared.orderAccessPath(key),'/orders/'+key);assert.throws(()=>shared.orderAccessPath('bad'));
 assert.equal(shared.rememberedOrderTokens(JSON.stringify([...Array.from({length:10},(_,i)=>String(i).repeat(64)),key,key])).length,8);assert.equal(shared.rememberedOrderTokens('malformed').length,0);
 for(const locale of ['', '/ar','/en']){assert.equal(analytics.privateOrderPath(locale+'/orders/'+key),true);assert.equal(analytics.safePath(locale+'/orders/'+key),'/orders/[private]');assert.equal(Object.keys(analytics.attributionFromUrl(new URL('https://shop.test'+locale+'/orders/'+key+'?utm_source=email'),'' )).length,0)}assert.equal(analytics.privateOrderPath('/account/orders'),false);
});
test('contact validator strips unknown fields and validates every enquiry type',()=>{
 const base={topic:'meeting',name:' Samira ',email:'USER@EXAMPLE.TEST',message:' A project ',category:'Perfume',unexpected:'drop'};
 const result=contact.contactMessage(base);assert.equal(result.email,'user@example.test');assert.equal(result.name,'Samira');assert.equal('unexpected' in result,false);
 for(const patch of [{topic:'unknown'},{email:'bad'},{message:''},{message:'x'.repeat(5001)},{category:''},{topic:'review',product:'oud',rating:7},{topic:'complaint',complaintType:''}])assert.throws(()=>contact.contactMessage({...base,...patch}));
 assert.equal(contact.contactMessage({...base,topic:'review',product:'oud',rating:5}).rating,5);
});
test('guest claims protect owners, verified identity, staff previews, cancellations; contact submissions throttle atomically',async t=>{
 if(!process.env.ANALYTICS_PGLITE_MODULE)return t.skip('Set ANALYTICS_PGLITE_MODULE');const {PGlite}=require(process.env.ANALYTICS_PGLITE_MODULE),db=new PGlite();
 const customer='10000000-0000-4000-8000-000000000001',other='10000000-0000-4000-8000-000000000002',staff='10000000-0000-4000-8000-000000000003',unverified='10000000-0000-4000-8000-000000000004',order='20000000-0000-4000-8000-000000000001';
 try{
 await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;
 create function gen_random_bytes(int) returns bytea language sql as $$select decode(repeat(replace(gen_random_uuid()::text,'-',''),2),'hex')$$;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
 create table profiles(id uuid primary key,role text);
 create table orders(id uuid primary key,user_id uuid,email text,status text default 'new',deleted_at timestamptz);
 insert into auth.users values('${customer}','customer@test',now()),('${other}','other@test',now()),('${staff}','staff@test',now()),('${unverified}','customer@test',null);
 insert into profiles values('${customer}','customer'),('${other}','customer'),('${staff}','super_admin'),('${unverified}','customer');
 insert into orders(id,email) values('${order}','CUSTOMER@test');`);
 await db.exec(fs.readFileSync('supabase/migration_guest_order_links.sql','utf8'));
 const token=(await db.query('select token from order_access_links')).rows[0].token;assert.match(token,/^[a-f0-9]{64}$/);
 await db.exec(fs.readFileSync('supabase/migration_guest_order_links.sql','utf8'));assert.equal((await db.query('select token from order_access_links')).rows[0].token,token);
 await db.exec(`update orders set status='cancelled' where id='${order}'`);assert.equal((await db.query('select count(*)::int as n from order_access_links where token=$1',[token])).rows[0].n,1);
 assert.equal((await db.query('select claim_browser_orders($1,$2) as n',[staff,[token]])).rows[0].n,0);assert.equal((await db.query('select claim_verified_email_orders($1) as n',[unverified])).rows[0].n,0);
 assert.equal((await db.query('select claim_browser_orders($1,$2) as n',[customer,[token]])).rows[0].n,1);assert.equal((await db.query('select claim_browser_orders($1,$2) as n',[other,[token]])).rows[0].n,0);
 assert.equal((await db.query('select user_id from orders where id=$1',[order])).rows[0].user_id,customer);
 const binned='20000000-0000-4000-8000-000000000002';await db.exec(`insert into orders(id,email,deleted_at) values('${binned}','other@test',now())`);assert.equal((await db.query('select claim_verified_email_orders($1) as n',[other])).rows[0].n,0);
 await db.exec(fs.readFileSync('supabase/migration_contact_inbox.sql','utf8'));
 const message={topic:'meeting',email:'client@test',name:'Client',category:'Perfume',message:'A project'};
 for(let i=0;i<3;i++)assert.match((await db.query('select submit_contact_message($1,$2) as ref',[customer,message])).rows[0].ref,/^MG-[A-F0-9]+$/);
 await assert.rejects(db.query('select submit_contact_message($1,$2)',[other,message]),/Please wait/);
 await db.exec('set role authenticated');await assert.rejects(db.query('select * from order_access_links'),/permission denied/);await assert.rejects(db.query('select claim_browser_orders($1,$2)',[customer,[token]]),/permission denied/);await assert.rejects(db.query('select * from contact_messages'),/permission denied/);
 }finally{await db.close()}
});

test('order access requires verified ownership or super admin and never claims by cookie',async()=>{
 for(const mode of ['guest','owner','staff','other','binned','cross-site']){
  let lookups=0;const viewer=mode==='guest'?null:{id:'owner',email:'owner@test',superAdmin:mode==='staff'};
  const db={from:table=>{lookups++;const q={select(){return q},eq(){return q},single:async()=>read(),maybeSingle:async()=>read()};function read(){return{error:null,data:table==='order_access_links'?{order_id:'order'}:{user_id:mode==='other'?'other':'owner',deleted_at:mode==='binned'?'today':null}}}return q}};
  const actual=load('src/lib/private-access.ts',{'server-only':{},react:{cache:f=>f},'@/lib/supabase/server':{},'@/lib/supabase/service':{}});
  const endpoint=load('src/app/api/orders/access/route.ts',{'next/server':require('next/server'),'@/lib/supabase/service':{createAdminClient:()=>db},'@/lib/private-access':{privateViewer:async()=>viewer,ownsPrivateOrder:actual.ownsPrivateOrder},'@/lib/order-access-shared':shared});
  const response=await endpoint.POST(new Request('https://shop.test/api/orders/access',{method:'POST',headers:{origin:mode==='cross-site'?'https://other.test':'https://shop.test','Content-Type':'application/json'},body:JSON.stringify({token:key})}));
  assert.equal(response.status,mode==='guest'?401:mode==='cross-site'?403:mode==='other'?404:mode==='binned'?410:200,mode);
  if(mode==='guest'||mode==='cross-site')assert.equal(lookups,0);
 }
});

test('order emails carry the private customer link alongside cancellation updates',()=>{
 const mail=load('src/lib/mailer.ts',{nodemailer:{},'./order-tracking':load('src/lib/order-tracking.ts')},{process:{env:{}}});
 const result=mail.buildOrderEmail({orderNo:'MG-1',date:'27 October',status:'cancelled',statusLabel:'Cancelled',customerName:'Customer',origin:'https://shop.test',orderUrl:'https://shop.test/orders/'+key,lines:[],subtotal:100,discount:0,shipping:0,total:100,addressHtml:'Dubai'});
 assert.match(result.bodyHtml,new RegExp('/orders/'+key));assert.match(result.bodyHtml,/verified email/);assert.match(result.subject,/Cancelled/);
});
