import {notFound} from "next/navigation";
import {LegalContent} from "@/components/blocks/LegalContent";
import {PrivacySettingsButton} from "@/components/analytics/PrivacyNotice";
import {toLocale} from "@/lib/i18n";
export default async function Page({params}:{params:Promise<{locale:string;doc:string}>}){const {locale:raw,doc}=await params;const locale=toLocale(raw);if(!["terms","privacy","cookies"].includes(doc))notFound();return <div className="container-text section-sm legal-copy"><h1 className="h1">{doc==="terms"?(locale==="ar"?"الشروط والأحكام":"Terms & conditions"):doc==="cookies"?(locale==="ar"?"ملفات تعريف الارتباط":"Cookie preferences"):(locale==="ar"?"الخصوصية":"Privacy")}</h1><LegalContent locale={locale} policy={doc==="terms"?"terms":"privacy"}/>{doc==="cookies"&&<PrivacySettingsButton/>}</div>;}
