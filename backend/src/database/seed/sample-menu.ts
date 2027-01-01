/** A complete menu to start from. Loaded only into an empty database; everything here can be edited or removed. */

interface SampleOption {
  name: string;
  type?: 'single' | 'multiple';
  isRequired?: boolean;
  /** Name and extra price; the first choice of a required group is the default. */
  choices: [name: string, priceDelta: number][];
}

export interface SampleProduct {
  name: string;
  picture: string;
  price: number;
  summary: string;
  description: string;
  ingredients: string[];
  serves: number;
  prepMinutes?: number;
  leadHours?: number;
  spiceLevel?: number;
  isFeatured?: boolean;
  stock?: { quantity: number; lowAt: number };
  options?: SampleOption[];
}

export interface SampleCategory {
  name: string;
  description: string;
  course: 'main' | 'side' | 'dessert' | 'drink';
  picture: string;
  isHighlighted?: boolean;
  products: SampleProduct[];
}

const heat: SampleOption = { name: 'الحرارة', isRequired: true, choices: [['وسط', 0], ['خفيف', 0], ['حار', 0]] };
const extras: SampleOption = {
  name: 'إضافات',
  type: 'multiple',
  choices: [['ملوج إضافي', 500], ['سحاوق إضافي', 300], ['جبن تعزي', 900]],
};

export const sampleMenu: SampleCategory[] = [
  {
    name: 'شعبيات',
    description: 'تصل وهي تغلي، كما تُقدَّم في البيت',
    course: 'main',
    picture: 'saltah',
    isHighlighted: true,
    products: [
      {
        name: 'سلتة باللحم', picture: 'saltah', price: 3500, serves: 2, prepMinutes: 20, spiceLevel: 2, isFeatured: true,
        summary: 'مرق لحم يغلي في المدرة، فوقه حلبة مخفوقة وسحاوق',
        description: 'لحم بلدي مهروس مع الخضار، يُطبخ على نار عالية في مدرة حجرية تحفظ حرارته حتى آخر لقمة. تُخفق الحلبة حتى تصير رغوة وتُوضع فوقها ساعة التقديم، ومعها ملوجة ساخنة.',
        ingredients: ['لحم بلدي', 'بطاطس', 'طماطم', 'حلبة', 'سحاوق', 'كزبرة', 'بهارات صنعانية'],
        options: [{ name: 'الحجم', isRequired: true, choices: [['لشخصين', 0], ['عائلي لأربعة', 3000]] }, heat, extras],
      },
      {
        name: 'فحسة', picture: 'fahsa', price: 4000, serves: 2, prepMinutes: 25, spiceLevel: 2,
        summary: 'لحم مطبوخ حتى يتفكك، في مرق ثقيل',
        description: 'لحم عجل يُطبخ ببطء حتى ينسلّ خيوطًا، ثم يُرفع على النار مع المرق والبهارات حتى يتماسك. كل لقمة لحم.',
        ingredients: ['لحم عجل', 'مرق', 'حلبة', 'ثوم', 'كزبرة', 'بهارات'],
        options: [{ name: 'الحجم', isRequired: true, choices: [['لشخصين', 0], ['عائلي لأربعة', 3500]] }, heat, extras],
      },
      {
        name: 'مندي دجاج', picture: 'mandi', price: 4500, serves: 2, prepMinutes: 30, isFeatured: true,
        summary: 'دجاج مدخّن في التنور على أرز بالزعفران واللوز',
        description: 'يُعلّق الدجاج في تنور مغلق فوق الأرز، فينزل عصيره على الحبات ويأخذ الأرز طعم الدخان. يُقدّم مع الزبيب واللوز المحمص وسحاوق الطماطم.',
        ingredients: ['دجاج', 'أرز بسمتي', 'زعفران', 'زبيب', 'لوز', 'بصل محمر'],
        options: [{ name: 'الكمية', isRequired: true, choices: [['نصف دجاجة', 0], ['دجاجة كاملة', 3500]] }],
      },
      {
        name: 'زربيان لحم', picture: 'zurbian', price: 5500, serves: 2, prepMinutes: 35, spiceLevel: 1,
        summary: 'أرز عدني معطّر باللبن والبهارات، مع لحم وبطاطس',
        description: 'لحم متبل باللبن والهيل والزعفران، يُطبخ طبقات مع الأرز والبطاطس على نار هادئة. طبق الجمعة في عدن.',
        ingredients: ['لحم غنم', 'أرز بسمتي', 'لبن', 'بطاطس', 'زعفران', 'هيل', 'بصل محمر'],
      },
      {
        name: 'عقدة لحم', picture: 'ogda', price: 3800, serves: 2, prepMinutes: 20, spiceLevel: 2,
        summary: 'مكعبات لحم مع طماطم وفلفل على نار قوية',
        description: 'لحم مقطع صغيرًا يُحمّر أولًا ثم يُعقد مع الطماطم والفلفل الملوّن حتى يجف المرق ويلتصق بالقطع.',
        ingredients: ['لحم عجل', 'طماطم', 'فلفل ملوّن', 'بصل', 'كمون', 'كزبرة'],
        options: [heat, extras],
      },
      {
        name: 'عصيد بالمرق', picture: 'aseed', price: 2800, serves: 2, prepMinutes: 25,
        summary: 'عصيدة بر ناعمة، في وسطها مرق لحم وسمن',
        description: 'تُحرّك العصيدة باليد حتى تنعم تمامًا، ثم تُفتح في وسطها حفرة تمتلئ بالمرق الساخن والسمن البلدي.',
        ingredients: ['دقيق بر', 'مرق لحم', 'سمن بلدي', 'كزبرة'],
      },
      {
        name: 'شفوت', picture: 'shafout', price: 2000, serves: 2, prepMinutes: 10, spiceLevel: 1,
        summary: 'لحوح مشبع باللبن والسحاوق الأخضر، يُؤكل باردًا',
        description: 'طبقات لحوح تشرب اللبن المخلوط بالنعناع والسحاوق الأخضر، وعليها خيار وحب رمان وحبة سوداء.',
        ingredients: ['لحوح', 'لبن', 'نعناع', 'سحاوق أخضر', 'خيار', 'رمان', 'حبة سوداء'],
      },
    ],
  },
  {
    name: 'حلويات',
    description: 'عسل وسمن وفستق، تخرج من الفرن وقت طلبك',
    course: 'dessert',
    picture: 'kunafa',
    isHighlighted: true,
    products: [
      {
        name: 'بنت الصحن', picture: 'bint_sahn', price: 4000, serves: 4, prepMinutes: 35, isFeatured: true,
        summary: 'سبع طبقات رقيقة بالسمن، يُسكب عليها العسل ساخنة',
        description: 'تُفرد كل طبقة حتى تكاد تشف، وتُدهن بالسمن وتُرص فوق أختها، ثم تُخبز وتُرش بالحبة السوداء. يصلك العسل معها لتسكبه وهي ساخنة.',
        ingredients: ['دقيق', 'بيض', 'سمن بلدي', 'عسل', 'حبة سوداء'],
        options: [{ name: 'العسل', isRequired: true, choices: [['عسل نحل', 0], ['عسل سدر', 2500]] }],
      },
      {
        name: 'كنافة بالفستق', picture: 'kunafa', price: 3500, serves: 3, prepMinutes: 25, isFeatured: true,
        summary: 'خيوط مقرمشة على جبن ذائب، وفستق مجروش',
        description: 'كنافة خشنة محمّرة بالسمن فوق جبن عكاوي يمتد مع الشوكة، وقطر خفيف بماء الورد يصلك منفصلًا حتى تبقى مقرمشة.',
        ingredients: ['عجينة كنافة', 'جبن عكاوي', 'سمن', 'فستق', 'قطر بماء الورد'],
        options: [{ name: 'الحشوة', isRequired: true, choices: [['جبن', 0], ['قشطة', 0]] }],
      },
      {
        name: 'خلية النحل', picture: 'bee_hive', price: 3000, serves: 4, prepMinutes: 30, stock: { quantity: 14, lowAt: 5 },
        summary: 'كرات طرية محشوة جبنًا، مغطاة بالعسل والسمسم',
        description: 'تسع عشرة كرة عجين قطنية متلاصقة، في قلب كل واحدة جبن كريمي، تُدهن بالعسل فور خروجها من الفرن.',
        ingredients: ['دقيق', 'حليب', 'جبن كريمي', 'عسل', 'سمسم'],
      },
      {
        name: 'لقيمات', picture: 'luqaimat', price: 1800, serves: 2, prepMinutes: 15, isFeatured: true,
        summary: 'مقرمشة من الخارج وقطنية من الداخل، بدبس التمر',
        description: 'تُقلى عند الطلب وتُغمس بدبس التمر والسمسم المحمص. أطيب ما تكون في أول عشر دقائق.',
        ingredients: ['دقيق', 'خميرة', 'هيل', 'دبس تمر', 'سمسم'],
        options: [{ name: 'التغطية', isRequired: true, choices: [['دبس تمر', 0], ['عسل', 400], ['شوكولاتة', 500]] }],
      },
      {
        name: 'بسبوسة باللوز', picture: 'basbousa', price: 2200, serves: 3, prepMinutes: 10,
        summary: 'سميد مسقي بقطر خفيف، على كل قطعة لوزة',
        description: 'سميد خشن وجوز هند ولبن، تُخبز حتى يذهب وجهها ذهبًا ثم تُسقى بالقطر. ليست شديدة الحلاوة.',
        ingredients: ['سميد', 'لبن', 'جوز هند', 'سمن', 'لوز', 'قطر'],
      },
      {
        name: 'معصوب ملكي', picture: 'masoub', price: 3000, serves: 2, prepMinutes: 15,
        summary: 'خبز بر وموز، بالقشطة والعسل والمكسرات',
        description: 'خبز بر يُهرس مع الموز الناضج والسمن، ويُغطى بالقشطة والعسل واللوز والزبيب. إفطار يكفي حتى العصر.',
        ingredients: ['خبز بر', 'موز', 'قشطة', 'عسل', 'لوز', 'زبيب'],
      },
    ],
  },
  {
    name: 'عند الطلب',
    description: 'للعزايم والمناسبات، نجهزها على موعدك',
    course: 'main',
    picture: 'celebration_cake',
    isHighlighted: true,
    products: [
      {
        name: 'مندي العزومة', picture: 'lamb_feast', price: 38000, serves: 8, leadHours: 12, isFeatured: true,
        summary: 'صينية لحم مدخّن على أرز بالزعفران تكفي ثمانية',
        description: 'لحم غنم بلدي مدخّن ست ساعات على أرز بالزعفران والمكسرات، في صينية واحدة جاهزة للسفرة. معها سحاوق وسلطة وملوج.',
        ingredients: ['لحم غنم بلدي', 'أرز بسمتي', 'زعفران', 'لوز', 'زبيب', 'بصل محمر'],
        options: [{ name: 'العدد', isRequired: true, choices: [['8 أشخاص', 0], ['12 شخصًا', 17000], ['20 شخصًا', 48000]] }],
      },
      {
        name: 'كيكة الرمان', picture: 'celebration_cake', price: 15000, serves: 12, leadHours: 24, isFeatured: true,
        summary: 'كيكة مناسبات بكريمة خفيفة، ورمان وفستق',
        description: 'ثلاث طبقات كيك إسفنجي وكريمة مخفوقة، يعلوها رمان طازج وفستق. اكتب في الملاحظات العبارة التي تريدها عليها.',
        ingredients: ['كيك إسفنجي', 'كريمة', 'رمان', 'فستق'],
        options: [
          { name: 'المقاس', isRequired: true, choices: [['12 شخصًا', 0], ['20 شخصًا', 9000]] },
          { name: 'النكهة', isRequired: true, choices: [['فانيلا', 0], ['شوكولاتة', 1000], ['هيل وزعفران', 1500]] },
        ],
      },
      {
        name: 'صينية حلويات مشكلة', picture: 'sweets_tray', price: 12000, serves: 10, leadHours: 6, stock: { quantity: 6, lowAt: 2 },
        summary: 'بسبوسة وكنافة صغيرة ولقيمات، في صينية واحدة',
        description: 'ثمانٍ وعشرون قطعة مرتبة للضيافة. تصلك مغلفة وجاهزة للتقديم.',
        ingredients: ['بسبوسة', 'كنافة', 'لقيمات', 'لوز', 'فستق'],
      },
    ],
  },
  {
    name: 'خبز ومقبلات',
    description: 'ما لا تكتمل السفرة بدونه',
    course: 'side',
    picture: 'malooj',
    products: [
      {
        name: 'ملوج', picture: 'malooj', price: 500, serves: 2, prepMinutes: 8,
        summary: 'خبز تنور كبير، يُغمس في كل شيء',
        description: 'عجينة تُفرد باليد وتُلصق في التنور، وجهها مفقّع وعليها حبة سوداء.',
        ingredients: ['دقيق بر', 'خميرة', 'حبة سوداء'],
      },
      {
        name: 'لحوح', picture: 'lahoh', price: 600, serves: 2, prepMinutes: 10,
        summary: 'رقائق إسفنجية طرية، ثلاث حبات',
        description: 'عجينة مخمرة تُسكب على الصاج فتمتلئ بالثقوب، وهذا سر تشربها للبن والمرق.',
        ingredients: ['دقيق ذرة', 'دقيق', 'خميرة'],
      },
      {
        name: 'سمبوسة لحم', picture: 'sambusa', price: 1500, serves: 2, prepMinutes: 12, spiceLevel: 1,
        summary: 'سبع حبات مقرمشة بلحم مفروم وكزبرة',
        description: 'تُلف وتُقلى عند الطلب، محشوة بلحم مفروم وبصل وكزبرة خضراء.',
        ingredients: ['لحم مفروم', 'بصل', 'كزبرة', 'رقائق عجين'],
        options: [{ name: 'الحشوة', isRequired: true, choices: [['لحم', 0], ['جبن', 0], ['خضار', 0]] }],
      },
      {
        name: 'سحاوق ثلاثي', picture: 'sahawiq', price: 800, serves: 3, prepMinutes: 5, spiceLevel: 3,
        summary: 'أحمر وأخضر وبالجبن، مطحونة في المسحقة',
        description: 'ثلاثة أنواع في صحن واحد: طماطم وبسباس أحمر، وبسباس أخضر وكزبرة، وجبن تعزي.',
        ingredients: ['بسباس أحمر', 'بسباس أخضر', 'طماطم', 'كزبرة', 'ثوم', 'جبن تعزي'],
      },
    ],
  },
  {
    name: 'مشروبات',
    description: 'ساخنة بعد الأكل، أو باردة معه',
    course: 'drink',
    picture: 'adeni_tea',
    products: [
      {
        name: 'شاي عدني', picture: 'adeni_tea', price: 400, serves: 1, prepMinutes: 7, isFeatured: true,
        summary: 'شاي بالحليب مغلي مع الهيل والقرفة',
        description: 'يُغلى الشاي مع الحليب والهيل والقرفة والقرنفل حتى يثقل لونه.',
        ingredients: ['شاي', 'حليب', 'هيل', 'قرفة', 'قرنفل'],
        options: [{ name: 'السكر', isRequired: true, choices: [['وسط', 0], ['خفيف', 0], ['بدون', 0], ['زيادة', 0]] }],
      },
      {
        name: 'قهوة قشر', picture: 'qishr', price: 500, serves: 1, prepMinutes: 10,
        summary: 'قشر البن مع الزنجبيل، مشروب صنعاء القديم',
        description: 'قشور البن اليمني تُغلى مع الزنجبيل، أخف من القهوة وأدفأ منها.',
        ingredients: ['قشر بن', 'زنجبيل', 'هيل'],
      },
      {
        name: 'عصير مانجو', picture: 'mango_juice', price: 1200, serves: 1, prepMinutes: 5,
        summary: 'مانجو تهامي ثقيل، بدون سكر مضاف',
        description: 'مانجو ناضج يُضرب باردًا كما هو، مع ورق نعناع.',
        ingredients: ['مانجو', 'نعناع'],
      },
    ],
  },
];

export const sampleZones = [
  { name: 'صنعاء القديمة', fee: 800, minOrder: 2000, etaMinutes: 30 },
  { name: 'التحرير والزبيري', fee: 1000, minOrder: 2000, etaMinutes: 35 },
  { name: 'السبعين', fee: 1200, minOrder: 3000, etaMinutes: 45 },
  { name: 'حدة', fee: 1500, minOrder: 3000, etaMinutes: 50 },
  { name: 'بيت بوس', fee: 2000, minOrder: 5000, etaMinutes: 60 },
];
