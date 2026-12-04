/** Build-only responsive images. Public catalog reads; no DB/Storage mutations,
 * Vercel Image Optimization calls or runtime image processing. */
import {existsSync} from "node:fs";
import {mkdir,readFile,writeFile,copyFile} from "node:fs/promises";
import {resolve,join,relative,isAbsolute} from "node:path";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import sharp from "sharp";
import {createClient} from "@supabase/supabase-js";
const invoked=!!process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url);
if(invoked&&existsSync(".env")&&process.loadEnvFile)process.loadEnvFile(".env");
const output=resolve("public/media-derived"),cache=resolve(".next/cache/storefront-media");
const publicRoot=resolve("public");
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const widths=[160,480,960,1600];const quality=84;
const recipe=`v2-${quality}-${widths.join("-")}`;
const filePattern=/^[a-f0-9]{20}-\d+\.webp$/;
const readJSON=async(path,fallback)=>{try{return JSON.parse(await readFile(path,"utf8"))}catch{return fallback}};
export function localAsset(source) {
 if(!source.startsWith("/")||source.startsWith("//")||source.includes("?"))return null;
 const file=resolve(publicRoot,"."+decodeURIComponent(source));const inside=relative(publicRoot,file);
 if(inside.startsWith("..")||isAbsolute(inside)||!inside||inside.startsWith("media-derived"))return null;
 return file;
}
async function main(){
 await mkdir(output,{recursive:true});await mkdir(cache,{recursive:true});
 const previous=await readJSON(join(cache,"index.json"),{}),manifest={},next={};
 if(!url||!key){console.warn("Media variants: no public catalog configuration; original images remain available.");return;}
 const host=new URL(url).hostname;
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const rows=await Promise.all([
  db.from("products").select("images,variants(images,is_active)").eq("is_active",true).is("deleted_at",null),
  db.from("banners").select("*").eq("is_active",true).is("deleted_at",null),
  db.from("collections").select("image").is("deleted_at",null),
  db.from("lineups").select("*"),
 ]);
 if(rows.some(r=>r.error)){console.warn("Media variants: catalog read unavailable; keeping existing artifacts and original-image fallback.");return;}
 const sources=new Set();const add=s=>{if(typeof s==="string"&&s.trim())sources.add(s)};
 for(const p of rows[0].data||[]){p.images?.forEach(add);for(const v of p.variants||[])if(v.is_active!==false)v.images?.forEach(add)}
 for(const b of rows[1].data||[])for(const field of ["src","fallback","mobile_src","mobile_fallback"])add(b[field]);
 for(const r of [...(rows[2].data||[]),...(rows[3].data||[])]){add(r.image);add(r.hero_image);}
 let prepared=0,reused=0,skipped=0,failed=0,originalBytes=0,variantBytes=0;
 const prepare=async source=>{
  try{
   if(/\.(mp4|webm|mov|m3u8)(?:[?#]|$)/i.test(source)){skipped++;return;}
   const file=localAsset(source);let remote;
   if(!file){remote=new URL(source);if(remote.protocol!=="https:"||remote.hostname!==host||!remote.pathname.startsWith("/storage/v1/object/public/")){skipped++;return;}}
   const old=previous[source];
   const validCache=old?.recipe===recipe&&Array.isArray(old.variants)&&old.variants.every(v=>filePattern.test(v.file)&&existsSync(join(cache,v.file)));
   let bytes,etag;
   if(file)bytes=await readFile(file);
   else{
    const response=await fetch(remote,{headers:validCache&&old.etag?{"If-None-Match":old.etag}:{},signal:AbortSignal.timeout(30000),redirect:"error"});
    if(response.status===304&&validCache){
     for(const v of old.variants)await copyFile(join(cache,v.file),join(output,v.file));
     if(old.variants.length)manifest[source]=old.variants.map(v=>({src:"/media-derived/"+v.file,width:v.width}));
     next[source]=old;reused++;return;
    }
    if(!response.ok||Number(response.headers.get("content-length"))>32*1024*1024)throw Error("Unavailable image ("+response.status+")");
    etag=response.headers.get("etag");bytes=Buffer.from(await response.arrayBuffer());
   }
   if(bytes.length>32*1024*1024)throw Error("Oversized source");
   const info=await sharp(bytes,{limitInputPixels:40_000_000}).metadata();
   if(info.pages>1||info.format==="svg"||!info.width||!info.height){skipped++;return;}
   const entry={recipe,etag,variants:[]};
   if(info.width<=1600&&info.height<=2400&&bytes.length<=180*1024){next[source]=entry;skipped++;return;}
   const hash=createHash("sha256").update(bytes).update("media-v1-quality"+quality).digest("hex").slice(0,20);
   entry.hash=hash;
   if(validCache&&old.hash===hash){
    for(const v of old.variants)await copyFile(join(cache,v.file),join(output,v.file));
    manifest[source]=old.variants.map(v=>({src:"/media-derived/"+v.file,width:v.width}));next[source]=old;reused++;return;
   }
   const seen=new Set();
   for(const width of widths){
    const body=await sharp(bytes,{limitInputPixels:40_000_000}).rotate().resize({width,height:width*2,fit:"inside",withoutEnlargement:true}).webp({quality,effort:4}).toBuffer();
    const dimensions=await sharp(body).metadata();if(seen.has(dimensions.width))continue;seen.add(dimensions.width);
    const name=`${hash}-${dimensions.width}.webp`;
    await writeFile(join(cache,name),body);await copyFile(join(cache,name),join(output,name));
    entry.variants.push({file:name,width:dimensions.width});variantBytes+=body.length;
   }
   manifest[source]=entry.variants.map(v=>({src:"/media-derived/"+v.file,width:v.width}));next[source]=entry;
   originalBytes+=bytes.length;prepared++;
  }catch(error){failed++;console.warn("Media original fallback:",source.split("/").at(-1)?.split("?")[0],error.message);}
 };
 const queue=[...sources];await Promise.all(Array.from({length:2},async()=>{while(queue.length)await prepare(queue.shift())}));
 await writeFile(join(output,"manifest.json"),JSON.stringify(manifest));
 await writeFile(join(cache,"index.json"),JSON.stringify(next));
 console.log(`Media variants: ${prepared} prepared, ${reused} cached, ${skipped} already small/unsupported, ${failed} original fallbacks. New source bytes ${originalBytes}; all new variant sizes ${variantBytes}.`);
}
if(invoked)main().catch(()=>{console.warn("Media preparation failed; original source URLs remain available.");process.exitCode=0;});
