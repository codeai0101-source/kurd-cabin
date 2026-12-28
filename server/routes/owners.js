const express = require("express");
const router = express.Router();
const { sql, getPool, isConnected, memoryStore } = require("../db");
const { hashPassword, verifyPassword } = require("../utils/hash");
const { issueToken } = require("../utils/auth");

// سیستەمی بەرگری لە هێرشی Brute-Force بۆ خاوەن کەپر لەسەر ئاستی IP
const ownerLoginAttempts = new Map();

function checkOwnerLockout(ip) {
  const data = ownerLoginAttempts.get(ip);
  if (!data) return { locked: false };
  if (data.lockedUntil && Date.now() < data.lockedUntil) {
    const remainingSec = Math.ceil((data.lockedUntil - Date.now()) / 1000);
    return { locked: true, remainingSec };
  }
  if (data.lockedUntil && Date.now() >= data.lockedUntil) {
    ownerLoginAttempts.delete(ip);
  }
  return { locked: false };
}

function recordOwnerFailedAttempt(ip) {
  const data = ownerLoginAttempts.get(ip) || { count: 0 };
  data.count++;
  if (data.count >= 5) {
    data.lockedUntil = Date.now() + 5 * 60 * 1000; // ٥ خولەک قفڵکردن دوای ٥ هەڵە
  }
  ownerLoginAttempts.set(ip, data);
}

// ١. چوونەژوورەوەی خاوەن کەپر (POST /api/owners/login) - بە پشکنینی ها relacionی پارێزراو
router.post("/login", async (req, res) => {
  try {
    const clientIp = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "local";
    const lockStatus = checkOwnerLockout(clientIp);
    if (lockStatus.locked) {
      return res.status(429).json({
        success: false,
        message: `ئەم ئەژمارە قفڵکراوە بەهۆی چەند هەوڵێکی هەڵە. تکایە ${lockStatus.remainingSec} چرکەی تر چاوەڕێ بکە.`
      });
    }

    const { phone, password } = req.body;
    if (!phone || !password) {
      return res.status(400).json({ success: false, message: "تکایە ژمارەی مۆبایل و وشەی نهێنی بنووسە" });
    }

    const cleanPhone = phone.trim().replace(/\s+/g, "");

    if (isConnected()) {
      const pool = getPool();
      // وەرگرتنی خاوەن کەپر بە ژمارەی مۆبایل
      const result = await pool.request()
        .input("phone", sql.VarChar, cleanPhone)
        .query("SELECT id, name, phone, password, region, fibAccount, fastPayAccount, totalEarnings, hostedGuestsCount, rating FROM Owners WHERE phone = @phone");

      if (result.recordset.length === 0) {
        recordOwnerFailedAttempt(clientIp);
        return res.status(401).json({ success: false, message: "ژمارەی مۆبایل یان وشەی نهێنی هەڵەیە!" });
      }

      const ownerData = result.recordset[0];
      const isMatch = verifyPassword(password, ownerData.password);

      if (!isMatch) {
        recordOwnerFailedAttempt(clientIp);
        return res.status(401).json({ success: false, message: "ژمارەی مۆبایل یان وشەی نهێنی هەڵەیە!" });
      }

      // سەركەوتوو بوو، مێژووی هەڵەکان دەسڕێتەوە
      ownerLoginAttempts.delete(clientIp);

      // سڕینەوەی وشەی نهێنی پێش ناردنەوەی بۆ بەکارهێنەر + پێدانی تۆکنی پارێزراو
      const { password: _, ...ownerSafe } = ownerData;
      const token = issueToken({ role: "owner", id: ownerSafe.id, phone: ownerSafe.phone });
      return res.json({
        success: true,
        message: "بەخێربێیتەوە",
        owner: ownerSafe,
        token
      });
    }

    // In-memory fallback
    const owner = memoryStore.owners.find(
      o => o.phone.replace(/\s+/g, "") === cleanPhone
    );

    if (!owner || !verifyPassword(password, owner.password)) {
      recordOwnerFailedAttempt(clientIp);
      return res.status(401).json({ success: false, message: "ژمارەی مۆبایل یان وشەی نهێنی هەڵەیە!" });
    }

    ownerLoginAttempts.delete(clientIp);

    const { password: _, ...ownerSafe } = owner;
    const token = issueToken({ role: "owner", id: ownerSafe.id, phone: ownerSafe.phone });
    return res.json({
      success: true,
      message: "بەخێربێیتەوە",
      owner: ownerSafe,
      token
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە چوونەژوورەوە", error: err.message });
  }
});

// ٢. خۆتۆمارکردنی خاوەن کەپری نوێ (POST /api/owners/register) - بە ها relacionکردنی وشەی نهێنی
router.post("/register", async (req, res) => {
  try {
    const { name, phone, password, region, fibAccount, fastPayAccount } = req.body;

    if (!name || !phone || !password || !region) {
      return res.status(400).json({ success: false, message: "تکایە هەموو خانە سەرەکییەکان پڕبکەرەوە" });
    }

    if (password.length < 3) {
      return res.status(400).json({ success: false, message: "وشەی نهێنی پێویستە لانی کەم ٣ پیت یان ژمارە بێت" });
    }

    const cleanPhone = phone.trim().replace(/\s+/g, "");
    const hashedPassword = hashPassword(password);
    const newOwnerId = `owner-${Date.now()}`;

    const newOwner = {
      id: newOwnerId,
      name,
      phone: cleanPhone,
      password: hashedPassword,
      region,
      fibAccount: fibAccount || "نادیارە",
      fastPayAccount: fastPayAccount || cleanPhone,
      totalEarnings: 0,
      hostedGuestsCount: 0,
      rating: 5.0
    };

    if (isConnected()) {
      const pool = getPool();
      // پشکنینی دووبارەنەبوونەوەی ژمارە
      const checkRes = await pool.request()
        .input("phone", sql.VarChar, cleanPhone)
        .query("SELECT id FROM Owners WHERE phone = @phone");

      if (checkRes.recordset.length > 0) {
        return res.status(400).json({ success: false, message: "ئەم ژمارە مۆبایلە پێشتر تۆمارکراوە!" });
      }

      await pool.request()
        .input("id", sql.VarChar, newOwner.id)
        .input("name", sql.NVarChar, newOwner.name)
        .input("phone", sql.VarChar, newOwner.phone)
        .input("password", sql.NVarChar, newOwner.password)
        .input("region", sql.NVarChar, newOwner.region)
        .input("fibAccount", sql.NVarChar, newOwner.fibAccount)
        .input("fastPayAccount", sql.NVarChar, newOwner.fastPayAccount)
        .query(`
          INSERT INTO Owners (id, name, phone, password, region, fibAccount, fastPayAccount)
          VALUES (@id, @name, @phone, @password, @region, @fibAccount, @fastPayAccount)
        `);
    } else {
      const exists = memoryStore.owners.some(o => o.phone === cleanPhone);
      if (exists) {
        return res.status(400).json({ success: false, message: "ئەم ژمارە مۆبایلە پێشتر تۆمارکراوە!" });
      }
      memoryStore.owners.push(newOwner);
    }

    const { password: _, ...ownerSafe } = newOwner;
    return res.status(201).json({
      success: true,
      message: "ئەژمارەکەت بە سەرکەوتوویی و بە شێوازێکی تەواو پارێزراو دروستکرا",
      owner: ownerSafe
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە دروستکردنی ئەژمار", error: err.message });
  }
});

// ٣. وەرگرتنی ئاماری خاوەن کەپر (GET /api/owners/:id/stats)
router.get("/:id/stats", async (req, res) => {
  try {
    const { id } = req.params;

    if (isConnected()) {
      const pool = getPool();
      const cabinsRes = await pool.request()
        .input("ownerId", sql.VarChar, id)
        .query("SELECT COUNT(*) AS totalCabins FROM Cabins WHERE ownerId = @ownerId");

      const bookingsRes = await pool.request()
        .input("ownerId", sql.VarChar, id)
        .query(`
          SELECT COUNT(*) AS totalBookings, ISNULL(SUM(ownerRemainder), 0) AS totalEarnings, ISNULL(SUM(guestsCount), 0) AS totalGuests
          FROM Bookings b
          JOIN Cabins c ON b.cabinId = c.id
          WHERE c.ownerId = @ownerId AND b.paymentStatus = N'پەسەندکراو'
        `);

      return res.json({
        success: true,
        stats: {
          totalCabins: cabinsRes.recordset[0].totalCabins,
          totalBookings: bookingsRes.recordset[0].totalBookings,
          totalEarnings: bookingsRes.recordset[0].totalEarnings,
          totalGuests: bookingsRes.recordset[0].totalGuests
        }
      });
    }

    // In-memory
    const ownerCabins = memoryStore.cabins.filter(c => c.ownerId === id);
    const ownerCabinIds = ownerCabins.map(c => c.id);
    const approvedBookings = memoryStore.bookings.filter(
      b => ownerCabinIds.includes(b.cabinId) && b.paymentStatus === "پەسەندکراو"
    );

    const earnings = approvedBookings.reduce((sum, b) => sum + (b.ownerRemainder || 0), 0);
    const guests = approvedBookings.reduce((sum, b) => sum + (b.guestsCount || 0), 0);

    return res.json({
      success: true,
      stats: {
        totalCabins: ownerCabins.length,
        totalBookings: approvedBookings.length,
        totalEarnings: earnings,
        totalGuests: guests
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە وەرگرتنی ئامار", error: err.message });
  }
});

module.exports = router;
