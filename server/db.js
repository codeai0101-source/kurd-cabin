// ============================================================
// Kurd Cabin Backend - پەیوەندی بە بنکەدراوەی SQL Server
// ============================================================
const sql = require("mssql");
require("dotenv").config();

const dbConfig = {
  user: process.env.DB_USER || "sa",
  password: process.env.DB_PASSWORD || "YourStrongPassword123",
  server: process.env.DB_SERVER || "localhost",
  database: process.env.DB_DATABASE || "KurdCabinDB",
  port: parseInt(process.env.DB_PORT || "1433"),
  options: {
    encrypt: false, // بۆ لۆکاڵ سێرڤەر False دەبێت
    trustServerCertificate: true,
    enableArithAbort: true
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
};

let pool = null;
let isConnected = false;

// زانیاری لە بیرگە (In-Memory Fallback) کاتێک SQL Server هێشتا دەستی پێنەکردووە
let memoryStore = {
  owners: [
    {
      id: "owner-1",
      name: "بەڕێوەبەری کورد کەپر (ژمارەی فەرمی)",
      phone: "07708425532",
      password: "123",
      region: "دووکان",
      fibAccount: "FIB-9872-DUKAN",
      fastPayAccount: "07708425532",
      totalEarnings: 360000,
      hostedGuestsCount: 68,
      rating: 4.95
    }
  ],
  cabins: [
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
        "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=1000&q=80"
      ],
      description: "کەپرێکی دارینی بەرز لەسەر بەفراوی ڕووباری دووکان، خاوەنی بەردی تایبەت بە نوقمبوون لە ئاوەکە، کارەبای بەردەوام بۆ ساردکەرەوە و بەفرگر، مەنقەڵی گەورەی کەباب و مێزی خێزانی لەژێر سێبەری دارەکانی قەراغ ئاو.",
      amenities: ["کەپری سەر ئاو", "سایەبان و دارین", "مەنقەڵ و ئامێری کەباب", "کارەبای ۲۲۰ ڤۆڵت", "شوێنی مەلەکردن", "پارکینیگی تایبەت"],
      rules: ["پاراستنی پاکوخاوێنی شوێنەکە و ژینگە ئەرکی هەمووانە", "کاتی وەرگرتنی کەپر: ٨:٠٠ی بەیانی تا ٧:٣٠ی ئێوارە"],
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
      waterFeature: "ئاوی کانی (تەنک و سەلامەت بۆ منداڵ)",
      price: 35000,
      capacity: 8,
      rating: 4.8,
      reviewsCount: 29,
      isVip: false,
      ownerId: "owner-1",
      ownerName: "مام عەلی کۆنەماسی",
      ownerPhone: "07708425532",
      ownerFib: "FIB-4412-MASI",
      image: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1000&q=80",
      gallery: ["https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1000&q=80"],
      description: "تایبەت بە خێزان! لەژێر سێبەری چنارە دێرینەکانی کونە ماسی، ئاوی کانی زوڵاڵ لە بەردەم قاچەکانتان دەڕوات، زۆر ئارام و خاوێن.",
      amenities: ["کانی سروشتی", "گونجاو بۆ منداڵ", "سێبەری چنار", "مەنقەڵ و ئامێری کەباب", "دەستشۆر و ئاودەست"],
      rules: ["تەنها تایبەتە بە خێزان", "کاتی وەرگرتن: ٨:٣٠ی بەیانی تا ٧:٠٠ی ئێوارە"],
      coordinates: "35.7867, 45.4111",
      locationUrl: "https://www.google.com/maps/search/?api=1&query=35.7867,45.4111",
      locationDescription: "شارباژێڕ، سەر ڕێگای کونە ماسی، ناو باخەکانی بەرامبەر پردە کۆنەکە",
      status: "active"
    },
    {
      id: "kc-3",
      name: "سەرکۆی تاڤگەی بێخاڵ VIP",
      region: "بێخاڵ",
      governorate: "هەولێر",
      waterFeature: "دیمەنی تاڤگە و تەمی فێنک",
      price: 60000,
      capacity: 15,
      rating: 5.0,
      reviewsCount: 56,
      isVip: true,
      ownerId: "owner-1",
      ownerName: "کاک ڕێبین بێخاڵی",
      ownerPhone: "07708425532",
      ownerFib: "FIB-7711-BEKHAL",
      image: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1000&q=80",
      gallery: ["https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1000&q=80"],
      description: "سەرکۆیەکی گەورەی پلە یەک ڕێک بەرامبەر دڵۆپە بەفرینەکانی تاڤگەی بێخاڵ لە سۆران. خزمەتگوزاری تایبەتی هێنانی کەباب و ماسی و چای خەڵووز.",
      amenities: ["کەپری سەر ئاو", "دیمەنی تاڤگە", "خزمەتگوزاری VIP", "مەنقەڵ و ئامێری کەباب", "کارەبای ۲۲۰ ڤۆڵت"],
      rules: ["کاتی وەرگرتن: ٩:٠٠ی بەیانی تا ٨:٠٠ی شەو"],
      coordinates: "36.6186, 44.4961",
      locationUrl: "https://www.google.com/maps/search/?api=1&query=36.6186,44.4961",
      locationDescription: "سۆران، سەیرانگای بێخاڵ، ڕیزی دووەمی سەرکۆکانی کەنار تاڤگە",
      status: "active"
    }
  ],
  bookings: [
    {
      id: "KC-RES-101",
      cabinId: "kc-1",
      cabinName: "کەپری شووشەیی سەر ئاوی دووکان #4",
      cabinRegion: "دووکان",
      customerName: "ئارام مەحموود",
      customerPhone: "07708425532",
      guestsCount: 8,
      bookingDate: "2026-06-18",
      totalPrice: 45000,
      studentCommission: 5000,
      ownerRemainder: 40000,
      paymentMethod: "FastPay",
      paymentStatus: "پەسەندکراو",
      notes: "بە خێزانەوە دێین، تکایە مەنقەڵی ئامادە بێت",
      createdAt: "2026-06-14"
    }
  ],
  studentSettings: {
    studentName: "خوێندکاری زانکۆ (بەڕێوەبەری کورد کەپر)",
    university: "زانکۆی کوردستان",
    adminPin: "2026",
    fastPayNumber: "0770 842 5532",
    fibAccount: "FIB-STUDENT-2026",
    zainCashNumber: "0770 842 5532",
    commissionPerBooking: 5000,
    vipSubscriptionPrice: 25000
  }
};

async function connectDB() {
  try {
    pool = await sql.connect(dbConfig);
    isConnected = true;
    console.log("✅ بەستنەوە بە Microsoft SQL Server بە سەرکەوتوویی ئەنجامدرا (KurdCabinDB)");
    return pool;
  } catch (err) {
    isConnected = false;
    console.warn("⚠️ ناتوانرا پەیوەندی بە SQL Server بکرێت: " + err.message);
    console.log("ℹ️ سیستەمەکە کار دەکات بە In-Memory Data Fallback تاوەکو SQL Server دادەگیرسێنیت.");
    return null;
  }
}

module.exports = {
  sql,
  getPool: () => pool,
  isConnected: () => isConnected,
  connectDB,
  memoryStore
};
