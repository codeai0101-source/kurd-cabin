const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();

// دروستکردنی فۆڵدەری uploads ئەگەر بوونی نەبێت
const UPLOADS_DIR = path.join(__dirname, "..", "..", "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// ١. ئەپلۆدکردنی وێنە بە Base64 (POST /api/upload)
// ئەمە بەبێ multer کار دەکات - تەنها بە JSON
router.post("/", (req, res) => {
  try {
    const { imageData, fileName } = req.body;

    if (!imageData) {
      return res.status(400).json({ success: false, message: "تکایە وێنەیەک هەڵبژێرە" });
    }

    // لابردنی prefix (data:image/jpeg;base64,...) ئەگەر بوونی هەبێت
    const base64Data = imageData.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(base64Data, "base64");

    // دیاریکردنی جۆری فایل
    let ext = "jpg";
    if (imageData.includes("image/png")) ext = "png";
    else if (imageData.includes("image/webp")) ext = "webp";

    const finalName = fileName
      ? fileName.replace(/[^a-zA-Z0-9_\-\.]/g, "_")
      : `cabin-${Date.now()}.${ext}`;

    const filePath = path.join(UPLOADS_DIR, finalName);
    fs.writeFileSync(filePath, buffer);

    // دەگەڕێنێتەوە URL ی وێنەکە بۆ وێبسایت
    const imageUrl = `/uploads/${finalName}`;

    return res.status(201).json({
      success: true,
      message: "وێنەکە بە سەرکەوتوویی ئەپلۆدکرا",
      url: imageUrl,
      fileName: finalName
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە ئەپلۆدکردنی وێنە", error: err.message });
  }
});

// ٢. سڕینەوەی وێنە (DELETE /api/upload/:fileName)
router.delete("/:fileName", (req, res) => {
  try {
    const { fileName } = req.params;
    const filePath = path.join(UPLOADS_DIR, fileName);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return res.json({ success: true, message: "وێنەکە سڕایەوە" });
    }

    return res.status(404).json({ success: false, message: "وێنەکە نەدۆزرایەوە" });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە سڕینەوەی وێنە", error: err.message });
  }
});

module.exports = router;
