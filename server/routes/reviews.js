// ============================================================
// Kurd Cabin (کورد کەپر) - سیستەمی هەڵسەنگاندن و ڕای گەشتیاران
// ============================================================
const express = require("express");
const router = express.Router();
const { sql, getPool, isConnected, memoryStore } = require("../db");

// داتای سەرەتایی هەڵسەنگاندنەکان لە بیرگە (In-memory Fallback)
if (!memoryStore.reviews) {
  memoryStore.reviews = [
    {
      id: "rev-1",
      cabinId: "kc-1",
      customerName: "دانا ئەحمەد",
      rating: 5,
      comment: "شوێنەکە لە ڕاستیدا لە وێنەکان زۆر فێنک تر و جوانترە! ئاوی دووکان زۆر خاوێن بوو و کاک کاوەش زۆر بەڕێز بوو.",
      createdAt: "2026-06-12"
    },
    {
      id: "rev-2",
      cabinId: "kc-1",
      customerName: "شێنێ عوسمان",
      rating: 5,
      comment: "کەپری شووشەییەکە زۆر تایبەتە بۆ خێزان. کارەبا بەردەوام بوو و مەنقەڵەکەش ئامادە کرابوو.",
      createdAt: "2026-06-15"
    },
    {
      id: "rev-3",
      cabinId: "kc-2",
      customerName: "بەهزاد ڕەزا",
      rating: 5,
      comment: "ئاوی کانی کونە ماسی تەواو فێنکە و بۆ منداڵ زۆر سەلامەتە، منداڵەکانم زۆر دڵخۆش بوون.",
      createdAt: "2026-06-17"
    },
    {
      id: "rev-4",
      cabinId: "kc-3",
      customerName: "کاروان سەلاح",
      rating: 5,
      comment: "تاڤگەی بێخاڵ تەمی فێنکی هەیە لەم گەرمایەدا. کەپرەکە زۆر خاوێن و خزمەتگوزاری VIP بوو.",
      createdAt: "2026-06-18"
    }
  ];
}

// ١. وەرگرتنی هەڵسەنگاندنەکانی کەپرێک (GET /api/reviews/:cabinId)
router.get("/:cabinId", async (req, res) => {
  try {
    const { cabinId } = req.params;

    if (isConnected()) {
      const pool = getPool();
      const result = await pool.request()
        .input("cabinId", sql.VarChar, cabinId)
        .query("SELECT * FROM Reviews WHERE cabinId = @cabinId ORDER BY createdAt DESC");

      const reviews = result.recordset;
      const count = reviews.length;
      const avg = count > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1))
        : 5.0;

      return res.json({
        success: true,
        cabinId,
        averageRating: avg,
        reviewsCount: count,
        data: reviews
      });
    }

    // In-memory fallback
    const cabinReviews = memoryStore.reviews.filter(r => r.cabinId === cabinId);
    const count = cabinReviews.length;
    const avg = count > 0
      ? Number((cabinReviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1))
      : 5.0;

    return res.json({
      success: true,
      cabinId,
      averageRating: avg,
      reviewsCount: count,
      data: cabinReviews
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە وەرگرتنی هەڵسەنگاندنەکان", error: err.message });
  }
});

// ٢. زیادکردنی هەڵسەنگاندنی نوێ (POST /api/reviews)
router.post("/", async (req, res) => {
  try {
    const { cabinId, customerName, rating, comment } = req.body;

    if (!cabinId || !customerName || !rating || !comment) {
      return res.status(400).json({ success: false, message: "تکایە هەموو خانەکان پڕبکەرەوە" });
    }

    const numRating = Math.min(5, Math.max(1, Number(rating)));
    const newId = `rev-${Date.now()}`;
    const nowIso = new Date().toISOString().split("T")[0];

    const newReview = {
      id: newId,
      cabinId,
      customerName: customerName.trim(),
      rating: numRating,
      comment: comment.trim(),
      createdAt: nowIso
    };

    if (isConnected()) {
      const pool = getPool();
      // پاشەکەوتکردن لە خشتەی Reviews
      await pool.request()
        .input("id", sql.VarChar, newReview.id)
        .input("cabinId", sql.VarChar, newReview.cabinId)
        .input("customerName", sql.NVarChar, newReview.customerName)
        .input("rating", sql.Int, newReview.rating)
        .input("comment", sql.NVarChar, newReview.comment)
        .query(`
          INSERT INTO Reviews (id, cabinId, customerName, rating, comment)
          VALUES (@id, @cabinId, @customerName, @rating, @comment)
        `);

      // دووبارە هەژمارکردنەوەی تێکڕای نمرە و ژمارەی هەڵسەنگاندن بۆ کەپرەکە
      const statsRes = await pool.request()
        .input("cabinId", sql.VarChar, cabinId)
        .query("SELECT COUNT(*) AS totalCount, AVG(CAST(rating AS FLOAT)) AS avgRating FROM Reviews WHERE cabinId = @cabinId");

      const totalCount = statsRes.recordset[0].totalCount;
      const avgRating = Number(statsRes.recordset[0].avgRating.toFixed(1));

      // نوێکردنەوە لە خشتەی کەپرەکان
      await pool.request()
        .input("cabinId", sql.VarChar, cabinId)
        .input("rating", sql.Decimal(3, 2), avgRating)
        .input("reviewsCount", sql.Int, totalCount)
        .query("UPDATE Cabins SET rating = @rating, reviewsCount = @reviewsCount WHERE id = @cabinId");

      return res.status(201).json({
        success: true,
        message: "هەڵسەنگاندنەکەت بە سەرکەوتوویی تۆمارکرا! سوپاس بۆ بەشداریکردنت 🌟",
        data: newReview,
        updatedRating: avgRating,
        totalReviews: totalCount
      });
    }

    // In-memory
    memoryStore.reviews.unshift(newReview);
    const cabinReviews = memoryStore.reviews.filter(r => r.cabinId === cabinId);
    const totalCount = cabinReviews.length;
    const avgRating = Number((cabinReviews.reduce((sum, r) => sum + r.rating, 0) / totalCount).toFixed(1));

    // نوێکردنەوە لە لیستی کەپرەکان
    const cabin = memoryStore.cabins.find(c => c.id === cabinId);
    if (cabin) {
      cabin.rating = avgRating;
      cabin.reviewsCount = totalCount;
    }

    return res.status(201).json({
      success: true,
      message: "هەڵسەنگاندنەکەت بە سەرکەوتوویی تۆمارکرا! سوپاس بۆ بەشداریکردنت 🌟",
      data: newReview,
      updatedRating: avgRating,
      totalReviews: totalCount
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە تۆمارکردنی هەڵسەنگاندن", error: err.message });
  }
});

module.exports = router;
