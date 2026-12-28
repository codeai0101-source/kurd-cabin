// ============================================================
// Kurd Cabin (کورد کەپر) - سەرچاوەی داتاکان بە زمانی کوردی
// پلاتفۆرمی حجزکردنی کەپر و سەیرانگاکانی کوردستان
// ============================================================

const DEFAULT_CABINS = [
  {
    id: "kc-1",
    name: "کەپری شووشەیی سەر ئاوی دووکان #4",
    region: "دووکان",
    governorate: "سلێمانی",
    waterFeature: "ئاوی قوڵ (گونجاو بۆ مەلەکردن)",
    price: 45000,
    capacity: 12,
    rating: 4.9,
    reviewsCount: 42,
    isVip: true,
    ownerId: "owner-1",
    ownerName: "کاک کاوە دووکانی",
    ownerPhone: "07708425532",
    ownerFib: "FIB-9872-DUKAN",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80"
    ],
    description: "کەپرێکی دارینی بەرز لەسەر بەفراوی ڕووباری دووکان، خاوەنی بەردی تایبەت بە نوقمبوون لە ئاوەکە، کارەبای بەردەوام بۆ ساردکەرەوە و بەفرگر، مەنقەڵی گەورەی کەباب و مێزی خێزانی لەژێر سێبەری دارەکانی قەراغ ئاو.",
    amenities: [
      "کەپری سەر ئاو",
      "سایەبان و دارین",
      "مەنقەڵ و ئامێری کەباب",
      "کارەبای ۲۲۰ ڤۆڵت",
      "شوێنی مەلەکردن",
      "پارکینیگی تایبەت"
    ],
    rules: [
      "پاراستنی پاکوخاوێنی شوێنەکە و ژینگە ئەرکی هەمووانە",
      "کاتی وەرگرتنی کەپر: ٨:٠٠ی بەیانی تا ٧:٣٠ی ئێوارە",
      "هاوڕێیەتی کردنی منداڵ لە ناو ئاو بە هێلەکی رزگاربوون پێویستە"
    ],
    coordinates: "35.9333, 44.9500",
    locationUrl: "https://www.google.com/maps/search/?api=1&query=35.9333,44.9500",
    locationDescription: "ڕێگای سەرەکی دەریاچەی دووکان، لای ڕاستی بەنداوەکە، نزیک پردە شینەکە",
    status: "active"
  },
  {
    id: "kc-2",
    name: "کەپری فێنکی سەر کانی کۆنەماس",
    region: "کونە ماسی",
    governorate: "سلێمانی",
    waterFeature: "ئاوی تەنک و سارد (تایبەت بە منداڵ و خێزان)",
    price: 35000,
    capacity: 10,
    rating: 4.8,
    reviewsCount: 58,
    isVip: true,
    ownerId: "owner-1",
    ownerName: "مام هیوا شارباژێڕی",
    ownerPhone: "07708425532",
    ownerFib: "FIB-4411-MASI",
    image: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1000&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1000&q=80"
    ],
    description: "سەرکەوتەیەکی دارینی دڵگیر کە ئاوی فێنکی کانی لەژێر پلیکانت دەڕوات، زۆر گونجاوە بۆ پشوودانی نێوڕۆژی هاوین و خێزان، ئاوەکەی تەواو زوڵاڵ و تەنکە و بۆ منداڵ بێ مەترسییە.",
    amenities: [
      "کانی سروشتی",
      "سایەبان و دارین",
      "مەنقەڵ و ئامێری کەباب",
      "دەستشۆر و ئاودەست",
      "شوێنی مەلەکردن"
    ],
    rules: [
      "فرێدانی پلاستیک و پاشماوە بۆ ناو کانیەکە بە توندی قەدەغەیە",
      "تکایە بە دەنگی بەرز موزیک لێمەدەن بۆ ڕێزگرتن لە خێزانەکان"
    ],
    coordinates: "35.7867, 45.4111",
    locationUrl: "https://www.google.com/maps/search/?api=1&query=35.7867,45.4111",
    locationDescription: "سەیرانگای کونە ماسی، دوای تونێلی پێشڕەو بە ٤٠ خولەک بەرەو شارباژێڕ",
    status: "active"
  },
  {
    id: "kc-3",
    name: "سەرکۆی تاڤگەی بێخاڵ VIP",
    region: "بێخاڵ",
    governorate: "هەولێر / سۆران",
    waterFeature: "ناوی تاڤگە (بەگوڕ و فێنک)",
    price: 60000,
    capacity: 15,
    rating: 4.95,
    reviewsCount: 71,
    isVip: true,
    ownerId: "owner-1",
    ownerName: "کاک ڕێبین بێخاڵی",
    ownerPhone: "07708425532",
    ownerFib: "FIB-8821-BEKHAL",
    image: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1000&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=80"
    ],
    description: "لەژێر هەوای تەڕ و فێنکی تەنیشت تاڤگەی بەناوبانگی بێخاڵ دابنیشە، سەرکۆی بەردینی بەرز بە مێزی نانخواردنی VIP و رووناکی شەوانەی جوان، چێشتخانە و فرۆشگای تایبەت بە میوانان لە نزیکە.",
    amenities: [
      "دیمەنی تاڤگە",
      "کەپری سەر ئاو",
      "کارەبای ۲۲۰ ڤۆڵت",
      "سایەبان و دارین",
      "پارکینیگی تایبەت",
      "دەستشۆر و ئاودەست"
    ],
    rules: [
      "پێشەکی حجزکردن لە ڕێگەی فاست پەی یان FIB دەبێت",
      "کاتی دەستپێک لە ٩:٠٠ی بەیانی تا ٩:٠٠ی شەو"
    ],
    coordinates: "36.6186, 44.4961",
    locationUrl: "https://www.google.com/maps/search/?api=1&query=36.6186,44.4961",
    locationDescription: "ناوچەی سۆران - بێخاڵ، ڕاستەوخۆ بەرامبەر تاڤگە گەورەکە لە نهۆمی دووەم",
    status: "active"
  },
  {
    id: "kc-4",
    name: "سەرکۆی ڕووباری ڕواندز",
    region: "ڕواندز",
    governorate: "هەولێر / سۆران",
    waterFeature: "ئاوی لێزمی ڕووبار",
    price: 40000,
    capacity: 12,
    rating: 4.85,
    reviewsCount: 24,
    isVip: false,
    ownerId: "owner-1",
    ownerName: "ئەحمەد سۆرانی",
    ownerPhone: "07708425532",
    ownerFib: "FIB-3312-RAWANDUZ",
    image: "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1000&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1000&q=80"
    ],
    description: "سەرکۆیەکی بەرز لەسەر ڕووبار لە دەرواری گەلی سەرسوڕهێنەری ڕواندز. گونجاوە بۆ برژاندنی ماسی تازە و هەستان و وێنەگرتنی ناوازە، کەشوهەوای کوێستانی فێنک.",
    amenities: [
      "کەپری سەر ئاو",
      "مەنقەڵ و ئامێری کەباب",
      "سایەبان و دارین",
      "پارکینیگی تایبەت"
    ],
    rules: [
      "کەپرەکە تایبەتە بە خێزان و گەشتیارانی بەڕێز",
      "دەستکاریکردنی سیستەمی کارەبا قەدەغەیە"
    ],
    coordinates: "36.6119, 44.5247",
    locationUrl: "https://www.google.com/maps/search/?api=1&query=36.6119,44.5247",
    locationDescription: "ڕێگای سەرەکی گەلی ڕواندز، خوار تەلەفریکی ڕواندز",
    status: "active"
  },
  {
    id: "kc-5",
    name: "کەپری باخی هەناری بیارە و هەورامان",
    region: "بیارە",
    governorate: "هەڵەبجە / هەورامان",
    waterFeature: "جۆگەی زۆڵاڵی کوێستان",
    price: 50000,
    capacity: 8,
    rating: 4.9,
    reviewsCount: 45,
    isVip: true,
    ownerId: "owner-1",
    ownerName: "مام هۆشیار هەورامی",
    ownerPhone: "07708425532",
    ownerFib: "FIB-5520-BYARA",
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80"
    ],
    description: "لەناو باخە هەنارەکانی بیارە لەسەر جۆگەی ئاوی زوڵاڵی هەورامان، هەوای پاکی شاخاوی، ڕاخەری نەریتی کوردی و ئاوی کانی زۆر سارد، نزیک لە مەزار و مێژووی بیارە.",
    amenities: [
      "کانی سروشتی",
      "سایەبان و دارین",
      "مەنقەڵ و ئامێری کەباب",
      "دەستشۆر و ئاودەست"
    ],
    rules: [
      "لێکردنەوەی بەری هەنار و گوێز بەبێ ڕێگەی خاوەن باخ قەدەغەیە",
      "کاتی سەردان: بەیانیان زوو تا کاتی خۆرئاوابوون"
    ],
    coordinates: "35.2256, 46.1200",
    locationUrl: "https://www.google.com/maps/search/?api=1&query=35.2256,46.1200",
    locationDescription: "شارەدێی بیارە - هەورامان، ناو باخچەی سەرەکی لای جۆگەی کانیەکە",
    status: "active"
  },
  {
    id: "kc-6",
    name: "کەپری بەردینی گەلی عەلی بەگ",
    region: "گەلی عەلی بەگ",
    governorate: "هەولێر",
    waterFeature: "ڕووباری نێوان دۆڵ",
    price: 30000,
    capacity: 14,
    rating: 4.7,
    reviewsCount: 33,
    isVip: false,
    ownerId: "owner-1",
    ownerName: "کاک دیاری برادۆستی",
    ownerPhone: "07708425532",
    ownerFib: "FIB-1109-ALIBEG",
    image: "https://images.unsplash.com/photo-1426604966848-d7adac402bff?auto=format&fit=crop&w=1000&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1426604966848-d7adac402bff?auto=format&fit=crop&w=1000&q=80"
    ],
    description: "دیمەنێکی ناوازەی دۆڵ و چیاکان راستەوخۆ لەسەر ئاوی گەلی عەلی بەگ، سایەبانی گەورە، ڕێگەی تایبەت بۆ بەلەم سواری و مەنقەڵی ئامادەکراو بۆ گۆشت برژاندن.",
    amenities: [
      "کەپری سەر ئاو",
      "مەنقەڵ و ئامێری کەباب",
      "سایەبان و دارین",
      "شوێنی مەلەکردن",
      "پارکینیگی تایبەت"
    ],
    rules: [
      "مەلەکردن تەنها لەو شوێنانەی دیاریکراون بە تابلۆ",
      "ڕاگرتنی سەرخۆشی لەسەر ئاوەکە بەهۆی بەهێزی لێزمەکەوە"
    ],
    coordinates: "36.6317, 44.4422",
    locationUrl: "https://www.google.com/maps/search/?api=1&query=36.6317,44.4422",
    locationDescription: "ناو گەلی عەلی بەگ، ٢٠٠ مەتر پێش تاڤگە سەرەکییەکە لەسەر دەستی چەپ",
    status: "active"
  },
  {
    id: "kc-7",
    name: "کەپری شاری چنارۆک",
    region: "چنارۆک",
    governorate: "سلێمانی / کۆیە",
    waterFeature: "سێبەری داری چناری چڕ",
    price: 35000,
    capacity: 10,
    rating: 4.75,
    reviewsCount: 19,
    isVip: false,
    ownerId: "owner-1",
    ownerName: "مام بەکر چنارۆکی",
    ownerPhone: "07708425532",
    ownerFib: "FIB-7788-CHINAROK",
    image: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1000&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1000&q=80"
    ],
    description: "کەپری دارین لەژێر درەختی دێرین و زەبەلاحی چنارەکان، چۆمێکی هێمن و ئارام لە پێشتەوەیە، هەوایەکی پڕ لە ئۆکسجین و فێنک لە گەرمای تەمموزدا.",
    amenities: [
      "سایەبان و دارین",
      "مەنقەڵ و ئامێری کەباب",
      "کارەبای ۲۲۰ ڤۆڵت",
      "پارکینیگی تایبەت"
    ],
    rules: [
      "کوژاندنەوەی ئاگری خەڵوز بە تەواوی پێش بەجێهێشتن",
      "تکایە پاکوخاوێنی پارێزراو بێت"
    ],
    coordinates: "36.0772, 44.6611",
    locationUrl: "https://www.google.com/maps/search/?api=1&query=36.0772,44.6611",
    locationDescription: "سەیرانگای چنارۆک، باکووری شاری کۆیە بەرەو ڕێگای دووکان",
    status: "active"
  },
  {
    id: "kc-8",
    name: "کەپری تاڤگەی ئەحمەد ئاوا",
    region: "ئەحمەد ئاوا",
    governorate: "سلێمانی / هەڵەبجە",
    waterFeature: "تاڤگەی شاخی هەورامان",
    price: 40000,
    capacity: 12,
    rating: 4.88,
    reviewsCount: 52,
    isVip: true,
    ownerId: "owner-1",
    ownerName: "کاک مەریوان هەڵەبجەیی",
    ownerPhone: "07708425532",
    ownerFib: "FIB-2026-AHMEDAWA",
    image: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1000&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1000&q=80"
    ],
    description: "نزیکترین کەپر لە چاوی تاڤگەی سەرەکی ئەحمەد ئاوا، دیمەنێکی بێ هاوتا و دڵڕفێن، دەنگی خوڕەی ئاو بۆ ئارامی دەروون، خاوەنی سۆپای دارین بۆ ئێواران و مەنقەڵی گەورە.",
    amenities: [
      "دیمەنی تاڤگە",
      "کانی سروشتی",
      "سایەبان و دارین",
      "مەنقەڵ و ئامێری کەباب",
      "دەستشۆر و ئاودەست"
    ],
    rules: [
      "ئاگاداری منداڵ بن لە کاتی نزیکبوونەوە لە کەندەڵان",
      "چوونە ژوورەوە بە حجزکردنی پێشوەختەیە"
    ],
    coordinates: "35.3022, 46.0825",
    locationUrl: "https://www.google.com/maps/search/?api=1&query=35.3022,46.0825",
    locationDescription: "ناو سەیرانگای ئەحمەد ئاوا، تەنیشت تاڤگە سەرەکییەکە",
    status: "active"
  }
];

// داتاکانی سەرەتایی خاوەن کەپرەکان بۆ چوونەژوورەوەی تایبەت
const DEFAULT_OWNERS = [
  {
    id: "owner-1",
    name: "بەڕێوەبەری کورد کەپر (ژمارەی فەرمی)",
    phone: "07708425532",
    password: "Kawa#2026",
    region: "دووکان",
    fibAccount: "FIB-9872-DUKAN",
    fastPayAccount: "07708425532",
    totalEarnings: 190000,
    hostedGuestsCount: 35,
    rating: 4.95
  }
];

const DEFAULT_OWNER_PROFILE = DEFAULT_OWNERS[0];

// داتاکانی سەرەتایی خوێندکار (خاوەنی پلاتفۆرمەکە کە بەکارهێنەرە و دەیەوێت داهات پەیدا بکات)
const DEFAULT_STUDENT_SETTINGS = {
  studentName: "خوێندکاری زانکۆ (بەڕێوەبەری کورد کەپر)",
  university: "زانکۆی کوردستان",
  adminPin: "2026", // کۆدی نهێنی بەڕێوەبەر
  fastPayNumber: "0770 842 5532",
  fibAccount: "FIB-STUDENT-2026",
  zainCashNumber: "0770 842 5532",
  requireOtpForBooking: false,
  apkDownloadUrl: "/downloads/kurd-cabin.apk",
  commissionType: "fixed", // 'fixed' (بڕی جێگیر بە دینار) یان 'percent' (ڕێژەی لەسەدا % لە نرخی کەپر)
  commissionPerBooking: 5000, // 5,000 د.ع کۆمسیۆن لە مۆدێلی جێگیردا
  commissionPercent: 10, // 10% کۆمسیۆن لە مۆدێلی لەسەدادا
  vipSubscriptionPrice: 25000, // 25,000 د.ع مانگانە بۆ هەر کەپرێکی VIP
  totalCommissionEarned: 135000, // کۆی کۆمسیۆنی کۆکراوە
  monthlyVipRevenue: 100000, // داهاتی VIP لە 4 کەپر
  totalBookingsProcessed: 27
};

// حجزە سەرەتاییە نموونەییەکان
const DEFAULT_BOOKINGS = [
  {
    id: "KC-RES-101",
    cabinId: "kc-1",
    cabinName: "کەپری شووشەیی سەر ئاوی دووکان #4",
    cabinRegion: "دووکان",
    customerName: "شوان عەلی محەمەد",
    customerPhone: "07708425532",
    guestsCount: 8,
    bookingDate: "2026-06-15",
    totalPrice: 45000,
    studentCommission: 5000,
    ownerRemainder: 40000,
    paymentMethod: "FIB",
    paymentStatus: "پەسەندکراو (پارەدراو)",
    notes: "کەپرەکەمان فێنک بێت و سەهۆڵدانیش ئامادە بێت تکایە",
    createdAt: "2026-06-12"
  },
  {
    id: "KC-RES-102",
    cabinId: "kc-2",
    cabinName: "کەپری فێنکی سەر کانی کۆنەماس",
    cabinRegion: "کونە ماسی",
    customerName: "د. هێمن ئەحمەد",
    customerPhone: "07708425532",
    guestsCount: 6,
    bookingDate: "2026-06-18",
    totalPrice: 35000,
    studentCommission: 5000,
    ownerRemainder: 30000,
    paymentMethod: "فاست پەی (FastPay)",
    paymentStatus: "پەسەندکراو (پارەدراو)",
    notes: "خێزانین و لەگەڵ دوو منداڵ دێین",
    createdAt: "2026-06-14"
  },
  {
    id: "KC-RES-103",
    cabinId: "kc-3",
    cabinName: "سەرکۆی تاڤگەی بێخاڵ VIP",
    cabinRegion: "بێخاڵ",
    customerName: "سەرکەوت کامەران",
    customerPhone: "07708425532",
    guestsCount: 12,
    bookingDate: "2026-06-20",
    totalPrice: 60000,
    studentCommission: 5000,
    ownerRemainder: 55000,
    paymentMethod: "FIB",
    paymentStatus: "چاوەڕوانی پەسەندکردن",
    notes: "VIP مێزی سەروو تاڤگەکەمان دەوێت",
    createdAt: "2026-06-15"
  }
];

// ناوچە گەشتیارییە سەرەکییەکان
const REGIONS = [
  "گشت ناوچەکان",
  "دووکان",
  "کونە ماسی",
  "بێخاڵ",
  "گەلی عەلی بەگ",
  "بیارە",
  "هەورامان",
  "ڕواندز",
  "چنارۆک",
  "ئەحمەد ئاوا"
];

// تایبەتمەندییە هەڵبژێردراوەکان
const AMENITY_TAGS = [
  "کەپری سەر ئاو",
  "سایەبان و دارین",
  "مەنقەڵ و ئامێری کەباب",
  "کارەبای ۲۲۰ ڤۆڵت",
  "شوێنی مەلەکردن",
  "پارکینیگی تایبەت",
  "کانی سروشتی",
  "دیمەنی تاڤگە",
  "دەستشۆر و ئاودەست"
];

// کۆمەڵە وێنەی هەڵبژێردراوی کوالێتی بەرز بۆ هەڵبژاردن و گۆڕینی دیزاین
const CURATED_NATURE_GALLERY = [
  {
    id: "photo-1",
    title: "کەنار ئاوی زوڵاڵ و دۆڵی سەوز (دووکان / چەمی ڕێزان)",
    url: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1600&q=85",
    tags: ["کەنار ئاو", "تەم", "شاخاوی"],
    theme: "تەمی بەیانی و شاخی دڵڕفێن"
  },
  {
    id: "photo-2",
    title: "تاڤگەی خوڕەم و بەردینی شین (هاوشێوەی بێخاڵ و گەلی عەلی بەگ)",
    url: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1600&q=85",
    tags: ["تاڤگە", "فێنک", "ئاوی سازگار"],
    theme: "شینایی ئاو و تاڤگەی بەگوڕ"
  },
  {
    id: "photo-3",
    title: "کەپری دارینی مۆدێرن لە کەنار ئاو (VIP Cabin)",
    url: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1600&q=85",
    tags: ["کەپری دارین", "لوکس", "سەردەمیانە"],
    theme: "کەپری دارینی مۆدێرن بە ڕووناکی نەرم"
  },
  {
    id: "photo-4",
    title: "ڕووباری فیرۆزەیی و دارستانی فێنک (کونە ماسی)",
    url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=85",
    tags: ["ڕووبار", "شینی ئاسمانی", "دارستان"],
    theme: "ئاوی شینی ئاسمانی زوڵاڵ"
  },
  {
    id: "photo-5",
    title: "سەکۆی دارین و ئاوی هێمن لە سێبەری دارەکان",
    url: "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1600&q=85",
    tags: ["سەکۆ", "سێبەر", "ئارامی"],
    theme: "سێبەری چڕ و ئارامبەخش"
  },
  {
    id: "photo-6",
    title: "لووتکەی شاخی بەرز و ئاسمانی ساماڵی کوردستان (هەورامان)",
    url: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&q=85",
    tags: ["شاخ", "هەورامان", "ئاسمانی شین"],
    theme: "دیمەنی پانۆرامای شاخاوی"
  }
];
