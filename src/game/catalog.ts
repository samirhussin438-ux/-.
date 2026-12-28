import {
  AchievementState,
  CustomerArchetype,
  DailyTaskState,
  GameSaveState,
  PaymentMethod,
  PaymentMethodDef,
  ProductDef,
  ProductId,
  RandomEventDef,
  ShopUpgradeDef,
  SupplierDef,
} from './types';

export const PRODUCT_LIST: ProductDef[] = [
  {
    id: 'plus_papers',
    name: 'دفتر ورق بفرا (Plus)',
    shortName: 'ورق بفرا',
    description: 'ورق لف أساسي لماكينة الدخان، ينفع للضفة والأخضر.',
    wholesalePrice: 4,
    baseRetailPrice: 8,
    minRetailPrice: 5,
    maxRetailPrice: 15,
    starterStock: 12,
    bundleSize: 5,
    unlockLevel: 1,
    accentHex: '#b87d4b',
    category: 'tobacco',
  },
  {
    id: 'filters',
    name: 'علبة فلاتر لف',
    shortName: 'فلاتر لف',
    description: 'فلاتر تنحط تحت في ماكينة اللف لسيجارة ضفة ودخان أخضر.',
    wholesalePrice: 0.2,
    baseRetailPrice: 1,
    minRetailPrice: 1,
    maxRetailPrice: 3,
    starterStock: 15,
    bundleSize: 20,
    unlockLevel: 1,
    accentHex: '#d9c4a3',
    category: 'tobacco',
  },
  {
    id: 'loose_tobacco',
    name: 'سيجارة ضفة',
    shortName: 'سيجارة ضفة',
    description: 'لف يدوي ذهبي على البسطة — حقها ٣ شيكل ومطلوبة دايماً!',
    wholesalePrice: 1.2,
    baseRetailPrice: 3,
    minRetailPrice: 2,
    maxRetailPrice: 8,
    starterStock: 0,
    bundleSize: 10,
    unlockLevel: 1,
    accentHex: '#c88c2b',
    category: 'tobacco',
  },
  {
    id: 'green_cig',
    name: 'سيجارة أخضر',
    shortName: 'سيجارة أخضر',
    description: 'سيجارة خضراء لف يدوي سريعة وشعبية — حقها ١ شيكل.',
    wholesalePrice: 0.4,
    baseRetailPrice: 1,
    minRetailPrice: 1,
    maxRetailPrice: 5,
    starterStock: 0,
    bundleSize: 10,
    unlockLevel: 1,
    accentHex: '#1f8a4c',
    category: 'tobacco',
  },
  {
    id: 'karelia_royal',
    name: 'علبة رويال حمراء',
    shortName: 'رويال أحمر',
    description: 'تصميم أحمر وذهبي لافت يجذب الأنظار على الطاولة.',
    wholesalePrice: 14,
    baseRetailPrice: 24,
    minRetailPrice: 17,
    maxRetailPrice: 38,
    starterStock: 5,
    bundleSize: 3,
    unlockLevel: 1,
    accentHex: '#9e1f24',
    category: 'tobacco',
  },
  {
    id: 'molokhia',
    name: 'ملوخية ناشفة (دخان أخضر)',
    shortName: 'ملوخية ناشفة',
    description: 'ملوخية خضراء ناشفة بتنباع كيس أو تنحط فوق الماكينة لعمل الدخان الأخضر!',
    wholesalePrice: 8,
    baseRetailPrice: 15,
    minRetailPrice: 10,
    maxRetailPrice: 25,
    starterStock: 8,
    bundleSize: 4,
    unlockLevel: 1,
    accentHex: '#1f7a4c',
    category: 'market',
  },
  {
    id: 'karelia_red',
    name: 'علبة كلاس أبيض',
    shortName: 'كلاس أبيض',
    description: 'علبة بيضاء أنيقة بشريط أحمر عليها طلب ممتاز.',
    wholesalePrice: 15,
    baseRetailPrice: 25,
    minRetailPrice: 18,
    maxRetailPrice: 40,
    starterStock: 3,
    bundleSize: 3,
    unlockLevel: 2,
    accentHex: '#d44437',
    category: 'tobacco',
  },
  {
    id: 'charcoal_box',
    name: 'علبة فحم Black & More',
    shortName: 'فحم نرجيلة',
    description: 'فحم سريع الاشتعال للسهرات الليلية بالسوق.',
    wholesalePrice: 9,
    baseRetailPrice: 16,
    minRetailPrice: 11,
    maxRetailPrice: 28,
    starterStock: 4,
    bundleSize: 4,
    unlockLevel: 2,
    accentHex: '#2f2926',
    category: 'market',
  },
  {
    id: 'rolling_box',
    name: 'ماكينة لف معدنية',
    shortName: 'ماكينة لف',
    description: 'الماكينة الأساسية للّف: فلتر تحت، ورق بفرا، وحشوة أخضر أو ضفة فوق.',
    wholesalePrice: 20,
    baseRetailPrice: 35,
    minRetailPrice: 24,
    maxRetailPrice: 55,
    starterStock: 1,
    bundleSize: 2,
    unlockLevel: 1,
    accentHex: '#374151',
    category: 'tobacco',
  },
  {
    id: 'imperial_pack',
    name: 'علبة إمبريال عنابي',
    shortName: 'إمبريال',
    description: 'الصنف الفاخر بالمحل، زبائنه يدفعوا بدون تردد.',
    wholesalePrice: 22,
    baseRetailPrice: 38,
    minRetailPrice: 28,
    maxRetailPrice: 60,
    starterStock: 2,
    bundleSize: 2,
    unlockLevel: 3,
    accentHex: '#6e1d2b',
    category: 'tobacco',
  },
  {
    id: 'bug_drops',
    name: 'قطرة صراصير (كوميدي)',
    shortName: 'قطرة صراصير',
    description: 'سر الجيران ضد صراصير الصيف! ما بعرف شو جابها عالبسطة بس بتنباع!',
    wholesalePrice: 6,
    baseRetailPrice: 14,
    minRetailPrice: 9,
    maxRetailPrice: 24,
    starterStock: 4,
    bundleSize: 4,
    unlockLevel: 1,
    accentHex: '#23599c',
    category: 'novelty',
  },
];

export const PRODUCT_MAP: Record<ProductId, ProductDef> = PRODUCT_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ProductId, ProductDef>,
);

export const SUPPLIERS: SupplierDef[] = [
  {
    id: 'abu_saeed',
    name: 'أبو سعيد (جملة شعبية)',
    tagline: 'أسعار أقل وجودة عادية — ممتاز لبداية البسطة.',
    priceMultiplier: 1.0,
    qualityLabel: 'جودة عادية',
    qualityRepBonus: 0,
    accentHex: '#2a8c5f',
  },
  {
    id: 'haj_karim',
    name: 'الحاج كريم (نخب أول)',
    tagline: 'أغلى 20% بس بضاعة نخب أول ترفع سمعة المحل بسرعة.',
    priceMultiplier: 1.2,
    qualityLabel: 'جودة ممتازة +سمعة',
    qualityRepBonus: 0.14,
    accentHex: '#c48324',
  },
];

export const SHOP_UPGRADES: ShopUpgradeDef[] = [
  {
    level: 1,
    title: 'بسطة خشبية بسيطة',
    subtitle: 'طاولتان خشبيتان وصندوق كرتون في قلب السوق',
    cost: 0,
    dailyRent: 10,
    features: ['بيع الأصناف الأساسية', 'طابور حتى ٣ زبائن', 'فانوس احتياطي واحد'],
    customerSpeedBonus: 1.0,
    reputationBonus: 0,
    maxQueue: 3,
    hasStaff: 0,
    branchPassiveIncome: 0,
  },
  {
    level: 2,
    title: 'بسطة مجهزة بمظلة وإنارة',
    subtitle: 'مظلة ملونة ضد الشمس، رف جانبي، وحبال إنارة دافئة',
    cost: 160,
    dailyRent: 18,
    features: ['فتح الفحم وماكينة اللف والعلبة البيضاء', 'توافد زبائن أسرع +٢٥٪', 'طابور حتى ٤ زبائن'],
    customerSpeedBonus: 1.25,
    reputationBonus: 0.25,
    maxQueue: 4,
    hasStaff: 0,
    branchPassiveIncome: 0,
  },
  {
    level: 3,
    title: 'محل صغير مبلّط',
    subtitle: 'بوابة صاج، أرفف خشبية، نيون، ومكيّف، ولافتة مضيئة',
    cost: 360,
    dailyRent: 28,
    features: ['فتح علبة إمبريال الفاخرة', 'بطارية احتياطية تقلّل أثر قطع الكهرباء', 'طابور حتى ٥ زبائن'],
    customerSpeedBonus: 1.45,
    reputationBonus: 0.45,
    maxQueue: 5,
    hasStaff: 0,
    branchPassiveIncome: 0,
  },
  {
    level: 4,
    title: 'محل متطور وديكور ولافتة',
    subtitle: 'واجهة مجدّدة، إنارة معلقة دافئة، واجهة زجاجية وأشجار زيتون',
    cost: 620,
    dailyRent: 42,
    features: ['سمعة أعلى وتدفق زبائن +٦٥٪', 'إضافة رفوف عرض فاخرة وأجواء مريحة', 'مضاعفة بقشيش الزبائن'],
    customerSpeedBonus: 1.65,
    reputationBonus: 0.6,
    maxQueue: 5,
    hasStaff: 0,
    branchPassiveIncome: 15,
  },
  {
    level: 5,
    title: 'محل كبير مع موظف ومستودع',
    subtitle: 'توسعة كبيرة ومستودع بضائع خلفي وتوظيف عامل يبيع عنك',
    cost: 950,
    dailyRent: 60,
    features: ['توظيف عامل 3D يخدم الزبائن تلقائياً!', 'مستودع خلفي مكدّس بالكراتين', 'دخل إضافي يومي +٣٥ ₪'],
    customerSpeedBonus: 1.9,
    reputationBonus: 0.75,
    maxQueue: 6,
    hasStaff: 1,
    branchPassiveIncome: 35,
  },
  {
    level: 6,
    title: 'سلسلة فروع «دخان الليل»',
    subtitle: 'افتتاح فرع ثانٍ مضاء مقابل المحل مع موظفَين وإمبراطورية تجارية',
    cost: 1450,
    dailyRent: 85,
    features: ['فرع ثانٍ مرئي ثلاثي الأبعاد بالسوق!', 'موظفان يعملان تلقائياً بالمحل والفرع', 'عائد فروع يومي +٩٠ ₪'],
    customerSpeedBonus: 2.2,
    reputationBonus: 1.0,
    maxQueue: 6,
    hasStaff: 2,
    branchPassiveIncome: 90,
  },
];

export const PAYMENT_METHODS: PaymentMethodDef[] = [
  {
    id: 'cash',
    name: 'كاش (نقداً)',
    shortLabel: 'كاش',
    brandColor: '#2a8c5f',
    note: 'يدخل الصندوق النقدي مباشرة',
  },
  {
    id: 'bop',
    name: 'بنك فلسطين',
    shortLabel: 'بنك فلسطين',
    brandColor: '#b01e68',
    logoPath: '/assets/aistudio/IMG-20261228-WA0018_ac444d78.jpg',
    note: 'تحويل افتراضي عبر تطبيق بنكي',
  },
  {
    id: 'jawwal',
    name: 'Jawwal Pay',
    shortLabel: 'Jawwal Pay',
    brandColor: '#69a82b',
    logoPath: '/assets/aistudio/IMG-20261228-WA0017_a6d2c4ad.jpg',
    note: 'محفظة افتراضية سريعة',
  },
  {
    id: 'palpay',
    name: 'PalPay محفظتي',
    shortLabel: 'PalPay',
    brandColor: '#8d24e3',
    logoPath: '/assets/aistudio/IMG-20261228-WA0019_17f72875.jpg',
    note: 'دفع QR افتراضي داخل اللعبة',
  },
];

export const PAYMENT_MAP: Record<PaymentMethod, PaymentMethodDef> = PAYMENT_METHODS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PaymentMethod, PaymentMethodDef>,
);

export const CUSTOMER_ARCHETYPES: Record<
  CustomerArchetype,
  {
    label: string;
    names: string[];
    greetings: string[];
    quirks: string[];
    bubbles: string[];
    patienceSec: number;
    accent: string;
    baseTip: number;
    fastTip: number;
  }
> = {
  hurried: {
    label: 'المستعجل',
    names: ['أبو رامي', 'خالد', 'محمد السائق', 'عمر'],
    greetings: [
      'يلا يا زلمة مستعجل عالآخر، الميكرو راح يمشي!',
      'مسا الخير، بدي هدول عالسريع الله يرضى عليك.',
      'أخوي بسرعة، صاحبي بستنى عأول الشارع!',
    ],
    quirks: [
      'إذا خلصتني بسرعة إلك بقشيش مرتب!',
      'ما بدي كيس، أعطيني إياهم بإيدي!',
    ],
    bubbles: ['يلا بسرعة يا زلمة!', 'الميكرو راح يمشي!', 'خلصني عالسريع!'],
    patienceSec: 38,
    accent: '#f59e0b',
    baseTip: 0,
    fastTip: 6,
  },
  haggler: {
    label: 'المفاصل',
    names: ['سامي', 'أبو شادي', 'مصطفى', 'طارق'],
    greetings: [
      'يا حبيبي إنت، إحنا زباينك القدام، راعينا شوي بالسعر!',
      'والله المبلغ كبير عليّ هيك، شو رأيك نطلع حبايب؟',
      'أبو العبد بجنبك بيعطيني خصم… بس إنت أجدع منه!',
    ],
    quirks: [
      'بدفعلك هلأ فوراً لو نزّلت كم شيكل.',
      'إذا وافقت برجعلك كل يوم وبجيب صحابي!',
    ],
    bubbles: ['راعينا بالسعر!', 'نزّل كم شيكل يا معلم', 'إحنا حبايبك!'],
    patienceSec: 60,
    accent: '#ef4444',
    baseTip: 0,
    fastTip: 0,
  },
  storyteller: {
    label: 'الحكواتي',
    names: ['أبو خليل', 'أبو يوسف', 'زياد', 'سمير'],
    greetings: [
      'يا هلا بولد الحارة! سمعت شو صار مع أبو العبد مبارح؟',
      'الله يعطيك العافية، والله هالشمس اليوم قصة لحالها!',
      'يسعد مساك، بالله خليلي دقيقة أحكيلك هالنكتة!',
    ],
    quirks: [
      'المهم… مرتي وصّتني عالملوخية وإني ما أنسى باقي الشغلات.',
      'الواحد بيطلع يشم هوا بيلاقي حاله صارف مصروف البيت كله!',
    ],
    bubbles: ['سمعت القصة؟', 'يا زلمة ما تصدق!', 'سوق اليوم نااار!'],
    patienceSec: 80,
    accent: '#8b5cf6',
    baseTip: 2,
    fastTip: 0,
  },
  elder: {
    label: 'الختيار',
    names: ['العم حسن', 'الحاج أبو سليم', 'الحاج مصطفى', 'العم محمود'],
    greetings: [
      'الله يباركلك برزقك يا ابني، دير بالك عالناس وسمعتك.',
      'يا ولدي زمان كان السوق كلّو على بركة الله وضحكة حلوة.',
      'يسلم هالأيادي، بضاعتك مرتبة زي شباب الحارة الطيبين.',
    ],
    quirks: [
      'خذ هالبقشيش الصغير ودعوة من قلب صافي يا ابني.',
      'إن شاء الله بشوفلك أكبر محلات غزة!',
    ],
    bubbles: ['الله يرزقك يا ابني', 'يسلم هالأيادي', 'يا هلا بالمعلم'],
    patienceSec: 90,
    accent: '#2a8c5f',
    baseTip: 4,
    fastTip: 0,
  },
  rival_visit: {
    label: 'المنافس',
    names: ['أبو العبد'],
    greetings: [
      'أبو العبد: إجيت أشوف بضاعتك بعيني! قال الناس كلهم بيحكوا عنك!',
      'أبو العبد: لا تفرح كثير… بكرة رح أفتح مظلة أكبر من مظلتك!',
      'أبو العبد: شو رأيك نعمل هدنة؟ بس هات الطلبية أول.',
    ],
    quirks: [
      'إذا بعتني بمعاملة حلوة بنخفف المنافسة اليوم!',
      'السوق بيساعنا كلنا يا بطل… بس أنا أولاً طبعاً!',
    ],
    bubbles: ['إجيت أتفقد السوق!', 'أبو العبد هنا!', 'مين قال إنت أشطر؟'],
    patienceSec: 55,
    accent: '#3b82f6',
    baseTip: 3,
    fastTip: 0,
  },
};

export const RIVAL_LINES: string[] = [
  'أبو العبد: شو هالزحمة عندك اليوم؟ دير بالك لا تسحب زبايني يا بطل!',
  'أبو العبد: بسطتك بلّشت تكبر بس أنا كمان طوّرت محلي… شوف!',
  'أبو العبد: لو قطعت الكهرباء تيجي تستعير مني لمبة ليد؟ ب٥ شيكل الساعة!',
  'أبو العبد: الملوخية اللي عندك شكلها ممتازة، خلّيلي كيس بعد الشغل.',
  'أبو العبد: والله صارت سمعتك بآخر الشارع، الله يرزقك ويرزقنا!',
];

export const RANDOM_EVENTS: RandomEventDef[] = [
  {
    id: 'power_cut',
    title: 'انقطاع كهرباء مفاجئ!',
    description: 'طفت لمبات السوق كلّها فجأة! والزباين صاروا يضحكوا: «هذا وقت فيلم رعب ولا وقت بيع؟»',
    speaker: 'حدث السوق',
    choices: [
      { id: 'battery', label: 'شغّل ليد/بطارية احتياطية (-10 ₪)', hint: 'إنارة كاملة فوراً + سمعة +0.12' },
      { id: 'phone', label: 'بيع على ضوء الجوال (مجاناً)', hint: 'توفر الفلوس بس الصبر بخف شوي' },
    ],
  },
  {
    id: 'market_rush',
    title: 'زحمة ومظاهرة ملوخية!',
    description: 'عربية خضار وقفت جنبك والناس تجمّعوا بالعشرات! فرصة ذهبية تبيع طلبيات إضافية.',
    speaker: 'حدث السوق',
    choices: [
      { id: 'flash_deal', label: 'اعمل نداء حار وعرض سريع', hint: 'يجيك زبونان فوراً + سمعة +0.1' },
      { id: 'stay_calm', label: 'خليك ثابت على سعرك', hint: 'مكسب نقدي ثابت +25 ₪' },
    ],
  },
  {
    id: 'rival_copy',
    title: 'أبو العبد يقلّد لافتتك!',
    description: 'أبو العبد علّق لافتة كاتب عليها «دخان المساء» بجنبك مباشرة! شو ردك الكوميدي؟',
    speaker: 'أبو العبد',
    choices: [
      { id: 'coffee', label: 'اعزمه على قهوة وهدنة (-8 ₪)', hint: 'يرتفع تقييمك +0.18 والجو يصير عسل' },
      { id: 'joke', label: 'انكت قدام الزباين عليه', hint: 'الزباين بيضحكوا وبتدفع +20 ₪ بقشيش!' },
    ],
  },
  {
    id: 'inspector',
    title: 'زيارة مراقب البلدية!',
    description: 'المراقب مرّ يتفقد ترتيب الطاولات ونظافة المحل. لحسن حظك كان مزاجه حلو اليوم!',
    speaker: 'مراقب البلدية',
    choices: [
      { id: 'tidy', label: 'رتّب البضائع فوراً', hint: 'سمعة +0.15 ومكافأة نظام +18 ₪' },
      { id: 'molokhia_gift', label: 'ضيّفه كيس ملوخية هدية (-12 ₪)', hint: 'مجاملة طريفة وسمعة +0.25 + دعاية +30 ₪' },
    ],
  },
  {
    id: 'wholesale_deal',
    title: 'صفقة جملة لقطة!',
    description: 'سيارة توزيع مرّت من أول الزقاق وعندها كراتين زيادة بسعر محروق!',
    speaker: 'الموزّع',
    choices: [
      { id: 'buy_lot', label: 'اشتري الصفقة (-28 ₪)', hint: '+3 ورق Plus +2 رويال +2 ملوخية' },
      { id: 'skip_lot', label: 'خلّي الكاش بالجيبة اليوم', hint: 'بدون مصروف إضافي' },
    ],
  },
];

export const POWER_OUT_LINES: string[] = [
  'يا ساتر! قطعت الكهرباء فجأة — شغّلنا الفانوس الاحتياطي!',
  'طفي الضو! شكلها جولة الصيانة بلّشت… الزباين صاروا عالضو!',
  'الكهرباء ودّعتنا شوي… بس بسطة «دخان الليل» ما بتطفي!',
];

export function createInitialTasks(): DailyTaskState[] {
  return [
    {
      id: 'first_sales',
      title: 'أول ٣ مبيعات بالسوق',
      description: 'استقبل الزبائن وأتمم ٣ عمليات بيع بنجاح.',
      target: 3,
      progress: 0,
      reward: 35,
      claimed: false,
    },
    {
      id: 'earn_100',
      title: 'صندوق اليوم ١٢٠ ₪',
      description: 'اجمع إيرادات بقيمة ١٢٠ شيكل من المبيعات.',
      target: 120,
      progress: 0,
      reward: 45,
      claimed: false,
    },
    {
      id: 'craft_batches',
      title: 'لفّ ٣ دفعات بالماكينة',
      description: 'اصنع دخان أخضر أو سيجارة ضفة بيدك للزبائن ٣ مرات.',
      target: 3,
      progress: 0,
      reward: 40,
      claimed: false,
    },
    {
      id: 'night_sales',
      title: 'سهرة السوق (٣ مبيعات ليلاً)',
      description: 'كمّل شغلك وقت الليل تحت لمبات السوق وبيع ٣ طلبات.',
      target: 3,
      progress: 0,
      reward: 55,
      claimed: false,
    },
    {
      id: 'digital_pay',
      title: 'دفع إلكتروني مرتب',
      description: 'اقبل أول دفعة عبر بنك فلسطين أو Jawwal Pay أو PalPay.',
      target: 1,
      progress: 0,
      reward: 30,
      claimed: false,
    },
    {
      id: 'upgrade_umbrella',
      title: 'ركّب المظلة والإنارة',
      description: 'طوّر البسطة إلى المستوى الثاني لتزيد الزبائن والأصناف.',
      target: 2,
      progress: 1,
      reward: 60,
      claimed: false,
    },
    {
      id: 'unlock_shop',
      title: 'افتح محل «دخان الليل»',
      description: 'وصل إلى المستوى الثالث وافتح المحل الصغير المبلّط.',
      target: 3,
      progress: 1,
      reward: 110,
      claimed: false,
    },
    {
      id: 'hire_staff',
      title: 'وظّف أول عامل (المستوى ٥)',
      description: 'وسّع المحل وافتح المستودع مع موظف يخدم عنك.',
      target: 5,
      progress: 1,
      reward: 180,
      claimed: false,
    },
  ];
}

export function createInitialAchievements(): AchievementState[] {
  return [
    { id: 'first_sale', title: 'أول شيكل بالجيبة', unlocked: false },
    { id: 'five_sales', title: 'تاجر الحارة النشيط', unlocked: false },
    { id: 'haggle_master', title: 'شاطر بالمفاوضة', unlocked: false },
    { id: 'level_2', title: 'صاحب مظلة وإنارة', unlocked: false },
    { id: 'level_3', title: 'صاحب محل دخان الليل', unlocked: false },
    { id: 'level_5', title: 'المعلم والموظّفين', unlocked: false },
    { id: 'level_6', title: 'إمبراطورية الفروع', unlocked: false },
  ];
}

export function createDefaultSave(): GameSaveState {
  const stock = {} as Record<ProductId, number>;
  const retailPrices = {} as Record<ProductId, number>;
  for (const p of PRODUCT_LIST) {
    stock[p.id] = p.starterStock;
    retailPrices[p.id] = p.baseRetailPrice;
  }

  return {
    version: 4,
    day: 1,
    gameMinutes: 540, // 09:00 AM
    shopLevel: 1,
    rivalLevel: 1,
    reputation: 3.4,
    qualityScore: 0.25,
    balances: {
      cash: 90,
      bop: 25,
      jawwal: 15,
      palpay: 10,
    },
    stock,
    retailPrices,
    transactions: [
      {
        id: 'init-cap',
        day: 1,
        timeText: '09:00',
        kind: 'reward',
        label: 'رأس مال البداية (صندوق البسطة)',
        amount: 140,
        method: 'cash',
      },
    ],
    dailySalesCount: 0,
    totalSalesCount: 0,
    dailyRevenue: 0,
    dailyExpenses: 0,
    hagglesWon: 0,
    staffSalesCount: 0,
    tasks: createInitialTasks(),
    achievements: createInitialAchievements(),
    muted: false,
  };
}

export function formatTime(minutes: number): string {
  const wrapped = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
