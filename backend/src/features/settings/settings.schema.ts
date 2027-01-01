import { z } from 'zod';
import { imagePath, optionalText, price, text, whole } from '../../common/fields.js';

const hexColor = (label: string) => z.string().regex(/^#[0-9a-fA-F]{6}$/, `${label} يجب أن يكون بصيغة ‎#RRGGBB`);
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'الوقت يجب أن يكون بصيغة 00:00');
const webAddress = z.union([z.literal(''), z.url({ protocol: /^https?$/, error: 'الرابط غير صحيح' })]).default('');

const timeZone = z.string().refine((zone) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}, 'المنطقة الزمنية غير معروفة');

const day = z.object({ isClosed: z.boolean(), open: clock, close: clock });
const everyDay = { isClosed: false, open: '10:00', close: '23:30' };

/**
 * Every part of the site an admin controls. Defaults live here, so a section saved before a new
 * field existed still reads correctly.
 */
export const sections = {
  general: z.object({
    name: text('اسم المطعم', 40).default('قمرية'),
    tagline: optionalText('الوصف القصير', 90).default('حلويات وأكل شعبي يمني، يُطبخ عند الطلب'),
    about: optionalText('نبذة عن المطعم', 1200).default(
      'القمرية هي نافذة الزجاج الملوّن التي تعلو بيوت صنعاء القديمة. أخذنا اسمها لأننا نطبخ كما يُطبخ خلف تلك النوافذ: سلتة تغلي في مدرتها، وبنت صحن تخرج من التنور طبقة فوق طبقة، وطلب خاص لمن يشتهي شيئًا ليس في القائمة.',
    ),
    logo: imagePath.nullable().default(null),
    currency: z
      .object({
        code: z.string().trim().toUpperCase().length(3, 'رمز العملة من ثلاثة أحرف مثل YER'),
        symbol: text('رمز العملة', 8),
        decimals: whole('الخانات العشرية', 0, 2),
      })
      .default({ code: 'YER', symbol: 'ر.ي', decimals: 0 }),
    timeZone: timeZone.default('Asia/Aden'),
  }),

  contact: z.object({
    /** International digits without "+". Orders are sent here. */
    whatsapp: z.string().regex(/^(\d{8,15})?$/, 'اكتب رقم الواتساب بالصيغة الدولية، مثل 967771234567').default(''),
    phone: optionalText('الهاتف', 30).default(''),
    email: z.union([z.literal(''), z.email({ error: 'البريد الإلكتروني غير صحيح' })]).default(''),
    countryCode: z.string().regex(/^\d{1,4}$/, 'مفتاح الدولة أرقام فقط').default('967'),
    country: z.string().length(2).default('YE'),
    city: optionalText('المدينة', 60).default('صنعاء'),
    address: optionalText('العنوان', 200).default('صنعاء القديمة، جوار باب اليمن'),
    mapUrl: webAddress,
    instagram: webAddress,
    facebook: webAddress,
    tiktok: webAddress,
    snapchat: webAddress,
    x: webAddress,
  }),

  hours: z.object({
    /** Seven days starting from Sunday. */
    days: z.array(day).length(7).default(Array.from({ length: 7 }, () => ({ ...everyDay }))),
    note: optionalText('ملاحظة أوقات العمل', 160).default(''),
  }),

  ordering: z.object({
    isAccepting: z.boolean().default(true),
    pausedMessage: optionalText('رسالة الإيقاف', 200).default('نعتذر، أوقفنا استقبال الطلبات مؤقتًا. جرّب بعد قليل.'),
    acceptWhenClosed: z.boolean().default(true),
    allowDelivery: z.boolean().default(true),
    allowPickup: z.boolean().default(true),
    allowDineIn: z.boolean().default(true),
    allowScheduling: z.boolean().default(true),
    allowCustomDish: z.boolean().default(true),
    minOrder: price('الحد الأدنى للطلب').default(0),
    /** Pending orders older than this are marked as abandoned. */
    abandonAfterHours: whole('مهلة التأكيد', 1, 168).default(24),
    messageIntro: optionalText('مقدمة الرسالة', 200).default(''),
    paymentNote: optionalText('ملاحظة الدفع', 200).default('الدفع: نتفق على الطريقة هنا في الواتساب'),
  }).refine(({ allowDelivery, allowPickup, allowDineIn }) => allowDelivery || allowPickup || allowDineIn, {
    path: ['allowPickup'],
    message: 'اترك طريقة استلام واحدة على الأقل، أو أوقف استقبال الطلبات',
  }),

  appearance: z.object({
    primary: hexColor('اللون الأساسي').default('#a3123f'),
    secondary: hexColor('اللون الثاني').default('#1c4fa0'),
    accent: hexColor('لون الإبراز').default('#f2b01e'),
    support: hexColor('اللون المساند').default('#12795b'),
    wall: z.enum(['plaster', 'stone', 'snow']).default('plaster'),
    defaultTheme: z.enum(['system', 'light', 'dark']).default('system'),
  }),

  home: z.object({
    title: text('عنوان الواجهة', 60).default('إيش تشتي اليوم؟'),
    subtitle: optionalText('النص تحت العنوان', 200).default('اختر نافذة وادخل. اطلب من القائمة، أو صف لنا طبقك ونطبخه لك.'),
    showOffers: z.boolean().default(true),
    showPopular: z.boolean().default(true),
    showPlanner: z.boolean().default(true),
    showEvents: z.boolean().default(true),
    showReviews: z.boolean().default(true),
    announcement: optionalText('شريط الإعلان', 140).default(''),
    announcementLink: z.string().trim().max(300).regex(/^(\/[^/].*|\/|https:\/\/.+)?$/, 'رابط الإعلان غير صحيح').default(''),
  }),

  seo: z.object({
    title: optionalText('عنوان محركات البحث', 70).default('قمرية | حلويات وأكل شعبي يمني في صنعاء'),
    description: optionalText('وصف محركات البحث', 180).default(
      'سلتة وفحسة وبنت الصحن وكنافة وكيك مناسبات. اطلب أونلاين بدون حساب، أو صف طبقك ونطبخه لك، والتأكيد عبر واتساب.',
    ),
    keywords: z.array(z.string().trim().min(1).max(40)).max(20).default(['مطعم يمني', 'سلتة', 'بنت الصحن', 'حلويات صنعاء', 'توصيل أكل']),
    image: imagePath.nullable().default(null),
    googleVerification: optionalText('رمز تحقق Google', 100).default(''),
    isIndexable: z.boolean().default(true),
  }),

  reviews: z.object({
    isEnabled: z.boolean().default(true),
    /** Off means a review waits for staff before it appears. */
    autoPublish: z.boolean().default(false),
  }),
};

export type SectionName = keyof typeof sections;
export type Settings = { [K in SectionName]: z.infer<(typeof sections)[K]> };

export const sectionName = z.enum(Object.keys(sections) as [SectionName, ...SectionName[]]);

export const SECTION_LABELS: Record<SectionName, string> = {
  general: 'بيانات المطعم',
  contact: 'التواصل',
  hours: 'أوقات العمل',
  ordering: 'الطلبات',
  appearance: 'المظهر والألوان',
  home: 'الصفحة الرئيسية',
  seo: 'محركات البحث',
  reviews: 'التقييمات',
};

export const zoneInput = z.object({
  name: text('اسم المنطقة', 60),
  fee: price('رسوم التوصيل'),
  minOrder: price('الحد الأدنى').default(0),
  etaMinutes: whole('مدة التوصيل', 5, 600).default(45),
  isActive: z.boolean().default(true),
});

export type ZoneInput = z.infer<typeof zoneInput>;
