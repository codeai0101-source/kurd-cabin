const express = require("express");
const router = express.Router();

// ============================================================
// سیستەمی ئاگادارکردنەوەی واتسئەپ بۆ خاوەن کەپرەکان
// ============================================================

// ١. ناردنی ئاگادارکردنەوەی حجزی نوێ بۆ خاوەن کەپر (POST /api/notify/booking)
// ئەمە لینکی واتسئەپ دەکاتەوە بۆ ناردنی ئۆتۆماتیکی بەبێ API Key
router.post("/booking", (req, res) => {
  try {
    const { ownerPhone, ownerName, customerName, cabinName, bookingDate, guestsCount, totalPrice } = req.body;

    if (!ownerPhone || !customerName || !cabinName) {
      return res.status(400).json({ success: false, message: "زانیاری ناتەواوە" });
    }

    // پاککردنی ژمارەی مۆبایل
    let cleanPhone = ownerPhone.replace(/\s+/g, "").replace(/^0/, "964");
    if (!cleanPhone.startsWith("964")) {
      cleanPhone = "964" + cleanPhone;
    }

    // دروستکردنی نامەی واتسئەپ بە کوردی
    const message = [
      `🏕️ *حجزێکی نوێت بۆ هات - کورد کەپر* 🏕️`,
      ``,
      `سڵاو ${ownerName || "خاوەن کەپری بەڕێز"}،`,
      ``,
      `🎫 *زانیاری حجزەکە:*`,
      `👤 ناوی گەشتیار: *${customerName}*`,
      `🏠 کەپرەکە: ${cabinName}`,
      `📅 بەرواری حجز: ${bookingDate || "دیاری نەکراوە"}`,
      `👥 ژمارەی میوان: ${guestsCount || "نادیارە"} کەس`,
      `💰 کۆی نرخ: ${Number(totalPrice || 0).toLocaleString()} د.ع`,
      ``,
      `✅ تکایە کاتت بسڕ بۆ ئامادەکردنی شوێنەکە.`,
      ``,
      `ئەم نامەیە لەلایەن پلاتفۆرمی *کورد کەپر*ـەوە ناردراوە.`,
      `🌐 kurd-cabin.com`
    ].join("\n");

    // دروستکردنی بەستەری واتسئەپ
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

    return res.json({
      success: true,
      message: "بەستەری ئاگادارکردنەوەی واتسئەپ ئامادەیە",
      whatsappUrl: whatsappUrl,
      phone: cleanPhone,
      formattedMessage: message
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە دروستکردنی ئاگادارکردنەوە", error: err.message });
  }
});

// ٢. ناردنی نامەی بەخێرهاتن بۆ خاوەن کەپری نوێ (POST /api/notify/welcome)
router.post("/welcome", (req, res) => {
  try {
    const { ownerPhone, ownerName, region } = req.body;

    let cleanPhone = (ownerPhone || "").replace(/\s+/g, "").replace(/^0/, "964");
    if (!cleanPhone.startsWith("964")) cleanPhone = "964" + cleanPhone;

    const message = [
      `🎉 *بەخێربێیت بۆ خێزانی کورد کەپر!* 🎉`,
      ``,
      `${ownerName || "خاوەن کەپری بەڕێز"} گیان،`,
      `ئەژمارەکەت بە سەرکەوتوویی دروستکرا لە ناوچەی *${region || "کوردستان"}*!`,
      ``,
      `📱 ئێستا دەتوانیت:`,
      `✅ کەپرەکانت لە پۆرتالەکەتدا زیاد بکەیت`,
      `✅ حجزەکانی گەشتیاران ببینیت`,
      `✅ داهاتەکانت شوێنبکەیتەوە`,
      ``,
      `🌐 kurd-cabin.com`,
      ``,
      `ئەگەر هیچ پرسیارت هەبوو، بمنووسەرەوە 🙏`
    ].join("\n");

    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

    return res.json({
      success: true,
      whatsappUrl: whatsappUrl,
      formattedMessage: message
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە", error: err.message });
  }
});

module.exports = router;
