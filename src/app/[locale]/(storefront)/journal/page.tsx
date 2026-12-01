import {getPageSeo} from "@/lib/seo";
import {tx} from "@/lib/i18n";
import {designMetadata} from "@/features/design/lib/meta";
import {getBlogs,blogUrl} from "@/lib/blogs";
import {toLocale} from "@/lib/i18n";
import {Link} from "@/i18n/navigation";
import {Reveal} from "@/features/design/components/motion/reveal";
import {getDict} from "@/features/design/lib/i18n";
export default async function Page({params}:{params:Promise<{locale:string}>}){const locale=toLocale((await params).locale),t=getDict(locale),articles=await getBlogs();const seo=await getPageSeo("blog","");return <div className="container section-sm"><h1 className="h1">{tx(seo?.h1??"",seo?.h1Ar,locale)||t.pages.journalTitle}</h1><p className="lead muted" style={{margin:"16px 0 48px"}}>{t.pages.journalLead}</p><Reveal className="cards-3">{articles.map(a=><Link key={a.id} href={blogUrl(a)} className="article-card" data-reveal><h2 className="h3" style={{fontSize:26,color:"var(--color-primary)"}}>{a.title}</h2><p className="serif muted">{a.excerpt}</p><span className="link">{t.pages.readMore}</span></Link>)}</Reveal></div>;}

export async function generateMetadata({params}:{params:Promise<{locale:string}>}){const locale=toLocale((await params).locale);return designMetadata(locale,"/journal","Journal · Misk Al Gazaal","Discover Misk Al Gazaal.","blog","");}
