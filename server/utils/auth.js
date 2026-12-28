// ============================================================
// Kurd Cabin Security - HMAC-SHA256 Token Auth Middleware
// ============================================================
const crypto = require("crypto");

const APP_SECRET = process.env.APP_SECRET || "KurdCabin_Node_2026_Change_In_Env_Secret_!@#";

function issueToken(payload, ttlSeconds = 7200) {
  const full = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const data = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = crypto.createHmac("sha256", APP_SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [data, sig] = token.split(".", 2);
  const expected = crypto.createHmac("sha256", APP_SECRET).update(data).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (!decoded.exp || Math.floor(Date.now() / 1000) > decoded.exp) return null;
    return decoded;
  } catch {
    return null;
  }
}

function requireRole(roles) {
  return (req, res, next) => {
    const hdr = req.headers.authorization || "";
    const match = hdr.match(/^Bearer\s+(\S+)$/i);
    const user = match ? verifyToken(match[1]) : null;
    if (!user || !roles.includes(user.role)) {
      return res.status(401).json({
        success: false,
        message: "دەسەڵاتت نییە! تکایە سەرەتا بچۆ ژوورەوە."
      });
    }
    req.authUser = user;
    next();
  };
}

module.exports = { issueToken, verifyToken, requireRole };
