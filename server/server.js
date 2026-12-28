// ============================================================
// Kurd Cabin (کورد کەپر) - سێرڤەری سەرەکی Node.js API
// ============================================================
const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const { connectDB, sql, getPool, isConnected, memoryStore } = require("./db");
const { requireRole } = require("./utils/auth");
const cabinsRouter = require("./routes/cabins");
const bookingsRouter = require("./routes/bookings");
const ownersRouter = require("./routes/owners");
const adminRouter = require("./routes/admin");
const uploadRouter = require("./routes/upload");
const notifyRouter = require("./routes/notify");
const reviewsRouter = require("./routes/reviews");
const unsplashRouter = require("./routes/unsplash");
const paymentsRouter = require("./routes/payments");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.disable("x-powered-by"); // شاردنەوەی ناوی Express بۆ ئەوەی هێرشبەران نەیبینن

// هێدەرە ئەمنییە سەرەکییەکان (HTTP Security Headers)
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  next();
});

// پاراستن لە هێرشی DDoS و داواکاری نائاسایی زۆر (Rate Limiting)
const ipRequestCounts = new Map();
const RATE_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 200;

app.use((req, res, next) => {
  const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "local";
  const now = Date.now();
  const clientData = ipRequestCounts.get(ip) || { count: 0, resetTime: now + RATE_WINDOW_MS };

  if (now > clientData.resetTime) {
    clientData.count = 1;
    clientData.resetTime = now + RATE_WINDOW_MS;
  } else {
    clientData.count++;
  }

  ipRequestCounts.set(ip, clientData);

  if (clientData.count > MAX_REQUESTS_PER_WINDOW) {
    return res.status(429).json({
      success: false,
      message: "داواکارییەکانت زۆر خێران! تکایە کەمێک چاوەڕێ بکە (Rate Limit Protection)"
    });
  }

  next();
});

app.use(cors()); // ڕێگەدان بە پەیوەندی لە هەموو لۆکاڵ هۆست یان مۆبایلەوە
app.use(express.json({ limit: "10mb" })); // زیادکردنی limit بۆ ئەپلۆدی وێنە

// ڕێڕەوی فایلە جێگیرەکانی وێبسایت (Frontend) بۆ ئەوەی ڕاستەوخۆ لەسەر مۆبایلیش بکرێتەوە
app.use(express.static(path.join(__dirname, "..")));

// خزمەتگوزاری فۆڵدەری uploads بۆ وێنەکان
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

// تۆمارکردنی ڕێڕەوەکانی API
app.use("/api/cabins", cabinsRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/owners", ownersRouter);
app.use("/api/admin", adminRouter);
app.use("/api/upload", uploadRouter);
app.use("/api/notify", notifyRouter);
app.use("/api/reviews", reviewsRouter);
app.use("/api/unsplash", unsplashRouter);
app.use("/api/payments", paymentsRouter);

// چاودێریکردنی هەڵە و تێلێمێتری (Telemetry & Error Logs)
function scrubTelemetryPII(str) {
  return String(str || "")
    .slice(0, 950)
    .replace(/\b(?:\+?964|0)?7\d{8,10}\b/g, "[PHONE]")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]");
}

app.post("/api/telemetry/error", async (req, res) => {
  const b = req.body || {};
  const level = ["error", "warn", "perf"].includes(b.level) ? b.level : "error";
  const message = scrubTelemetryPII(b.message);
  const source = String(b.source || "").slice(0, 280);
  const userAgent = String(req.headers["user-agent"] || "").slice(0, 280);
  const id = "ERR-" + Date.now().toString(36).toUpperCase();
  if (isConnected()) {
    try {
      await getPool().request()
        .input("id", sql.NVarChar, id)
        .input("level", sql.NVarChar, level)
        .input("message", sql.NVarChar, message)
        .input("source", sql.NVarChar, source)
        .input("userAgent", sql.NVarChar, userAgent)
        .query("INSERT INTO ErrorLogs (id, level, message, source, userAgent) VALUES (@id, @level, @message, @source, @userAgent)");
      return res.status(201).json({ success: true, stored: true, id });
    } catch (_) {
      return res.json({ success: true, stored: false });
    }
  }
  memoryStore.errorLogs = memoryStore.errorLogs || [];
  memoryStore.errorLogs.unshift({ id, level, message, source, user_agent: userAgent, created_at: new Date().toISOString() });
  memoryStore.errorLogs = memoryStore.errorLogs.slice(0, 50);
  return res.status(201).json({ success: true, stored: true, id });
});

app.get("/api/telemetry/errors", requireRole(["admin"]), async (req, res) => {
  if (isConnected()) {
    try {
      const r = await getPool().request().query("SELECT TOP 50 id, level, message, source, userAgent AS user_agent, createdAt AS created_at FROM ErrorLogs ORDER BY createdAt DESC");
      return res.json({ success: true, data: r.recordset || [] });
    } catch (_) {
      return res.json({ success: true, data: [] });
    }
  }
  return res.json({ success: true, data: memoryStore.errorLogs || [] });
});

// Health Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    name: "Kurd Cabin API",
    version: "1.1.0",
    time: new Date().toISOString(),
    endpoints: {
      cabins: "/api/cabins",
      bookings: "/api/bookings",
      owners: "/api/owners",
      admin: "/api/admin",
      upload: "/api/upload",
      notify: "/api/notify"
    },
    message: "سێرڤەری کورد کەپر بە باشی کار دەکات 🏕️🌊"
  });
});

// ئەگەر پەڕەیەک نەدۆزرایەوە لە ڕێگای ئاسایی، index.html پیشان بدە
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "index.html"));
});

// دەستپێکردنی سێرڤەر
app.listen(PORT, "0.0.0.0", async () => {
  console.log("==================================================");
  console.log(`🚀 سێرڤەری کورد کەپر دەستی پێکرد لەسەر پۆڕتی: ${PORT}`);
  console.log(`🌐 لینکی کۆمپیوتەرەکەت: http://localhost:${PORT}`);
  console.log(`📱 لەسەر مۆبایلیش دەتوانیت لە ڕێگەی ئایپی لۆکاڵ بیکەیتەوە`);
  console.log(`📡 ئاگادارکردنەوەی واتسئەپ: /api/notify/booking`);
  console.log(`📷 ئەپلۆدی وێنە: /api/upload`);
  console.log("==================================================");

  // هەوڵدان بۆ بەستنەوەی SQL Server
  await connectDB();
});
