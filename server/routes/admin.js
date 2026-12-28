const crypto = require("crypto");
const express = require("express");
const router = express.Router();
const { sql, getPool, isConnected, memoryStore } = require("../db");
const { verifyPassword, hashPassword } = require("../utils/hash");
const { issueToken, requireRole } = require("../utils/auth");

// سیستەمی بەرگری لە هێرشی Brute-Force بۆ ئەدمین لەسەر ئاستی IP
const adminLoginAttempts = new Map();

function checkAdminLockout(ip) {
  const data = adminLoginAttempts.get(ip);
  if (!data) return { locked: false };
  if (data.lockedUntil && Date.now() < data.lockedUntil) {
    const remainingSec = Math.ceil((data.lockedUntil - Date.now()) / 1000);
    return { locked: true, remainingSec };
  }
  if (data.lockedUntil && Date.now() >= data.lockedUntil) {
    adminLoginAttempts.delete(ip);
  }
  return { locked: false };
}

function recordAdminFailedAttempt(ip) {
  const data = adminLoginAttempts.get(ip) || { count: 0 };
  data.count++;
  if (data.count >= 5) {
    data.lockedUntil = Date.now() + 5 * 60 * 1000; // ٥ خولەک قفڵکردن دوای ٥ هەڵە
  }
  adminLoginAttempts.set(ip, data);
}

// ١. چوونەژوورەوەی بەڕێوەبەر بە پین کۆد (POST /api/admin/login) - بە پشکنینی پارێزراو
router.post("/login", async (req, res) => {
  try {
    const clientIp = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "local";
    const lockStatus = checkAdminLockout(clientIp);
    if (lockStatus.locked) {
      return res.status(429).json({
        success: false,
        message: `ئەم ئەژمارە قفڵکراوە بەهۆی چەند هەوڵێکی هەڵە. تکایە ${lockStatus.remainingSec} چرکەی تر چاوەڕێ بکە.`
      });
    }

    const { pin } = req.body;
    if (!pin) {
      return res.status(400).json({ success: false, message: "تکایە وشەی نهێنی (PIN) بنووسە" });
    }

    let actualPin = "2026";
    if (isConnected()) {
      const pool = getPool();
      const result = await pool.request().query("SELECT TOP 1 adminPin FROM StudentSettings");
      if (result.recordset.length > 0) {
        actualPin = result.recordset[0].adminPin;
      }
    } else if (memoryStore.studentSettings && memoryStore.studentSettings.adminPin) {
      actualPin = memoryStore.studentSettings.adminPin;
    }

    if (!verifyPassword(pin.trim(), actualPin.trim())) {
      recordAdminFailedAttempt(clientIp);
      return res.status(401).json({ success: false, message: "کۆدی نهێنی بەڕێوەبەر هەڵەیە!" });
    }

    // ئەگەر سەرکەوتوو بوو، مێژووی هەڵەکان ڕیسێت دەبێتەوە
    adminLoginAttempts.delete(clientIp);
    const token = issueToken({ role: "admin", id: "admin-1" });

    return res.json({ success: true, message: "بەخێربێیت بەڕێوەبەری کورد کەپر", token });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە چوونەژوورەوەی ئەدمین" });
  }
});

// ٢. وەرگرتنی ڕێکخستنەکان (GET /api/admin/settings) - تەنها بۆ ئەدمین و بەبێ ناردنەوەی adminPin
router.get("/settings", requireRole(["admin"]), async (req, res) => {
  try {
    if (isConnected()) {
      const pool = getPool();
      const result = await pool.request().query("SELECT TOP 1 studentName, university, fastPayNumber, fibAccount, zainCashNumber, commissionPerBooking, vipSubscriptionPrice, updatedAt FROM StudentSettings");
      if (result.recordset.length > 0) {
        return res.json({ success: true, data: result.recordset[0] });
      }
    }

    const { adminPin: _, ...safeSettings } = memoryStore.studentSettings || {};
    return res.json({ success: true, data: safeSettings });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە بارکردنی ڕێکخستنەکان" });
  }
});

// ٣. نوێکردنەوەی ڕێکخستنەکان (PUT /api/admin/settings) - تەنها بۆ ئەدمین
router.put("/settings", requireRole(["admin"]), async (req, res) => {
  try {
    const {
      studentName, university, adminPin,
      fastPayNumber, fibAccount, zainCashNumber,
      commissionPerBooking, vipSubscriptionPrice
    } = req.body;

    if (isConnected()) {
      const pool = getPool();
      await pool.request()
        .input("studentName", sql.NVarChar, studentName)
        .input("university", sql.NVarChar, university)
        .input("adminPin", sql.VarChar, adminPin)
        .input("fastPayNumber", sql.VarChar, fastPayNumber)
        .input("fibAccount", sql.NVarChar, fibAccount)
        .input("zainCashNumber", sql.VarChar, zainCashNumber)
        .input("commissionPerBooking", sql.Decimal(18, 2), commissionPerBooking)
        .input("vipSubscriptionPrice", sql.Decimal(18, 2), vipSubscriptionPrice)
        .query(`
          UPDATE StudentSettings
          SET studentName = @studentName,
              university = @university,
              adminPin = @adminPin,
              fastPayNumber = @fastPayNumber,
              fibAccount = @fibAccount,
              zainCashNumber = @zainCashNumber,
              commissionPerBooking = @commissionPerBooking,
              vipSubscriptionPrice = @vipSubscriptionPrice,
              updatedAt = GETDATE()
          WHERE id = 1
        `);
    } else {
      memoryStore.studentSettings = {
        ...memoryStore.studentSettings,
        studentName,
        university,
        adminPin,
        fastPayNumber,
        fibAccount,
        zainCashNumber,
        commissionPerBooking: Number(commissionPerBooking),
        vipSubscriptionPrice: Number(vipSubscriptionPrice)
      };
    }

    return res.json({ success: true, message: "ڕێکخستنەکان بە سەرکەوتوویی پاشەکەوت کران" });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە پاشەکەوتکردن", error: err.message });
  }
});

// ٤. ئاماری گشتی داهات و پلاتفۆرم (GET /api/admin/stats)
router.get("/stats", async (req, res) => {
  try {
    if (isConnected()) {
      const pool = getPool();
      const bookingsRes = await pool.request().query(`
        SELECT COUNT(*) AS totalBookings,
               ISNULL(SUM(studentCommission), 0) AS totalCommissionEarned,
               ISNULL(SUM(totalPrice), 0) AS totalVolume
        FROM Bookings
      `);
      const cabinsRes = await pool.request().query("SELECT COUNT(*) AS totalCabins, SUM(CASE WHEN isVip = 1 THEN 1 ELSE 0 END) AS vipCabins FROM Cabins");
      const ownersRes = await pool.request().query("SELECT COUNT(*) AS totalOwners FROM Owners");

      return res.json({
        success: true,
        stats: {
          totalBookings: bookingsRes.recordset[0].totalBookings,
          totalCommissionEarned: bookingsRes.recordset[0].totalCommissionEarned,
          totalVolume: bookingsRes.recordset[0].totalVolume,
          totalCabins: cabinsRes.recordset[0].totalCabins,
          vipCabins: cabinsRes.recordset[0].vipCabins || 0,
          totalOwners: ownersRes.recordset[0].totalOwners
        }
      });
    }

    // In-memory stats
    const totalBookings = memoryStore.bookings.length;
    const totalCommissionEarned = memoryStore.bookings.reduce((sum, b) => sum + (b.studentCommission || 5000), 0);
    const totalVolume = memoryStore.bookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
    const totalCabins = memoryStore.cabins.length;
    const vipCabins = memoryStore.cabins.filter(c => c.isVip).length;
    const totalOwners = memoryStore.owners.length;

    return res.json({
      success: true,
      stats: {
        totalBookings,
        totalCommissionEarned,
        totalVolume,
        totalCabins,
        vipCabins,
        totalOwners
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە وەرگرتنی ئاماری بەڕێوەبەر", error: err.message });
  }
});

// ٥. باکئەپی تەواوی داتابەیس بۆ ئەدمین بە واژووی SHA-256 (GET /api/admin/backup)
router.get("/backup", requireRole(["admin"]), async (req, res) => {
  try {
    const tables = {};
    if (isConnected()) {
      const pool = getPool();
      const safeQuery = async (sqlText) => {
        try {
          const r = await pool.request().query(sqlText);
          return r.recordset || [];
        } catch (_) {
          return [];
        }
      };
      tables.cabins = await safeQuery("SELECT * FROM Cabins");
      tables.bookings = await safeQuery("SELECT * FROM Bookings ORDER BY createdAt DESC");
      tables.bot_inquiries = await safeQuery("SELECT * FROM BotInquiries ORDER BY createdAt DESC");
      tables.platform_settings = await safeQuery("SELECT id, studentName, university, fastPayNumber, fibAccount, zainCashNumber, commissionPerBooking, vipSubscriptionPrice FROM StudentSettings");
      tables.owners = await safeQuery("SELECT id, name, phone, region, fibAccount, fastPayAccount, totalEarnings, hostedGuestsCount, rating FROM Owners");
      tables.error_logs = await safeQuery("SELECT TOP 200 id, level, message, source, createdAt FROM ErrorLogs ORDER BY createdAt DESC");
    } else {
      const { adminPin: _, ...safeSettings } = memoryStore.studentSettings || {};
      tables.cabins = memoryStore.cabins || [];
      tables.bookings = memoryStore.bookings || [];
      tables.bot_inquiries = memoryStore.botInquiries || [];
      tables.platform_settings = [safeSettings];
      tables.owners = (memoryStore.owners || []).map(({ password, ...o }) => o);
      tables.error_logs = memoryStore.errorLogs || [];
    }
    const checksum = crypto.createHash("sha256").update(JSON.stringify(tables)).digest("hex");
    return res.json({
      success: true,
      exportedAt: new Date().toISOString(),
      checksum,
      tables
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "هەڵە لە دروستکردنی باکئەپ" });
  }
});

module.exports = router;
