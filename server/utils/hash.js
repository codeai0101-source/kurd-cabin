// ============================================================
// Kurd Cabin Security Utility - هاشکردنی وشەی نهێنی
// بەکارهێنانی کریپتۆگرافی ستانداردی PBKDF2 لەگەڵ Random Salt
// ============================================================
const crypto = require("crypto");

/**
 * دروستکردنی ها relacion بە شێوازێکی زۆر پارێزراو
 * Format: pbkdf2$salt$derivedKey
 */
function hashPassword(password) {
  if (!password) return "";
  const salt = crypto.randomBytes(16).toString("hex");
  const iterations = 10000;
  const keyLen = 64;
  const digest = "sha512";
  const hash = crypto.pbkdf2Sync(password, salt, iterations, keyLen, digest).toString("hex");
  return `pbkdf2$${salt}$${hash}`;
}

/**
 * پشکنینی وشەی نهێنی لەگەڵ ها relacion خەزنکراو
 * پشتگیری لە ها relacionی کۆن و نوێ دەکات بەبێ ئەوەی کەس داببڕێت
 */
function verifyPassword(inputPassword, storedHash) {
  if (!inputPassword || !storedHash) return false;

  // ئەگەر بە شێوازی PBKDF2 ها relacion کرابێت
  if (typeof storedHash === "string" && storedHash.startsWith("pbkdf2$")) {
    const parts = storedHash.split("$");
    if (parts.length !== 3) return false;
    const salt = parts[1];
    const originalHash = parts[2];
    const iterations = 10000;
    const keyLen = 64;
    const digest = "sha512";
    const hash = crypto.pbkdf2Sync(inputPassword, salt, iterations, keyLen, digest).toString("hex");
    return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(originalHash, "hex"));
  }

  // ئەگەر وشەی نهێنی سەرەتایی کۆن بێت (وەک 123 لە داتای سەرەتایی)
  return inputPassword === storedHash;
}

module.exports = {
  hashPassword,
  verifyPassword
};
