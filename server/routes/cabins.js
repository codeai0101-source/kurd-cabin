const express = require("express");
const router = express.Router();
const { sql, getPool, isConnected, memoryStore } = require("../db");

// ١. وەرگرتنی هەموو کەپرەکان (GET /api/cabins)
router.get("/", async (req, res) => {
  try {
    const { region, isVip, ownerId } = req.query;

    if (isConnected()) {
      const pool = getPool();
      let query = `
        SELECT c.*, o.name AS ownerName, o.phone AS ownerPhone, o.fibAccount AS ownerFib
        FROM Cabins c
        JOIN Owners o ON c.ownerId = o.id
        WHERE 1=1
      `;
      const request = pool.request();

      if (region && region !== "گشت ناوچەکان") {
        query += " AND c.region = @region";
        request.input("region", sql.NVarChar, region);
      }
      if (isVip !== undefined) {
        query += " AND c.isVip = @isVip";
        request.input("isVip", sql.Bit, isVip === "true" ? 1 : 0);
      }
      if (ownerId) {
        query += " AND c.ownerId = @ownerId";
        request.input("ownerId", sql.VarChar, ownerId);
      }

      const result = await request.query(query);
      const cabins = result.recordset;

      // بارکردنی تایبەتمەندی و یاساکان
      for (let cabin of cabins) {
        const amenitiesRes = await pool.request()
          .input("cabinId", sql.VarChar, cabin.id)
          .query("SELECT amenityName FROM CabinAmenities WHERE cabinId = @cabinId");
        cabin.amenities = amenitiesRes.recordset.map(r => r.amenityName);

        const rulesRes = await pool.request()
          .input("cabinId", sql.VarChar, cabin.id)
          .query("SELECT ruleText FROM CabinRules WHERE cabinId = @cabinId");
        cabin.rules = rulesRes.recordset.map(r => r.ruleText);

        try {
          cabin.gallery = cabin.gallery ? JSON.parse(cabin.gallery) : [cabin.image];
        } catch (e) {
          cabin.gallery = [cabin.image];
        }
      }

      return res.json({ success: true, count: cabins.length, data: cabins });
    }

    // In-Memory Fallback
    let filtered = [...memoryStore.cabins];
    if (region && region !== "گشت ناوچەکان") {
      filtered = filtered.filter(c => c.region === region);
    }
    if (isVip !== undefined) {
      filtered = filtered.filter(c => String(c.isVip) === isVip);
    }
    if (ownerId) {
      filtered = filtered.filter(c => c.ownerId === ownerId);
    }
    return res.json({ success: true, count: filtered.length, data: filtered });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە ڕوویدا لە بارکردنی کەپرەکان", error: err.message });
  }
});

// ٢. وەرگرتنی کەپرێکی دیاریکراو (GET /api/cabins/:id)
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (isConnected()) {
      const pool = getPool();
      const cabinRes = await pool.request()
        .input("id", sql.VarChar, id)
        .query(`
          SELECT c.*, o.name AS ownerName, o.phone AS ownerPhone, o.fibAccount AS ownerFib
          FROM Cabins c
          JOIN Owners o ON c.ownerId = o.id
          WHERE c.id = @id
        `);

      if (cabinRes.recordset.length === 0) {
        return res.status(404).json({ success: false, message: "کەپری داواکراو نەدۆزرایەوە" });
      }

      const cabin = cabinRes.recordset[0];
      const amenitiesRes = await pool.request()
        .input("cabinId", sql.VarChar, id)
        .query("SELECT amenityName FROM CabinAmenities WHERE cabinId = @cabinId");
      cabin.amenities = amenitiesRes.recordset.map(r => r.amenityName);

      const rulesRes = await pool.request()
        .input("cabinId", sql.VarChar, id)
        .query("SELECT ruleText FROM CabinRules WHERE cabinId = @cabinId");
      cabin.rules = rulesRes.recordset.map(r => r.ruleText);

      try {
        cabin.gallery = cabin.gallery ? JSON.parse(cabin.gallery) : [cabin.image];
      } catch (e) {
        cabin.gallery = [cabin.image];
      }

      return res.json({ success: true, data: cabin });
    }

    const cabin = memoryStore.cabins.find(c => c.id === id);
    if (!cabin) {
      return res.status(404).json({ success: false, message: "کەپرەکە نەدۆزرایەوە" });
    }
    return res.json({ success: true, data: cabin });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە وەرگرتنی کەپر", error: err.message });
  }
});

// ٣. دروستکردن / زیادکردنی کەپری نوێ (POST /api/cabins)
router.post("/", async (req, res) => {
  try {
    const {
      name, region, governorate, waterFeature, price, capacity,
      ownerId, ownerName, ownerPhone, ownerFib,
      image, gallery, description, coordinates, locationUrl, locationDescription,
      amenities, rules, isVip
    } = req.body;

    if (!name || !region || !price || !ownerId) {
      return res.status(400).json({ success: false, message: "تکایە هەموو خانە پێویستەکان پڕبکەرەوە" });
    }

    const newId = `kc-${Date.now()}`;
    const cabinData = {
      id: newId,
      ownerId,
      name,
      region,
      governorate: governorate || "سلێمانی",
      waterFeature: waterFeature || "ئاوی فێنک",
      price: Number(price),
      capacity: Number(capacity) || 10,
      rating: 5.0,
      reviewsCount: 0,
      isVip: isVip === true || isVip === 1,
      image: image || "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
      gallery: gallery || [image],
      description: description || "کەپری تایبەت و فێنکی کوردستان لەسەر ئاو",
      coordinates: coordinates || "35.9333, 44.9500",
      locationUrl: locationUrl || `https://www.google.com/maps/search/?api=1&query=${coordinates || '35.9333,44.9500'}`,
      locationDescription: locationDescription || "ناوچەی گەشتیاری",
      amenities: amenities || ["کەپری سەر ئاو", "مەنقەڵ و ئامێری کەباب"],
      rules: rules || ["پاراستنی ژینگە ئەرکی هەمووانە"],
      status: "active",
      ownerName: ownerName || "خاوەن کەپر",
      ownerPhone: ownerPhone || "",
      ownerFib: ownerFib || ""
    };

    if (isConnected()) {
      const pool = getPool();
      await pool.request()
        .input("id", sql.VarChar, cabinData.id)
        .input("ownerId", sql.VarChar, cabinData.ownerId)
        .input("name", sql.NVarChar, cabinData.name)
        .input("region", sql.NVarChar, cabinData.region)
        .input("governorate", sql.NVarChar, cabinData.governorate)
        .input("waterFeature", sql.NVarChar, cabinData.waterFeature)
        .input("price", sql.Decimal(18, 2), cabinData.price)
        .input("capacity", sql.Int, cabinData.capacity)
        .input("isVip", sql.Bit, cabinData.isVip ? 1 : 0)
        .input("image", sql.NVarChar, cabinData.image)
        .input("gallery", sql.NVarChar, JSON.stringify(cabinData.gallery))
        .input("description", sql.NVarChar, cabinData.description)
        .input("coordinates", sql.VarChar, cabinData.coordinates)
        .input("locationUrl", sql.NVarChar, cabinData.locationUrl)
        .input("locationDescription", sql.NVarChar, cabinData.locationDescription)
        .query(`
          INSERT INTO Cabins (id, ownerId, name, region, governorate, waterFeature, price, capacity, isVip, image, gallery, description, coordinates, locationUrl, locationDescription)
          VALUES (@id, @ownerId, @name, @region, @governorate, @waterFeature, @price, @capacity, @isVip, @image, @gallery, @description, @coordinates, @locationUrl, @locationDescription)
        `);

      if (cabinData.amenities && cabinData.amenities.length > 0) {
        for (let a of cabinData.amenities) {
          await pool.request()
            .input("cabinId", sql.VarChar, cabinData.id)
            .input("amenityName", sql.NVarChar, a)
            .query("INSERT INTO CabinAmenities (cabinId, amenityName) VALUES (@cabinId, @amenityName)");
        }
      }

      if (cabinData.rules && cabinData.rules.length > 0) {
        for (let r of cabinData.rules) {
          await pool.request()
            .input("cabinId", sql.VarChar, cabinData.id)
            .input("ruleText", sql.NVarChar, r)
            .query("INSERT INTO CabinRules (cabinId, ruleText) VALUES (@cabinId, @ruleText)");
        }
      }
    } else {
      memoryStore.cabins.unshift(cabinData);
    }

    return res.status(201).json({ success: true, message: "کەپرەکە بە سەرکەوتوویی زیادکرا", data: cabinData });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە زیادکردنی کەپر", error: err.message });
  }
});

// ٤. سڕینەوەی کەپر (DELETE /api/cabins/:id)
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (isConnected()) {
      const pool = getPool();
      await pool.request()
        .input("id", sql.VarChar, id)
        .query("DELETE FROM Cabins WHERE id = @id");
    } else {
      memoryStore.cabins = memoryStore.cabins.filter(c => c.id !== id);
    }

    return res.json({ success: true, message: "کەپرەکە سڕایەوە" });
  } catch (err) {
    res.status(500).json({ success: false, message: "هەڵە لە سڕینەوەی کەپر", error: err.message });
  }
});

module.exports = router;
