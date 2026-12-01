import InfoPage,{generateMetadata as infoMetadata} from "../pages/[slug]/page";
function contactProps(props:PageProps<"/[locale]/contact">){return {params:props.params.then(p=>({...p,slug:"contact"})),searchParams:props.searchParams};}
/** Serve contact directly, avoiding an extra navigation before its loading boundary. */
export function generateMetadata(props:PageProps<"/[locale]/contact">){return infoMetadata(contactProps(props));}
export default function ContactPage(props:PageProps<"/[locale]/contact">){return InfoPage(contactProps(props));}
