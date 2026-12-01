/**
 * Editorial content. Everything here is DRAFT copy written to fill the layouts;
 * replace with approved text (and migrate the full journal articles from the current site).
 */
import type { Locale } from '@/lib/i18n';

export interface Article {
  slug: string;
  title: Record<Locale, string>;
  excerpt: Record<Locale, string>;
  body: Record<Locale, { h?: string; p: string }[]>;
  related: string[];
}

export const articles: Article[] = [
  {
    slug: 'how-to-apply-bakhoor-at-home',
    title: { en: 'How to use bakhoor at home', ar: 'كيف تستخدم البخور في البيت' },
    excerpt: { en: 'A simple ritual for scenting rooms, fabrics and hair.', ar: 'طقس بسيط لتعطير الغرف والأقمشة والشعر.' },
    body: {
      en: [
        { p: 'Bakhoor is scented wood chips or tablets, soaked in fragrant oils and burned slowly over charcoal or an electric burner.' },
        { h: 'Light it well', p: 'Let the charcoal glow evenly before adding bakhoor, so it releases scent rather than smoke.' },
        { h: 'Move with it', p: 'Carry the burner through each room, then hold it beneath clothes, scarves and hair.' },
        { h: 'Finish with perfume', p: 'Layer a perfume from the same family to keep the scent with you all day.' },
      ],
      ar: [
        { p: 'البخور رقائق خشبية أو أقراص مشبعة بالزيوت العطرية، تُحرق ببطء على الفحم أو المبخرة الكهربائية.' },
        { h: 'أشعله جيدًا', p: 'اترك الفحم يتوهج بالتساوي قبل إضافة البخور ليطلق العطر لا الدخان.' },
        { h: 'تنقّل به', p: 'مرّر المبخرة في كل غرفة، ثم تحت الملابس والأوشحة والشعر.' },
        { h: 'اختم بالعطر', p: 'ضع عطرًا من العائلة نفسها ليبقى الأثر معك طوال اليوم.' },
      ],
    },
    related: ['al-aqeedha-from-misk-al-ghazal-best-bakhoor', 'dukhoon-misk-al-ghazaal', 'jawahara-from-misk-al-ghazal-bakhoor-tablets-arabic-insence'],
  },
  {
    slug: 'misk-vs-musk-what-is-the-difference',
    title: { en: 'Misk vs musk: what’s the difference?', ar: 'المسك والـ Musk: ما الفرق؟' },
    excerpt: { en: 'Two words, one precious note, and the story behind our name.', ar: 'كلمتان، ونفحة واحدة ثمينة، والحكاية وراء اسمنا.' },
    body: {
      en: [
        { p: '“Misk” is the Arabic word that gave the world “musk”. In the Gulf, it describes a whole family of soft, warm, clean scents worn close to the skin.' },
        { h: 'The gazelle', p: 'Misk al gazaal, the musk of the gazelle, was once the rarest of them all. Our house takes its name from that legend.' },
      ],
      ar: [
        { p: 'كلمة «مسك» العربية هي أصل الكلمة الإنجليزية «musk». وفي الخليج تصف عائلة كاملة من الروائح الناعمة الدافئة النقية.' },
        { h: 'الغزال', p: 'مسك الغزال كان يومًا أندرها جميعًا، ومن تلك الأسطورة أخذت دارنا اسمها.' },
      ],
    },
    related: ['golden-musk-100ml-unisex', 'be-musky-100ml-unisex', 'misk-al-khaleej'],
  },
  {
    slug: 'oudh-grades-hindi-vs-cambodi',
    title: { en: 'Oud grades: Hindi vs Cambodi', ar: 'درجات العود: الهندي والكمبودي' },
    excerpt: { en: 'How origin shapes the character of oud.', ar: 'كيف يشكّل المنشأ طابع العود.' },
    body: {
      en: [
        { p: 'Oud comes from agarwood, and where it grows changes how it smells.' },
        { h: 'Hindi', p: 'Often described as deep, earthy and animalic, with a bold presence.' },
        { h: 'Cambodi', p: 'Often sweeter and fruitier, smoother on first wear.' },
      ],
      ar: [
        { p: 'يأتي العود من خشب الأغار، ومكان نموه يغيّر رائحته.' },
        { h: 'الهندي', p: 'يوصف غالبًا بأنه عميق وترابي وقوي الحضور.' },
        { h: 'الكمبودي', p: 'غالبًا أحلى وأكثر فاكهية، وأنعم عند أول استخدام.' },
      ],
    },
    related: ['abukhalid', 'classic-oud', 'amber-oud-100ml-unisex'],
  },
];

export interface Store {
  name: Record<Locale, string>;
  address: Record<Locale, string>;
  hours: string;
  phone: string;
  mapUrl: string;
}
/** TODO: add store locations (the current site has /locate-us). The page shows a WhatsApp fallback until then. */
export const stores: Store[] = [];

export const faq: Record<Locale, { q: string; a: string }[]> = {
  en: [
    { q: 'How long does delivery take?', a: 'Orders within the UAE usually arrive in 1–2 working days.' },
    { q: 'Is delivery free?', a: 'Delivery is free on orders over the free-delivery threshold shown in your bag.' },
    { q: 'Can I pay in instalments?', a: 'Yes. Choose Tabby or Tamara at checkout to split your payment into 4.' },
    { q: 'Do you offer cash on delivery?', a: 'Yes, cash on delivery is available across the UAE.' },
    { q: 'Can I return a product?', a: 'Unopened products can be returned within 14 days. See Shipping & returns for details.' },
    { q: 'Are your products authentic?', a: 'Every product is made by and shipped directly from the house of Misk Al Gazaal.' },
  ],
  ar: [
    { q: 'كم يستغرق التوصيل؟', a: 'تصل الطلبات داخل الإمارات عادةً خلال يوم إلى يومي عمل.' },
    { q: 'هل التوصيل مجاني؟', a: 'التوصيل مجاني للطلبات التي تتجاوز الحد الظاهر في حقيبتك.' },
    { q: 'هل يمكنني الدفع بالتقسيط؟', a: 'نعم. اختر تابي أو تمارا عند الدفع لتقسيم المبلغ على 4 دفعات.' },
    { q: 'هل يتوفر الدفع عند الاستلام؟', a: 'نعم، الدفع عند الاستلام متاح في جميع أنحاء الإمارات.' },
    { q: 'هل يمكنني إرجاع منتج؟', a: 'يمكن إرجاع المنتجات غير المفتوحة خلال 14 يومًا. راجع صفحة الشحن والإرجاع.' },
    { q: 'هل منتجاتكم أصلية؟', a: 'كل منتج مصنوع ومشحون مباشرة من دار مسك الغزال.' },
  ],
};
