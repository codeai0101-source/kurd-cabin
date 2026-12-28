const express = require("express");
const router = express.Router();
const { sql, getPool, isConnected, memoryStore } = require("../db");
const { requireRole } = require("../utils/auth");

// ٠. بەروارە گیراوەکانی کەپرێکی دیاریکراو (بەبێ زانیاری کەسی)
router.get("/availability", async (req, res) => {
  try {
    const { cabinId } = req.query;
    if (!cabinId) {
      return res.status(400).json({ success: false, message: "cabinId پێویستە" });
    }
    if (isConnected()) {
      const pool = getPool();
      const result = await pool.request()
        .input("cabinId", sql.VarChar, cabinId)
        .query("SELECT CONVERT(VARCHAR(10), bookingDate, 23) AS bookingDate FROM Bookings WHERE cabinId = @cabinId ORDER BY bookingDate ASC");
      return res.json({ success: true, cabinId, bookedDates: result.recordset.map(r => r.bookingDate) });
    }
    const bookedDates = memoryStore.bookings
      .filter(b => b.cabinId === cabinId)
      .map(b => b.bookingDate);
    return res.json({ success: true, cabinId, bookedDates });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە پشکنینی بەردەستبوون" });
  }
});

// ١. وەرگرتنی لیستی حجزەکان (GET /api/bookings) - تەنها بۆ ئەدمین یان خاوەن کەپر (هەرگیز بۆ گەشتیاران هەمووی پیشان نادات)
router.get("/", requireRole(["admin", "owner"]), async (req, res) => {
  try {
    const scopedOwnerId = req.authUser.role === "owner" ? req.authUser.id : req.query.ownerId;

    if (isConnected()) {
      const pool = getPool();
      let query = `
        SELECT b.*, c.ownerId, c.name AS fullCabinName
        FROM Bookings b
        JOIN Cabins c ON b.cabinId = c.id
      `;
      const request = pool.request();
      if (scopedOwnerId) {
        query += " WHERE c.ownerId = @ownerId";
        request.input("ownerId", sql.VarChar, scopedOwnerId);
      }
      query += " ORDER BY b.createdAt DESC";
      const result = await request.query(query);
      return res.json({ success: true, count: result.recordset.length, data: result.recordset });
    }

    // In-memory fallback
    let bookings = [...memoryStore.bookings];
    if (scopedOwnerId) {
      const ownerCabinIds = memoryStore.cabins.filter(c => c.ownerId === scopedOwnerId).map(c => c.id);
      bookings = bookings.filter(b => ownerCabinIds.includes(b.cabinId));
    }
    return res.json({ success: true, count: bookings.length, data: bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە وەرگرتنی حجزەکان" });
  }
});

// ٢. ئەنجامدانی حجزی نوێ لەلایەن گەشتیارەوە (POST /api/bookings)
router.post("/", async (req, res) => {
  try {
    const {
      cabinId, cabinName, cabinRegion,
      customerName, customerPhone,
      guestsCount, bookingDate,
      totalPrice, paymentMethod, notes
    } = req.body;

    if (!cabinId || !customerName || !customerPhone || !bookingDate || !totalPrice) {
      return res.status(400).json({ success: false, message: "تکایە هەموو زانیارییەکانی حجز پڕبکەرەوە" });
    }

    // پشکنینی ڕێکخستنی کۆمسیۆنی خوێندکار
    let commission = 5000;
    if (isConnected()) {
      const pool = getPool();
      const setRes = await pool.request().query("SELECT TOP 1 commissionPerBooking FROM StudentSettings");
      if (setRes.recordset.length > 0) {
        commission = Number(setRes.recordset[0].commissionPerBooking);
      }
    } else if (memoryStore.studentSettings && memoryStore.studentSettings.commissionPerBooking) {
      commission = Number(memoryStore.studentSettings.commissionPerBooking);
    }

    const priceNum = Number(totalPrice);
    const ownerRem = Math.max(0, priceNum - commission);
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const newBookingId = `KC-RES-${Date.now().toString().slice(-4)}${randomSuffix}`;

    const newBooking = {
      id: newBookingId,
      cabinId,
      cabinName: cabinName || "کەپری کوردستان",
      cabinRegion: cabinRegion || "کوردستان",
      customerName,
      customerPhone,
      guestsCount: Number(guestsCount) || 2,
      bookingDate,
      totalPrice: priceNum,
      studentCommission: commission,
      ownerRemainder: ownerRem,
      paymentMethod: paymentMethod || "کاش لە شوێنەکە",
      paymentStatus: "چاوەڕوانی پەسەندکردن",
      notes: notes || "",
      createdAt: new Date().toISOString().split("T")[0]
    };

    if (isConnected()) {
      const pool = getPool();
      const tx = new sql.Transaction(pool);
      try {
        await tx.begin();
        const lockReq = new sql.Request(tx);
        const existing = await lockReq
          .input("cabinId", sql.VarChar, newBooking.cabinId)
          .input("bookingDate", sql.Date, newBooking.bookingDate)
          .query("SELECT id FROM Bookings WITH (UPDLOCK, HOLDLOCK) WHERE cabinId = @cabinId AND bookingDate = @bookingDate");

        if (existing.recordset.length > 0) {
          await tx.rollback();
          return res.status(409).json({
            success: false,
            code: "DATE_ALREADY_BOOKED",
            message: "ئەم کەپرە لەم بەروارەدا پێشتر حجز کراوە! تکایە بەروارێکی تر هەڵبژێرە."
          });
        }

        const insReq = new sql.Request(tx);
        await insReq
          .input("id", sql.VarChar, newBooking.id)
          .input("cabinId", sql.VarChar, newBooking.cabinId)
          .input("cabinName", sql.NVarChar, newBooking.cabinName)
          .input("cabinRegion", sql.NVarChar, newBooking.cabinRegion)
          .input("customerName", sql.NVarChar, newBooking.customerName)
          .input("customerPhone", sql.VarChar, newBooking.customerPhone)
          .input("guestsCount", sql.Int, newBooking.guestsCount)
          .input("bookingDate", sql.Date, newBooking.bookingDate)
          .input("totalPrice", sql.Decimal(18, 2), newBooking.totalPrice)
          .input("studentCommission", sql.Decimal(18, 2), newBooking.studentCommission)
          .input("ownerRemainder", sql.Decimal(18, 2), newBooking.ownerRemainder)
          .input("paymentMethod", sql.NVarChar, newBooking.paymentMethod)
          .input("paymentStatus", sql.NVarChar, newBooking.paymentStatus)
          .input("notes", sql.NVarChar, newBooking.notes)
          .query(`
            INSERT INTO Bookings (id, cabinId, cabinName, cabinRegion, customerName, customerPhone, guestsCount, bookingDate, totalPrice, studentCommission, ownerRemainder, paymentMethod, paymentStatus, notes)
            VALUES (@id, @cabinId, @cabinName, @cabinRegion, @customerName, @customerPhone, @guestsCount, @bookingDate, @totalPrice, @studentCommission, @ownerRemainder, @paymentMethod, @paymentStatus, @notes)
          `);
        await tx.commit();
      } catch (txErr) {
        try { await tx.rollback(); } catch (_) {}
        if (txErr && (txErr.number === 2627 || txErr.number === 2601)) {
          return res.status(409).json({
            success: false,
            code: "DATE_ALREADY_BOOKED",
            message: "ئەم کەپرە لەم بەروارەدا پێشتر حجز کراوە! تکایە بەروارێکی تر هەڵبژێرە."
          });
        }
        throw txErr;
      }
    } else {
      const conflict = memoryStore.bookings.some(
        b => b.cabinId === newBooking.cabinId && b.bookingDate === newBooking.bookingDate
      );
      if (conflict) {
        return res.status(409).json({
          success: false,
          code: "DATE_ALREADY_BOOKED",
          message: "ئەم کەپرە لەم بەروارەدا پێشتر حجز کراوە! تکایە بەروارێکی تر هەڵبژێرە."
        });
      }
      memoryStore.bookings.unshift(newBooking);
    }

    return res.status(201).json({
      success: true,
      message: "حجزەکەت بە سەرکەوتوویی تۆمارکرا",
      data: newBooking
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە تۆمارکردنی حجز", error: err.message });
  }
});

// ٣. گۆڕینی دۆخی حجز (پەسەندکردن یان ڕەتکردنەوە)
router.patch("/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, message: "دۆخی نوێ دیاری نەکراوە" });
    }

    if (isConnected()) {
      const pool = getPool();
      await pool.request()
        .input("id", sql.VarChar, id)
        .input("status", sql.NVarChar, status)
        .query("UPDATE Bookings SET paymentStatus = @status WHERE id = @id");
    } else {
      const b = memoryStore.bookings.find(item => item.id === id);
      if (b) b.paymentStatus = status;
    }

    return res.json({ success: true, message: `دۆخی حجزەکە گۆڕدرا بۆ: ${status}` });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە نوێکردنەوەی دۆخی حجز", error: err.message });
  }
});

module.exports = router;
