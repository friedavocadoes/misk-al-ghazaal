/* Isolated editor presentation: render the actual server page with fake data and no admin login/writes. */
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const {chromium}=require(process.env.REDESIGN_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.REDESIGN_QA_URL||'http://localhost:3000';
const p={id:'fixture',slug:'the-legend',title:'The Legend',price:100,gender:'unisex',images:[],is_active:true,pdp_content:{},bestseller_mode:'auto'};
const data={products:p,variants:[{id:'v',title:'Eau de Parfum · 100 ml',price:100,is_active:true}],lineups:[{id:'maison',title:'Maison collection'}],rituals:[],notes:[],product_notes:[],collections:[],product_collections:[],product_concentrations:[{name:'Eau de Parfum'}],page_seo:null};
function client(){return{from(table){const result={data:data[table],error:null};const q={select:()=>q,eq:()=>q,is:()=>q,order:()=>q,single:async()=>result,maybeSingle:async()=>result,then:(a,b)=>Promise.resolve(result).then(a,b)};return q;}};}
const Empty=()=>null,Stub=()=>React.createElement('p',null,'Existing editor controls');
const mocks={
 'next/link':({children,...props})=>React.createElement('a',props,children),'next/navigation':{redirect:()=>{throw Error('Unexpected redirect')}},
 '@/lib/admin-auth':{getAdminSession:async()=>({role:'super_admin',email:'fixture@example.test'})},'@/lib/supabase/server':{createClient:async()=>client()},
 '@/components/admin/admin-nav':{AdminNav:Empty},'@/components/admin/admin-form':{AdminForm:({action,success,children,...props})=>React.createElement('form',{...props,'data-save-action':action?.name},children),SaveButton:({children,...props})=>React.createElement('button',{...props,className:'rounded bg-ink px-4 py-2.5 text-sm text-white',type:'button'},children),ActionButton:({children,danger,...props})=>React.createElement('button',{...props,type:'button'},children)},
 '@/components/admin/bestseller-control':{BestsellerControl:()=>React.createElement('label',null,'Bestseller policy ',React.createElement('select',{name:'bestseller_mode',defaultValue:'auto'},React.createElement('option',{value:'auto'},'Automatic')))},
 '@/components/admin/product-variants-editor':{ProductVariantsEditor:Stub},'@/components/admin/product-notes-field':{ProductNotesField:Stub},
 '@/components/admin/product-images-editor':{ProductImagesEditor:Stub},'@/components/admin/notes-artwork-field':{NotesArtworkField:Stub},'@/components/admin/seo-fields':{SeoFields:Stub},
};
function loadPage(){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/app/admin/products/[id]/page.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,{exports,require:n=>mocks[n]??(n.startsWith('@/')||n==='../option-actions'?{}:require(n))});return exports.default;}
async function main(){const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}});const login=await(await page.request.get(base+'/admin/login')).text();
 const styles=[...login.matchAll(/<link[^>]+href="([^"]+\.css(?:\?[^"]*)?)"[^>]*>/g)].map(m=>`<link rel="stylesheet" href="${m[1]}">`).join('');assert.ok(styles,'Admin stylesheet links');
 const html=renderToStaticMarkup(await loadPage()({params:Promise.resolve({id:'fixture'})}));
 await page.route('**/admin/products/fixture',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:`<!doctype html><html><head><meta charset="utf-8">${styles}</head><body><div class="admin">${html}</div></body></html>`}));
 await page.route('**/api/**',route=>route.abort());await page.goto(base+'/admin/products/fixture',{waitUntil:'networkidle'});
 assert.equal(await page.locator('select[name=gender]').evaluate(e=>e.form.dataset.saveAction),'saveProduct');
 await page.locator('select[name=gender]').selectOption('female');assert.equal(await page.locator('select[name=gender]').inputValue(),'female');
 assert.equal(await page.locator('.product-editor-advanced[open]').count(),0);assert.ok(await page.locator('.product-editor-save').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight),'Save stays in view');
 await page.screenshot({path:process.env.TEMP+'/gazaal-product-admin-desktop.png'});
 for(const width of [390,320]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`Editor overflow at ${width}`);assert.ok(await page.getByRole('navigation',{name:'Sections'}).isVisible());}
 await page.screenshot({path:process.env.TEMP+'/gazaal-product-admin-mobile.png'});
 console.log('Passed: isolated product editor, audience form ownership, standard desktop/mobile sections and collapsed advanced settings. No backend writes.');
}finally{await browser.close();}}
main().catch(e=>{console.error(e);process.exitCode=1;});
