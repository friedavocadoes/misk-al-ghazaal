import { createPublicClient } from "@/lib/supabase/public";
export async function GET() {
  const db=createPublicClient();
  const [samples,tiers,categories]=await Promise.all([
    db.from("samples").select("id,name,image,category_id,sample_notes(notes(name,is_active))").eq("active",true).order("name"),
    db.from("sample_tiers").select("min_subtotal,allowance").order("min_subtotal"),
    db.from("sample_categories").select("id,name").order("name"),
  ]);
  if(samples.error||tiers.error||categories.error)return Response.json({error:"Samples unavailable"},{status:503});
  return Response.json({samples:samples.data.map(s=>({id:s.id,name:s.name,image:s.image,category_id:s.category_id,notes:s.sample_notes.flatMap(r=>{const n=Array.isArray(r.notes)?r.notes[0]:r.notes;return n&&n.is_active!==false?[n.name]:[];}).join(" · ")})),tiers:tiers.data,categories:categories.data},{headers:{"Cache-Control":"no-store"}});
}
