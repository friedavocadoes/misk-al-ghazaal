/**
 * Scent glossary, English and Arabic. General perfumery knowledge, written plainly.
 * TODO (owner): review the wording and add house-specific terms.
 */
import type { Locale } from '@/lib/i18n';

export interface Term {
  id: string;
  term: Record<Locale, string>;
  def: Record<Locale, string>;
}

export const glossary: Term[] = [
  { id: 'agarwood', term: { en: 'Agarwood', ar: 'خشب العود' }, def: { en: 'The dark, resin-rich heartwood of the Aquilaria tree, formed when the tree defends itself against infection. It is the source of oud.', ar: 'خشب داكن غني بالراتنج من شجرة الأكويلاريا، يتكوّن عندما تدافع الشجرة عن نفسها ضد العدوى، ومنه يُستخرج العود.' } },
  { id: 'amber', term: { en: 'Amber', ar: 'العنبر' }, def: { en: 'In perfumery, a warm, resinous accord built from notes such as labdanum, vanilla and benzoin. It is not made from fossil amber.', ar: 'في العطور، مزيج دافئ راتنجي يُبنى من نفحات مثل اللادن والفانيليا والجاوي، ولا يُصنع من الكهرمان المتحجر.' } },
  { id: 'attar', term: { en: 'Attar', ar: 'العطر الزيتي' }, def: { en: 'A concentrated perfume oil without alcohol, worn in small amounts on the skin.', ar: 'زيت عطري مركّز خالٍ من الكحول، يُوضع بكمية قليلة على البشرة.' } },
  { id: 'bakhoor', term: { en: 'Bakhoor', ar: 'البخور' }, def: { en: 'Wood chips soaked in fragrant oils and resins, warmed on charcoal or an electric burner to scent the home, clothes and hair.', ar: 'رقائق خشب منقوعة في الزيوت العطرية والراتنجات، تُسخّن على الفحم أو المبخرة الكهربائية لتعطير البيت والملابس والشعر.' } },
  { id: 'base', term: { en: 'Base notes', ar: 'النفحات الأساسية' }, def: { en: 'The deepest layer of a fragrance, such as oud, musk and amber. They appear last and stay longest.', ar: 'أعمق طبقة في العطر، مثل العود والمسك والعنبر. تظهر أخيرًا وتدوم أطول.' } },
  { id: 'dukhoon', term: { en: 'Dukhoon', ar: 'الدخون' }, def: { en: 'A Gulf incense blend, warmed in a burner to perfume clothes, hair and the majlis.', ar: 'مزيج بخور خليجي يُوضع على المبخرة لتعطير الملابس والشعر والمجلس.' } },
  { id: 'edp', term: { en: 'Eau de parfum', ar: 'ماء العطر' }, def: { en: 'A perfume with a high concentration of fragrance oils, usually lasting several hours on skin.', ar: 'عطر بتركيز عالٍ من الزيوت العطرية، يدوم عادةً عدة ساعات على البشرة.' } },
  { id: 'extrait', term: { en: 'Extrait de parfum', ar: 'خلاصة العطر' }, def: { en: 'The richest concentration of a perfume, worn close to the skin and lasting the longest.', ar: 'أغنى تركيز للعطر، يبقى قريبًا من البشرة ويدوم أطول من غيره.' } },
  { id: 'heart', term: { en: 'Middle notes', ar: 'النفحات الوسطى' }, def: { en: 'The heart of a fragrance, such as rose or jasmine. They appear after the top notes fade and shape its character.', ar: 'قلب العطر، مثل الورد أو الياسمين. تظهر بعد تلاشي النفحات العليا وتحدد طابعه.' } },
  { id: 'longevity', term: { en: 'Longevity', ar: 'الثبات' }, def: { en: 'How long a scent can be noticed on skin or fabric after you apply it.', ar: 'المدة التي يبقى فيها العطر ملحوظًا على البشرة أو القماش بعد وضعه.' } },
  { id: 'mabkhara', term: { en: 'Mabkhara', ar: 'المبخرة' }, def: { en: 'The burner used for bakhoor and dukhoon, heated by charcoal or electricity.', ar: 'الإناء الذي يُحرق فيه البخور والدخون، ويعمل بالفحم أو بالكهرباء.' } },
  { id: 'mukhallat', term: { en: 'Mukhallat', ar: 'المخلّط' }, def: { en: 'A blend of perfume oils, often combining oud, rose and musk.', ar: 'مزيج من الزيوت العطرية، يجمع غالبًا بين العود والورد والمسك.' } },
  { id: 'musk', term: { en: 'Musk', ar: 'المسك' }, def: { en: 'A soft, warm, skin-like note. Musk once came from the musk deer; today perfumers use clean, cruelty-free musks.', ar: 'نفحة ناعمة دافئة تشبه رائحة البشرة. كان المسك يُستخرج قديمًا من غزال المسك، أما اليوم فيستخدم العطارون مسكًا نقيًا لا يضر بالحيوان.' } },
  { id: 'oud', term: { en: 'Oud', ar: 'العود' }, def: { en: 'The scent of agarwood: deep, woody and resinous. Worn as oil, burned as chips, or used in perfumes.', ar: 'رائحة خشب العود: عميقة خشبية راتنجية. يُستخدم زيتًا، أو يُبخّر رقائق، أو يدخل في العطور.' } },
  { id: 'projection', term: { en: 'Projection', ar: 'الفوحان' }, def: { en: 'How far a scent travels from the person wearing it. Also called sillage.', ar: 'مدى انتشار العطر حول من يضعه.' } },
  { id: 'taif', term: { en: 'Taif rose', ar: 'الورد الطائفي' }, def: { en: 'A fragrant rose grown around Taif in Saudi Arabia, distilled into one of the most prized rose oils.', ar: 'ورد عطري يُزرع حول الطائف في السعودية، ويُقطّر منه أحد أثمن زيوت الورد.' } },
  { id: 'top', term: { en: 'Top notes', ar: 'النفحات العليا' }, def: { en: 'The first impression of a fragrance, often citrus or spice. They are bright and fade within minutes.', ar: 'الانطباع الأول عن العطر، غالبًا حمضيات أو توابل. مشرقة وتتلاشى خلال دقائق.' } },
];
