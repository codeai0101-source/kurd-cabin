// ============================================================
// Kurd Cabin (کورد کەپر) - بەستەری Backend API & SQL Server
// ڕێکخەری پەیوەندی نێوان ڕووکار و سێرڤەری Node.js
// ============================================================

const API_BASE_URL = (window.location.protocol === "http:" || window.location.protocol === "https:")
  ? `${window.location.origin}/api`
  : "http://localhost:5000/api";

const KurdCabinAPI = {
  isBackendAvailable: false,

  getAuthHeaders(preferRole = "owner") {
    const headers = { "Content-Type": "application/json" };
    const adminTok = sessionStorage.getItem("kurd_cabin_admin_token");
    const ownerTok = sessionStorage.getItem("kurd_cabin_owner_token");
    const tok = preferRole === "admin" ? (adminTok || ownerTok) : (ownerTok || adminTok);
    if (tok) headers["Authorization"] = `Bearer ${tok}`;
    return headers;
  },

  // پشکنینی چالاکبوونی سێرڤەر
  async checkHealth() {
    try {
      const res = await fetch(`${API_BASE_URL}/health`, { method: "GET", signal: AbortSignal.timeout(1500) });
      if (res.ok) {
        this.isBackendAvailable = true;
        console.log("🔗 بەستراوەتەوە بە سێرڤەری Node.js و SQL Server API");
        this.showBackendBadge(true);
        return true;
      }
    } catch (e) {
      this.isBackendAvailable = false;
      console.log("ℹ️ سێرڤەر داگیرساو نییە؛ سیستەمەکە کار دەکات بە LocalStorage");
      this.showBackendBadge(false);
    }
    return false;
  },

  // پیشاندانی نیشانەی پەیوەندی بە سێرڤەر (لابرا بە داواکاری بەکارهێنەر بۆ پاراستنی دیزاین)
  showBackendBadge(isLive) {
    const badge = document.getElementById("backend-live-indicator");
    if (badge) badge.remove();
  },

  // ١. وەرگرتنی کەپرەکان
  async getCabins(region) {
    if (!this.isBackendAvailable) return null;
    try {
      const url = region && region !== "گشت ناوچەکان"
        ? `${API_BASE_URL}/cabins?region=${encodeURIComponent(region)}`
        : `${API_BASE_URL}/cabins`;
      const res = await fetch(url);
      const json = await res.json();
      return json.success ? json.data : null;
    } catch (e) {
      return null;
    }
  },

  // ٢. زیادکردنی کەپر لە سێرڤەر
  async addCabin(cabinData) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/cabins`, {
        method: "POST",
        headers: this.getAuthHeaders("owner"),
        body: JSON.stringify(cabinData)
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  // ٣. حجزکردنی نوێ (بە گەڕاندنەوەی کۆدی HTTP بۆ ناسینەوەی 409 Conflict)
  async createBooking(bookingData) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookingData)
      });
      const data = await res.json().catch(() => ({}));
      return { ...data, status: res.status };
    } catch (e) {
      return null;
    }
  },

  // ٣.٥. بەروارە گیراوەکانی کەپر (Double-Booking Prevention)
  async getCabinBookedDates(cabinId) {
    if (!this.isBackendAvailable || !cabinId) return [];
    try {
      const res = await fetch(`${API_BASE_URL}/bookings/availability?cabinId=${encodeURIComponent(cabinId)}`);
      const json = await res.json();
      return json && json.success && Array.isArray(json.bookedDates) ? json.bookedDates : [];
    } catch (e) {
      return [];
    }
  },

  // ٣.٦. ناردن و وەرگرتنی نامەکانی بۆتی زیرەک (KurdBot)
  async submitBotInquiry(payload) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/bot/inquiry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async getBotInquiries() {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/bot/inquiries`, {
        headers: this.getAuthHeaders("admin")
      });
      const json = await res.json();
      return json && json.success && Array.isArray(json.data) ? json.data : null;
    } catch (e) {
      return null;
    }
  },

  // ٣.٧. وەڵامدانی AI (Google Gemini) و تێلێمێتری و باکئەپی ئەدمین
  async askBotAI(payload) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/bot/ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(4500)
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data && data.success && data.reply ? data : null;
    } catch (e) {
      return null;
    }
  },

  async reportTelemetryError(payload) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/telemetry/error`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(2500)
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async getTelemetryErrors() {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/telemetry/errors`, {
        headers: this.getAuthHeaders("admin")
      });
      const json = await res.json();
      return json && json.success && Array.isArray(json.data) ? json.data : null;
    } catch (e) {
      return null;
    }
  },

  async getAdminBackup() {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/admin/backup`, {
        headers: this.getAuthHeaders("admin")
      });
      const json = await res.json();
      return json && json.success ? json : null;
    } catch (e) {
      return null;
    }
  },

  // ٣.٨. پشتڕاستکردنەوەی ژمارە OTP و گیتوەی پارەدان (Payments)
  async sendPhoneOtp(phone) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/auth/otp/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
        signal: AbortSignal.timeout(4500)
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async verifyPhoneOtp(phone, otp, challengeToken) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/auth/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp, challengeToken }),
        signal: AbortSignal.timeout(4500)
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async initiatePayment(payload) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/payments/initiate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(6000)
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  // ٤. چوونەژوورەوەی خاوەن کەپر
  async ownerLogin(phone, password) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/owners/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, password })
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  // ٥. خۆتۆمارکردنی خاوەن کەپری نوێ
  async ownerRegister(ownerData) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/owners/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ownerData)
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  // ٦. چوونەژوورەوەی ئەدمین بە پین
  async adminLogin(pin) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin })
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  // ٧. ڕێکخستنەکانی داهاتی خوێندکار (تەنها بە تۆکنی ئەدمین)
  async getAdminSettings() {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/admin/settings`, {
        headers: this.getAuthHeaders("admin")
      });
      const json = await res.json();
      return json.success ? json.data : null;
    } catch (e) {
      return null;
    }
  },

  async saveAdminSettings(settings) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/admin/settings`, {
        method: "PUT",
        headers: this.getAuthHeaders("admin"),
        body: JSON.stringify(settings)
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  // ============================================================
  // ٨. ئەپلۆدکردنی وێنە لە مۆبایل (Image Upload)
  // ============================================================
  async uploadImage(base64Data, fileName) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/upload`, {
        method: "POST",
        headers: this.getAuthHeaders("owner"),
        body: JSON.stringify({ image: base64Data, imageData: base64Data, fileName })
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  // ============================================================
  // ٩. ئاگادارکردنەوەی واتسئەپ بۆ خاوەن کەپر (WhatsApp Notification)
  // ============================================================
  async notifyOwnerBooking(bookingInfo) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/notify/booking`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookingInfo)
      });
      const data = await res.json();
      // کردنەوەی لینکی واتسئەپ لە تابی نوێ
      if (data.success && data.whatsappUrl) {
        window.open(data.whatsappUrl, "_blank");
      }
      return data;
    } catch (e) {
      return null;
    }
  },

  async notifyOwnerWelcome(ownerInfo) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/notify/welcome`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ownerInfo)
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  // ============================================================
  // ١٠. سیستەمی هەڵسەنگاندن و کۆمێنت (Reviews & Ratings)
  // ============================================================
  async getReviews(cabinId) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/reviews/${cabinId}`);
      const json = await res.json();
      return json.success ? json : null;
    } catch (e) {
      return null;
    }
  },

  async addReview(reviewData) {
    if (!this.isBackendAvailable) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reviewData)
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  }
};

window.KurdCabinAPI = KurdCabinAPI;
