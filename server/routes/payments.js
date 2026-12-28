const crypto = require("crypto");
const express = require("express");
const router = express.Router();
const { sql, getPool, isConnected, memoryStore } = require("../db");

const ADMIN_WA = process.env.ADMIN_WHATSAPP_NUMBER || "9647708425532";
const WEBHOOK_SECRET = process.env.PAYMENT_WEBHOOK_SECRET || "KurdCabin_Webhook_Change_This_Secret_2026";

memoryStore.paymentTransactions = memoryStore.paymentTransactions || [];

// POST /api/payments/initiate
router.post("/initiate", async (req, res) => {
  const { bookingId, provider = "fib", amountIqd = 5000 } = req.body || {};
  if (!bookingId) {
    return res.status(400).json({ success: false, message: "bookingId پێویستە" });
  }
  const cleanProvider = ["fib", "fastpay", "zaincash", "manual"].includes(String(provider).toLowerCase())
    ? String(provider).toLowerCase()
    : "fib";
  const txId = "TX-" + crypto.randomBytes(5).toString("hex");
  const waMsg = `سڵاو کورد کەپر، دەمەوێت پێشەکی حجزەکەم (${bookingId}) بە بڕی ${Number(amountIqd).toLocaleString()} د.ع لە ڕێگەی ${cleanProvider} پشتڕاست بکەمەوە.`;

  memoryStore.paymentTransactions.unshift({
    id: txId,
    bookingId,
    provider: cleanProvider,
    providerTxId: txId,
    amountIqd: Number(amountIqd),
    status: "pending",
    updatedAt: new Date().toISOString()
  });

  return res.json({
    success: true,
    mode: "manual_qr_fallback",
    provider: cleanProvider,
    txId,
    account: "0770 842 5532",
    amountIqd: Number(amountIqd),
    whatsappConfirmUrl: `https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(waMsg)}`
  });
});

// POST /api/payments/webhook (HMAC-SHA256 verified + idempotent)
router.post("/webhook", async (req, res) => {
  const sig = String(req.headers["x-kurdcabin-signature"] || "").trim();
  const rawBody = JSON.stringify(req.body || {});
  const expected = crypto.createHmac("sha256", WEBHOOK_SECRET).update(rawBody).digest("hex");
  if (!sig || sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return res.status(401).json({ success: false, message: "Invalid webhook signature" });
  }

  const { bookingId, providerTxId, provider = "fib", status = "PAID", amountIqd = 5000 } = req.body || {};
  if (!bookingId || !providerTxId) {
    return res.status(400).json({ success: false, message: "bookingId and providerTxId required" });
  }
  const normalizedStatus = String(status).toUpperCase() === "PAID" ? "paid" : "failed";

  const existing = memoryStore.paymentTransactions.find((t) => t.providerTxId === providerTxId);
  if (existing && existing.status === "paid") {
    return res.json({ success: true, idempotent: true, status: "paid" });
  }

  if (existing) {
    existing.status = normalizedStatus;
    existing.updatedAt = new Date().toISOString();
  } else {
    memoryStore.paymentTransactions.unshift({
      id: "TX-" + crypto.randomBytes(5).toString("hex"),
      bookingId,
      provider,
      providerTxId,
      amountIqd: Number(amountIqd),
      status: normalizedStatus,
      updatedAt: new Date().toISOString()
    });
  }

  if (normalizedStatus === "paid") {
    if (isConnected()) {
      try {
        await getPool().request()
          .input("id", sql.VarChar, bookingId)
          .input("status", sql.NVarChar, "پەسەندکراو (پارەدراو بە ئۆنلاین)")
          .query("UPDATE Bookings SET paymentStatus = @status WHERE id = @id");
      } catch (_) {}
    } else {
      const b = (memoryStore.bookings || []).find((x) => x.id === bookingId);
      if (b) b.paymentStatus = "پەسەندکراو (پارەدراو بە ئۆنلاین)";
    }
  }

  return res.json({ success: true, bookingId, status: normalizedStatus });
});

// GET /api/payments/status/:bookingId
router.get("/status/:bookingId", (req, res) => {
  const tx = (memoryStore.paymentTransactions || []).find((t) => t.bookingId === req.params.bookingId) || null;
  return res.json({ success: true, transaction: tx });
});

module.exports = router;
