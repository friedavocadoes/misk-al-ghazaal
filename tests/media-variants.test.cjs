const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
function load(file,mocks={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,{exports,require:n=>n in mocks?mocks[n]:require(n)});return exports;}
const model=load('src/lib/media-variants-model.ts');
const source='/products/fixture.jpg',variants=[{src:'/media-derived/fixture-480.webp',width:480},{src:'/media-derived/fixture-960.webp',width:960}];
function render(path,src=source){const {default:Image,StorefrontMediaProvider}=load('src/components/ui/storefront-image.tsx',{'next/navigation':{usePathname:()=>path},'@/lib/media-variants-model':model});return renderToStaticMarkup(React.createElement(StorefrontMediaProvider,{manifest:{[source]:variants}},React.createElement(Image,{src,alt:'Perfume',width:600,height:600,priority:true,sizes:'50vw'})));}
test('static picture variants preserve responsive sizes and preload only the selected sources',()=>{
 const html=render('/shop');assert.match(html,/<picture style="display:contents">/);assert.match(html,/<source[^>]+sizes="50vw"/);
 assert.match(html,/fixture-480.webp 480w/);assert.match(html,/fixture-960.webp 960w/);
 const preloads=html.match(/<link[^>]+>/g)||[];assert.equal(preloads.length,1);assert.match(preloads[0],/imageSrcSet|imagesrcset/);assert.doesNotMatch(preloads[0],/fixture.jpg|_next\/image/);
 assert.match(html,/<img[^>]+loading="lazy"/);assert.match(html,/alt="Perfume"/);
});
test('new CMS images and the Originales capsule retain the original image component',()=>{
 for(const path of ['/originales','/ar/originales/originales-sultanic','/en/originales'])assert.doesNotMatch(render(path),/<picture|<source/);
 assert.doesNotMatch(render('/shop','/products/new-admin-upload.jpg'),/<picture|<source/);
});
test('build-time local image resolution cannot escape public or recurse into generated assets',async()=>{
 const {localAsset}=await import('../scripts/build-media-variants.mjs');
 for(const src of ['/../.env','/%2e%2e/.env','/..\\.env','//evil.test/a.jpg','https://evil.test/a.jpg','/media-derived/a.webp'])assert.equal(localAsset(src),null,src);
 assert.match(localAsset('/products/perfume.jpg'),/public[\\/]products[\\/]perfume.jpg$/);
});
