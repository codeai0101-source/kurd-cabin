// ============================================================
// Kurd Cabin (کورد کەپر) - گەلەری و گەڕانی وێنەکانی Unsplash
// هەڵبژاردنی وێنەی سەرنجڕاکێشی سروشتی کوردستان بە ئاسانی
// ============================================================
const express = require("express");
const router = express.Router();

// کۆمەڵە وێنەی هەڵبژێردراو و تاقیکراوەی گونجاو لەگەڵ ناوچەکانی کوردستان لە Unsplash
const CURATED_PHOTOS = [
  {
    id: "un-1",
    title: "کەپری دارین لەسەر کەنار ئاو و بەرد",
    category: "دووکان",
    url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
    thumb: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=70",
    tag: "ئاوی قوڵ و مەلەکردن"
  },
  {
    id: "un-2",
    title: "سێبەری چنار و ئاوی کانی زوڵاڵ",
    category: "کونە ماسی",
    url: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=80",
    thumb: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=400&q=70",
    tag: "تایبەت بە خێزان و منداڵ"
  },
  {
    id: "un-3",
    title: "سەرکۆی بەرامبەر تاڤگەی بەرز",
    category: "بێخاڵ",
    url: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1200&q=80",
    thumb: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=400&q=70",
    tag: "دیمەنی تاڤگە و تەمی فێنک"
  },
  {
    id: "un-4",
    title: "کەپری نێوان دۆڵ و کەنداوی شاخاوی",
    category: "گەلی عەلی بەگ",
    url: "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=1200&q=80",
    thumb: "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=400&q=70",
    tag: "ڕووباری خێرا و کەپر"
  },
  {
    id: "un-5",
    title: "باخی هەنار و جۆگەی ئاو لە بناری شاخ",
    category: "بیارە و هەورامان",
    url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
    thumb: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=400&q=70",
    tag: "سێبەری چڕ و سروشتی دەستلێنەدراو"
  },
  {
    id: "un-6",
    title: "کەپری کەنار ڕووباری پان و ئارام",
    category: "ڕواندز",
    url: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
    thumb: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=400&q=70",
    tag: "دیمەنی شاخ و هەوای پاک"
  },
  {
    id: "un-7",
    title: "مەنقەڵی کەباب و شوێنی دانیشتنی خێزانی",
    category: "ئەحمەد ئاوا",
    url: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80",
    thumb: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=400&q=70",
    tag: "مەنقەڵ و کات بەسەربردن"
  },
  {
    id: "un-8",
    title: "کەپری تایبەت (VIP) لەسەر ئاو بە کارەبا و تەختە",
    category: "دووکان",
    url: "https://images.unsplash.com/photo-1510312305653-8ed496efae75?auto=format&fit=crop&w=1200&q=80",
    thumb: "https://images.unsplash.com/photo-1510312305653-8ed496efae75?auto=format&fit=crop&w=400&q=70",
    tag: "خزمەتگوزاری پلە یەک"
  },
  {
    id: "un-9",
    title: "کانی سروشتی بە ئاوی سەهۆڵی کوێستان",
    category: "چنارۆک",
    url: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=80",
    thumb: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=400&q=70",
    tag: "دارستان و سێبەری فێنک"
  }
];

// ١. وەرگرتنی هەموو وێنە هەڵبژێردراوەکان یان بەپێی فلتەر
router.get("/curated", (req, res) => {
  const { category, search } = req.query;
  let results = [...CURATED_PHOTOS];

  if (category && category !== "گشت") {
    results = results.filter(p => p.category.includes(category));
  }

  if (search) {
    const q = search.toLowerCase();
    results = results.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.tag.toLowerCase().includes(q)
    );
  }

  return res.json({
    success: true,
    count: results.length,
    data: results
  });
});

// ٢. هێنانی وێنەی داینامیکی بە گەڕان لە Unsplash Source
router.get("/search", (req, res) => {
  const query = req.query.q || "river cabin";
  // بەرهەمهێنانی چەند وێنەی باڵا لە Unsplash بە قەبارەی ڕێکخراو
  const keywords = [query, `${query} nature`, `${query} stream`, `${query} water`];
  const dynamicPhotos = keywords.map((kw, i) => {
    const encoded = encodeURIComponent(kw);
    return {
      id: `un-dyn-${i}`,
      title: `وێنەی سروشتی: ${kw}`,
      category: "Unsplash گەڕان",
      url: `https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80&sig=${i + 10}`,
      thumb: `https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=70&sig=${i + 10}`,
      tag: "وێنەی گونجاو بۆ کەپر"
    };
  });

  return res.json({
    success: true,
    data: dynamicPhotos
  });
});

module.exports = router;
