// ============================================================
// Kurd Cabin (کورد کەپر) - مێشکی پلاتفۆرم و لۆجیکی بەرنامەکە
// ڕێکخستنی داتاکان، حجزکردن، پۆرتالی خاوەن کەپر و داهاتی خوێندکار
// ============================================================

// پاشەکەوتکردن لە localStorage
const STORAGE_KEYS = {
  CABINS: "kurd_cabin_items",
  BOOKINGS: "kurd_cabin_bookings",
  FAVORITES: "kurd_cabin_favs",
  OWNERS: "kurd_cabin_registered_owners",
  OWNER: "kurd_cabin_owner_profile",
  STUDENT: "kurd_cabin_student_settings",
  TOURISTS: "kurd_cabin_registered_tourists",
  CURRENT_TOURIST: "kurd_cabin_current_tourist"
};

// حاڵەتی گشتی بەرنامە (App State)
let appState = {
  cabins: [],
  bookings: [],
  favorites: [],
  owners: [],
  currentOwner: null,
  ownerProfile: null,
  studentSettings: null,
  tourists: [],
  currentTourist: null,
  selectedRegion: "گشت ناوچەکان",
  selectedAmenities: new Set(),
  maxPrice: 100000,
  minCapacity: 0,
  keyword: "",
  sortBy: "recommended",
  currentBookingReceipt: null
};

// ==================== ئینیشیەڵایزکردن (INITIALIZATION) ====================
document.addEventListener("DOMContentLoaded", async () => {
  initSecurityShield();
  initCustomLogo();
  loadDataFromStorage();
  migrateOfficialPhoneNumber();
  initRegionDropdown();
  initQuickRegionPills();
  initAmenityChips();
  initMinDatePicker();
  applyCurrentLanguage();
  updateTouristAuthUI();
  renderCabins();
  updateHeaderCounters();
  updateHeaderAuthSlot();
  updateTouristAuthUI();
  renderStudentDashboard();
  checkSecretAdminHash();
  checkSecretOwnerHash();
  checkSharedCabinParam();

  // پشکنینی بەستنەوە بە سێرڤەری Node.js و بنکەدراوەی SQL Server
  if (window.KurdCabinAPI) {
    const isLive = await window.KurdCabinAPI.checkHealth();
    if (isLive) {
      try {
        const remoteCabins = await window.KurdCabinAPI.getCabins();
        if (remoteCabins && remoteCabins.length > 0) {
          appState.cabins = remoteCabins;
          persistCabins();
          renderCabins();
          updateHeaderCounters();
        }
      } catch (e) {
        console.warn("هەڵە لە هێنانی کەپرەکان لە سێرڤەر:", e);
      }
    }
  }
});

// ==================== پێشکەوتنی سکڕۆڵ (SCROLL PROGRESS INDICATOR) ====================
window.addEventListener("scroll", () => {
  const progressBar = document.getElementById("scroll-progress-bar");
  if (!progressBar) return;
  const scrollTop = window.scrollY || document.documentElement.scrollTop;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  progressBar.style.width = Math.min(100, Math.max(0, scrollPercent)) + "%";
}, { passive: true });

// ==================== هاوبەشکردنی کەپر لەگەڵ هاوڕێیان (CABIN SHARING) ====================
async function shareCabin(cabinId) {
  const cabin = appState.cabins.find(c => c.id === cabinId);
  if (!cabin) return;

  const shareTitle = `کورد کەپر | ${cabin.name}`;
  const shareText = `سەیری ئەم کەپرە دڵڕفێنە بکە لە ${cabin.region}: ${cabin.name} بە نرخی ${Number(cabin.price).toLocaleString()} دینار 🌿🌊`;
  const shareUrl = window.location.origin + window.location.pathname + `?cabin=${cabin.id}`;

  if (navigator.share) {
    try {
      await navigator.share({
        title: shareTitle,
        text: shareText,
        url: shareUrl
      });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }

  // Fallback بۆ واتسئەپ لەکاتی نەبوونی Web Share API
  const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText + "\n" + shareUrl)}`;
  window.open(waUrl, "_blank", "noopener,noreferrer");
  showToast("بەستەری کەپرەکە بۆ هاوبەشکردن ئامادەکرا ✨", "info");
}

function checkSharedCabinParam() {
  try {
    const params = new URLSearchParams(window.location.search);
    const sharedCabinId = params.get("cabin");
    if (sharedCabinId) {
      setTimeout(() => {
        openDetailsModal(sharedCabinId);
      }, 500);
    }
  } catch (e) {
    // ignore
  }
}

// بارکردنی داتاکان لە ناو لۆکاڵ ستۆریج بە پارێزراوی
function safeParseStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function loadDataFromStorage() {
  // کەپرەکان + دڵنیابوون لە بوونی لۆکەیشن بۆ هەموو کەپرە کۆنەکانیش
  const loadedCabins = safeParseStorage(STORAGE_KEYS.CABINS, DEFAULT_CABINS);
  appState.cabins = loadedCabins.map(c => {
    const def = DEFAULT_CABINS.find(d => d.id === c.id);
    if (def) {
      return {
        ...def,
        ...c,
        coordinates: c.coordinates || def.coordinates,
        locationUrl: c.locationUrl || def.locationUrl,
        locationDescription: c.locationDescription || def.locationDescription
      };
    }
    return c;
  });

  // حجزەکان
  appState.bookings = safeParseStorage(STORAGE_KEYS.BOOKINGS, DEFAULT_BOOKINGS);

  // دڵخوازەکان
  appState.favorites = safeParseStorage(STORAGE_KEYS.FAVORITES, ["kc-1", "kc-3"]);

  // خاوەن کەپرە تۆمارکراوەکان
  appState.owners = safeParseStorage(STORAGE_KEYS.OWNERS, DEFAULT_OWNERS);

  // خاوەن کەپری ئێستا داخڵبوو (لە SessionStorage بۆ پاراستنی تایبەتمەندی)
  try {
    const sessionOwner = sessionStorage.getItem("kurd_cabin_current_owner");
    const parsed = sessionOwner ? JSON.parse(sessionOwner) : null;
    if (parsed && parsed.sessionExpiresAt && Date.now() > parsed.sessionExpiresAt) {
      sessionStorage.removeItem("kurd_cabin_current_owner");
      appState.currentOwner = null;
    } else {
      appState.currentOwner = parsed;
    }
  } catch (e) {
    appState.currentOwner = null;
  }

  // پرۆفایلی خاوەن کەپر
  appState.ownerProfile = safeParseStorage(STORAGE_KEYS.OWNER, DEFAULT_OWNER_PROFILE);

  // ڕێکخستنەکانی داهاتی خوێندکار
  const savedStudent = safeParseStorage(STORAGE_KEYS.STUDENT, {});
  appState.studentSettings = { ...DEFAULT_STUDENT_SETTINGS, ...savedStudent };

  // هەژماری گەشتیارەکان (Registered Tourists & Active Session)
  appState.tourists = safeParseStorage(STORAGE_KEYS.TOURISTS, []);
  const savedActiveTourist = safeParseStorage(STORAGE_KEYS.CURRENT_TOURIST, null);
  if (savedActiveTourist && savedActiveTourist.id) {
    const fresh = appState.tourists.find(t => t.id === savedActiveTourist.id);
    appState.currentTourist = fresh ? { ...fresh } : null;
  } else {
    appState.currentTourist = null;
  }

  // هەڵسەنگاندنەکان (Reviews)
  const defaultReviews = [
    { id: "rev-1", cabinId: "kc-1", customerName: "دانا ئەحمەد", rating: 5, comment: "شوێنەکە لە ڕاستیدا لە وێنەکان زۆر فێنک تر و جوانترە! ئاوی دووکان زۆر خاوێن بوو و کاک کاوەش زۆر بەڕێز بوو.", createdAt: "2026-06-12" },
    { id: "rev-2", cabinId: "kc-1", customerName: "شێنێ عوسمان", rating: 5, comment: "کەپری شووشەییەکە زۆر تایبەتە بۆ خێزان. کارەبا بەردەوام بوو و مەنقەڵەکەش ئامادە کرابوو.", createdAt: "2026-06-15" },
    { id: "rev-3", cabinId: "kc-2", customerName: "بەهزاد ڕەزا", rating: 5, comment: "ئاوی کانی کونە ماسی تەواو فێنکە و بۆ منداڵ زۆر سەلامەتە، منداڵەکانم زۆر دڵخۆش بوون.", createdAt: "2026-06-17" },
    { id: "rev-4", cabinId: "kc-3", customerName: "کاروان سەلاح", rating: 5, comment: "تاڤگەی بێخاڵ تەمی فێنکی هەیە لەم گەرمایەدا. کەپرەکە زۆر خاوێن و خزمەتگوزاری VIP بوو.", createdAt: "2026-06-18" }
  ];
  appState.reviews = safeParseStorage("kurd_cabin_reviews", defaultReviews);
}

// پاشەکەوتکردنی هەموو گۆڕانکارییەکان
function persistCabins() {
  localStorage.setItem(STORAGE_KEYS.CABINS, JSON.stringify(appState.cabins));
}

function persistBookings() {
  localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(appState.bookings));
}

// گەڕاندنەوەی تەنها حجزە تایبەتەکانی گەشتیاری ئێستا (پاراستنی نهێنی و تایبەتمەندی)
function getMyPersonalBookings() {
  const all = appState.bookings || [];
  let myIds = [];
  try {
    myIds = JSON.parse(localStorage.getItem("kurd_cabin_my_booking_ids") || "[]");
  } catch (e) {
    myIds = [];
  }
  const tourist = appState.currentTourist;
  const touristId = tourist ? tourist.id : null;
  const touristPhone = tourist && tourist.phone ? tourist.phone.replace(/\s+/g, "") : null;

  return all.filter(b => {
    if (!b || !b.id) return false;
    // ڕێگری لە پیشاندانی حجزە نموونەییەکانی سەرەتای سیستەم بۆ گەشتیاران
    if (String(b.id).startsWith("KC-RES-")) return false;
    if (myIds.includes(b.id)) return true;
    if (touristId && b.touristId === touristId) return true;
    if (touristPhone && b.customerPhone && b.customerPhone.replace(/\s+/g, "") === touristPhone) return true;
    return false;
  });
}

function registerMyBookingId(bookingId) {
  if (!bookingId) return;
  let myIds = [];
  try {
    myIds = JSON.parse(localStorage.getItem("kurd_cabin_my_booking_ids") || "[]");
  } catch (e) {
    myIds = [];
  }
  if (!myIds.includes(bookingId)) {
    myIds.unshift(bookingId);
    localStorage.setItem("kurd_cabin_my_booking_ids", JSON.stringify(myIds));
  }
}

function persistFavorites() {
  localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(appState.favorites));
}

function persistOwners() {
  localStorage.setItem(STORAGE_KEYS.OWNERS, JSON.stringify(appState.owners));
}

function persistOwnerProfile() {
  localStorage.setItem(STORAGE_KEYS.OWNER, JSON.stringify(appState.ownerProfile));
}

function persistStudentSettings() {
  localStorage.setItem(STORAGE_KEYS.STUDENT, JSON.stringify(appState.studentSettings));
}

// کۆردینەیتی بنەڕەتی ناوچە گەشتیارییەکانی کوردستان
const REGION_DEFAULT_COORDS = {
  "دووکان": { lat: 35.9333, lng: 44.9500, desc: "ناوچەی گەشتیاری دەریاچە و پردی دووکان" },
  "کونە ماسی": { lat: 35.7867, lng: 45.4111, desc: "سەیرانگای کونە ماسی - شارباژێڕ" },
  "بێخاڵ": { lat: 36.6186, lng: 44.4961, desc: "سەیرانگا و تاڤگەی بێخاڵ - سۆران" },
  "گەلی عەلی بەگ": { lat: 36.6317, lng: 44.4422, desc: "سەیرانگای گەلی عەلی بەگ - هەولێر" },
  "بیارە": { lat: 35.2256, lng: 46.1200, desc: "باخەکان و سەیرانگای بیارە - هەورامان" },
  "هەورامان": { lat: 35.2110, lng: 46.1530, desc: "سەیرانگای تەوێڵە و هەورامان" },
  "ڕواندز": { lat: 36.6119, lng: 44.5247, desc: "دۆڵ و خەرەندی ڕواندز" },
  "چنارۆک": { lat: 36.0772, lng: 44.6611, desc: "سەیرانگای چنارۆک - کۆیە" },
  "ئەحمەد ئاوا": { lat: 35.3022, lng: 46.0825, desc: "تاڤگە و سەیرانگای ئەحمەد ئاوا" }
};

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeUrl(url, fallback = "#") {
  if (!url || typeof url !== "string") return fallback;
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return fallback;
}

function extractCoordsFromText(input) {
  if (!input || typeof input !== "string") return null;
  const trimmed = input.trim();

  const patterns = [
    /^(-?\d{1,3}(?:\.\d+)?)\s*[,،\s]\s*(-?\d{1,3}(?:\.\d+)?)$/,
    /@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/,
    /[?&](?:q|query|ll|center)=(-?\d{1,3}\.\d+)(?:,|%2C|\s)+(-?\d{1,3}\.\d+)/i,
    /!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/
  ];

  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match) {
      const lat = parseFloat(match[1]);
      const lng = parseFloat(match[2]);
      if (!Number.isNaN(lat) && !Number.isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return `${parseFloat(lat.toFixed(6))}, ${parseFloat(lng.toFixed(6))}`;
      }
    }
  }
  return null;
}

function getCabinLocationInfo(cabin) {
  const regionFallback = REGION_DEFAULT_COORDS[cabin?.region] || { lat: 35.9333, lng: 44.9500, desc: "" };
  const coords = cabin?.coordinates || extractCoordsFromText(cabin?.locationUrl) || `${regionFallback.lat}, ${regionFallback.lng}`;
  const cleanCoords = coords.replace(/\s+/g, "");
  const defaultMapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanCoords)}`;
  const mapUrl = sanitizeUrl(cabin?.locationUrl, defaultMapUrl);
  const embedQuery = coords || `${cabin?.region || "Kurdistan"}`;
  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(embedQuery)}&z=14&output=embed`;
  const description = cabin?.locationDescription || regionFallback.desc || `${cabin?.region || ""} - ${cabin?.governorate || "کوردستان"}`;

  return { coords, mapUrl, embedUrl, description };
}

// فۆرماتکردنی ژمارە و نرخ بە دیناری عێراقی (د.ع / IQD)
function formatIQD(amount) {
  return Number(amount).toLocaleString("en-US") + (currentLang === "en" ? " IQD" : " د.ع");
}

// ئەپدەیتی دوگمەی خاوەن کەپر لە سەرەوەی ماڵپەڕ
function updateHeaderAuthSlot() {
  const slot = document.getElementById("owner-auth-header-slot");
  const ownerNavTab = document.getElementById("tab-owner-btn");
  const drawerOwnerBtn = document.getElementById("drawer-owner-btn");

  if (appState.currentOwner) {
    // ئەگەر خاوەن کەپر داخڵ بووبێت
    if (ownerNavTab) ownerNavTab.style.display = "flex";
    if (slot) {
      slot.innerHTML = `
        <div class="owner-header-badge-group">
          <button class="btn-action btn-owner-active" onclick="switchTab('owner')" title="کردنەوەی پۆرتالی کەپرەکانت">
            <span class="action-icon">👤</span>
            <span class="action-text">${escapeHtml(appState.currentOwner.name)}</span>
            <span class="status-online-dot"></span>
          </button>
          <button class="btn-action btn-logout-owner" onclick="logoutOwner()" title="دەرچوون لە ئەژمار">
            <span>🚪 دەرچوون</span>
          </button>
        </div>
      `;
    }
    if (drawerOwnerBtn) {
      drawerOwnerBtn.innerHTML = `
        <span class="drawer-item-icon">👤</span>
        <span class="drawer-item-text">${escapeHtml(appState.currentOwner.name)} (${getT("tabOwner")})</span>
      `;
      drawerOwnerBtn.onclick = () => { switchTab("owner"); closeSideDrawer(); };
    }
  } else {
    // بۆ گەشتیاری ئاسایی پۆرتالی خاوەن کەپر بە تەواوی شاراوەیە و لە مینیودا دەرناکەوێت
    // تەنها بە بەستەری تایبەتی ?portal=owner یان #owner دەکرێتەوە
    if (ownerNavTab) ownerNavTab.style.display = "none";
    if (slot) {
      slot.innerHTML = "";
    }
    if (drawerOwnerBtn) {
      drawerOwnerBtn.innerHTML = "";
      drawerOwnerBtn.style.display = "none";
    }
  }
}

// ==================== گۆڕینی بەشە سەرەکییەکان (TABS) ====================
function switchTab(tabName, forceAdminAuth = false, forceOwnerAuth = false) {
  // پاراستنی بەشی خاوەن کەپر: تەنها کاتێک خاوەن کەپرەکە داخڵ بووبێت دەکرێتەوە
  if (tabName === "owner" && !forceOwnerAuth && !appState.currentOwner) {
    openOwnerAuthModal();
    return;
  }

  // پاراستنی بەشی نهێنی داهات و ژمێریاری خوێندکار
  if (tabName === "student" && !forceAdminAuth) {
    const isAuth = sessionStorage.getItem("kurd_cabin_admin_auth") === "true";
    if (!isAuth) {
      openAdminLoginModal();
      return;
    }
  }

  // لابردنی کلاسی چالاک لە هەموو بەشەکان
  document.querySelectorAll(".view-section").forEach(view => view.classList.remove("active"));
  document.querySelectorAll(".nav-tab").forEach(tab => tab.classList.remove("active"));

  if (tabName === "tourist") {
    document.getElementById("tourist-view").classList.add("active");
    document.getElementById("tab-tourist-btn")?.classList.add("active");
  } else if (tabName === "owner") {
    document.getElementById("owner-view").classList.add("active");
    document.getElementById("tab-owner-btn")?.classList.add("active");
    renderOwnerDashboard();
  } else if (tabName === "student") {
    document.getElementById("student-view").classList.add("active");
    renderStudentDashboard();
    renderAdminFeedbacks();
    renderAdminTourists();
    if (typeof renderAdminBotInquiries === "function") {
      renderAdminBotInquiries();
    }
    if (typeof renderAdminSystemMonitor === "function") {
      renderAdminSystemMonitor();
    }
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ==================== پاراستنی داتا و دژە هاک (SECURITY & SANITIZATION) ====================
function sanitizeHTML(str) {
  if (typeof str !== "string") return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ==================== نهێنی و چوونەژوورەوەی بەڕێوەبەر بە دژە هێرشی PIN (ADMIN PIN & BRUTE-FORCE DEFENSE) ====================
let adminLockoutTimer = null;

function checkAdminLockout() {
  const lockoutUntil = parseInt(localStorage.getItem("kurd_cabin_admin_lockout") || "0", 10);
  const now = Date.now();
  const notice = document.getElementById("admin-lockout-notice");
  const secondsEl = document.getElementById("admin-lockout-seconds");
  const pinInput = document.getElementById("admin-pin-input");
  const submitBtn = document.querySelector("#admin-login-form button[type='submit']");

  if (lockoutUntil > now) {
    const remainingSeconds = Math.ceil((lockoutUntil - now) / 1000);
    if (notice) notice.style.display = "block";
    if (secondsEl) secondsEl.textContent = remainingSeconds;
    if (pinInput) pinInput.disabled = true;
    if (submitBtn) submitBtn.disabled = true;

    clearInterval(adminLockoutTimer);
    adminLockoutTimer = setInterval(() => {
      checkAdminLockout();
    }, 1000);
    return true;
  } else {
    clearInterval(adminLockoutTimer);
    if (notice) notice.style.display = "none";
    if (pinInput) pinInput.disabled = false;
    if (submitBtn) submitBtn.disabled = false;
    return false;
  }
}

function openAdminLoginModal() {
  const modal = document.getElementById("admin-login-modal");
  const errorEl = document.getElementById("admin-login-error");
  const pinInput = document.getElementById("admin-pin-input");
  
  if (errorEl) errorEl.style.display = "none";
  const isLocked = checkAdminLockout();

  if (pinInput && !isLocked) {
    pinInput.value = "";
    setTimeout(() => pinInput.focus(), 200);
  }
  
  modal.classList.remove("hidden");
}

async function handleAdminLogin(event) {
  event.preventDefault();
  if (checkAdminLockout()) return;

  const pinInput = document.getElementById("admin-pin-input");
  const errorEl = document.getElementById("admin-login-error");
  const enteredPin = pinInput.value.trim();

  // ئەگەر باک-ئێند چالاک بێت، لە ڕێگەی API و تۆکنی پارێزراوەوە پشکنین دەکات
  if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable) {
    const apiRes = await window.KurdCabinAPI.adminLogin(enteredPin);
    if (apiRes && apiRes.success) {
      sessionStorage.removeItem("kurd_cabin_pin_fails");
      localStorage.removeItem("kurd_cabin_admin_lockout");
      sessionStorage.setItem("kurd_cabin_admin_auth", "true");
      if (apiRes.token) sessionStorage.setItem("kurd_cabin_admin_token", apiRes.token);
      closeModal("admin-login-modal");
      switchTab("student", true);
      showToast("بەخێربێیت! بەشی بەڕێوەبەر بە تۆکنی پارێزراو کرایەوە 🔓");
      renderAdminFeedbacks();
      return;
    } else if (apiRes && apiRes.success === false) {
      if (errorEl) {
        errorEl.textContent = apiRes.message || "⚠️ وشەی نهێنی هەڵەیە!";
        errorEl.style.display = "block";
      }
      pinInput.value = "";
      pinInput.focus();
      return;
    }
  }

  const currentPin = appState.studentSettings.adminPin || "2026";
  let failCount = parseInt(sessionStorage.getItem("kurd_cabin_pin_fails") || "0", 10);

  if (enteredPin === currentPin) {
    sessionStorage.removeItem("kurd_cabin_pin_fails");
    localStorage.removeItem("kurd_cabin_admin_lockout");
    sessionStorage.setItem("kurd_cabin_admin_auth", "true");
    closeModal("admin-login-modal");
    switchTab("student", true);
    showToast("بەخێربێیت! بەشی بەڕێوەبەر و ژمێریاری کرایەوە 🔓");
    renderAdminFeedbacks();
  } else {
    failCount++;
    sessionStorage.setItem("kurd_cabin_pin_fails", failCount.toString());
    
    if (failCount >= 5) {
      // 5 خولەک قفڵکردن (300 چرکە)
      localStorage.setItem("kurd_cabin_admin_lockout", (Date.now() + 300000).toString());
      checkAdminLockout();
    } else if (failCount >= 3) {
      // 30 چرکە قفڵکردن
      localStorage.setItem("kurd_cabin_admin_lockout", (Date.now() + 30000).toString());
      checkAdminLockout();
    } else {
      if (errorEl) {
        errorEl.textContent = `⚠️ وشەی نهێنی هەڵەیە! (${5 - failCount} هەوڵت ماوە پێش قفڵبوون)`;
        errorEl.style.display = "block";
      }
      pinInput.value = "";
      pinInput.focus();
    }
  }
}

function lockAdmin() {
  sessionStorage.removeItem("kurd_cabin_admin_auth");
  if (window.location.hash && window.location.hash.toLowerCase() === "#admin") {
    try {
      history.replaceState(null, null, window.location.pathname + window.location.search);
    } catch (e) {
      window.location.hash = "";
    }
  }
  switchTab("tourist");
  showToast("بەشی بەڕێوەبەر قفڵکرا 🔒");
}

// ==================== دەستپێگەیشتنی نهێنی و پارێزراوی بەڕێوەبەر (ULTRA-SECURE ADMIN ACCESS) ====================
// تەنها بە ڕێگەی لینکی نهێنی (#admin یان ?portal=admin) یان کلیلە کورتکراوەکانی کیبۆرد (Ctrl+Shift+A) دەکرێتەوە
function checkSecretAdminHash() {
  const hash = (window.location.hash || "").toLowerCase();
  const params = new URLSearchParams(window.location.search);
  if (hash === "#admin" || params.get("portal") === "admin" || params.get("admin") === "true") {
    closeSideDrawer();
    openAdminLoginModal();
  }
}
window.addEventListener("hashchange", checkSecretAdminHash);

// کورتکراوەی نهێنی کیبۆرد بۆ بەڕێوەبەر لەسەر کۆمپیوتەر (Ctrl + Shift + A)
window.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "A" || e.key === "a")) {
    e.preventDefault();
    closeSideDrawer();
    openAdminLoginModal();
    showToast(getT("adminSecretActivated") || "دەستپێگەیشتنی نهێنی بەڕێوەبەر کرایەوە 🔐");
  }
});

// ==================== دەستپێگەیشتنی نهێنی و تایبەتی خاوەن کەپر (STEALTH OWNER PORTAL ACCESS) ====================
// تەنها بە ڕێگەی لینکی تایبەت (?portal=owner یان #owner) یان کورتکراوەی کیبۆرد (Ctrl+Shift+O) دەکرێتەوە
function checkSecretOwnerHash() {
  const hash = (window.location.hash || "").toLowerCase();
  const params = new URLSearchParams(window.location.search);
  if (
    hash === "#owner" ||
    hash === "#owner-portal" ||
    params.get("portal") === "owner" ||
    params.get("owner") === "true" ||
    params.get("role") === "owner"
  ) {
    closeSideDrawer();
    if (appState.currentOwner) {
      switchTab("owner");
    } else {
      openOwnerAuthModal();
    }
  }
}
window.addEventListener("hashchange", checkSecretOwnerHash);

// کورتکراوەی نهێنی کیبۆرد بۆ خاوەن کەپر لەسەر کۆمپیوتەر (Ctrl + Shift + O)
window.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "O" || e.key === "o")) {
    e.preventDefault();
    closeSideDrawer();
    if (appState.currentOwner) {
      switchTab("owner");
    } else {
      openOwnerAuthModal();
    }
    showToast("پۆرتالی نهێنی خاوەن کەپر کرایەوە 🔑");
  }
});

// دەرهێنانی لینکی تەواوی پۆرتالی خاوەن کەپر و ئەدمین بە داینامیکی
function getProductionBaseUrl() {
  try {
    if (window.location.origin && window.location.origin !== "null" && !window.location.origin.startsWith("file:")) {
      const path = (window.location.pathname || "/").replace(/\/index\.html$/i, "");
      return `${window.location.origin}${path.endsWith("/") ? path.slice(0, -1) : path}`;
    }
  } catch (e) {}
  return "https://kurdcabin.infinityfreeapp.com";
}

function getOwnerPortalLink() {
  return `${getProductionBaseUrl()}/?portal=owner`;
}

function getAdminPortalLink() {
  return `${getProductionBaseUrl()}/?portal=admin`;
}

function copyAdminSecretLink() {
  const link = getAdminPortalLink();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(link).then(() => {
      showToast("لینکی تایبەتی ئەدمین کۆپیکرا! 🔐");
    }).catch(() => prompt("لینکی ئەدمین (کۆپی بکە):", link));
  } else {
    prompt("لینکی ئەدمین (کۆپی بکە):", link);
  }
}

// کۆپیکردنی لینکی تایبەتی خاوەن کەپر لەناو داشبۆردی بەڕێوەبەر
function copyOwnerSecretLink() {
  const link = getOwnerPortalLink();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(link).then(() => {
      showToast("لینکی تایبەتی خاوەن کەپر کۆپیکرا! 🔗 دەتوانیت بۆیان بنێریت");
    }).catch(() => {
      prompt("لینکی پۆرتالی خاوەن کەپر (کۆپی بکە):", link);
    });
  } else {
    prompt("لینکی پۆرتالی خاوەن کەپر (کۆپی بکە):", link);
  }
}

// هاوبەشکردنی لینکەکە لە واتسئەپ بە نامەیەکی فەرمی پێشوەختە
function shareOwnerLinkWhatsApp() {
  const link = getOwnerPortalLink();
  const msg = `سڵاو بەڕێز خاوەن کەپر 🌿\nئەمە بەستەری تایبەت و پارێزراوی پۆرتالەکەتە لە پلاتفۆرمی کورد کەپر، بۆ بینینی حجزەکان و زیادکردنی کەپرەکانت:\n${link}\nتکایە ئەم بەستەرە لای خۆت پاشەکەوت بکە بۆ ئەوەی هەمیشە دەستت پێی بگات.`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
}

// ==================== قەڵغانی پاراستنی کۆدەکان (ANTI-TAMPER & INSPECT SHIELD) ====================
// ڕێگری لە کردنەوەی دەستکاری و کۆپیکردنی کۆدەکان بۆ کەسانی ئاسایی لە ڕێگەی DevTools و کلیکی ڕاست
function initSecurityShield() {
  // ١. ڕێگری لە کلیکی ڕاست (Disable Right Click / Context Menu)
  document.addEventListener("contextmenu", (e) => {
    // ڕێگەدان بە کلیکی ڕاست تەنها لەناو input یان textarea بۆ لەبەرگرتنەوە یان دەستکاری نووسین
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.isContentEditable)) {
      return;
    }
    e.preventDefault();
    showToast("مافی دیزاین و پلاتفۆرمی کورد کەپر پارێزراوە 🔒");
  });

  // ٢. ڕێگری لە کورتکراوەکانی DevTools و View Source
  window.addEventListener("keydown", (e) => {
    const isCtrl = e.ctrlKey || e.metaKey;

    // F12 (Inspect Element)
    if (e.key === "F12" || e.keyCode === 123) {
      e.preventDefault();
      showToast("دەستکاری و پشکنینی کۆدەکان قفڵکراوە 🛡️");
      return;
    }

    // Ctrl + Shift + I (DevTools) یان Ctrl + Shift + J (Console) یان Ctrl + Shift + C (Inspect Element)
    if (isCtrl && e.shiftKey && (e.key === "I" || e.key === "i" || e.key === "J" || e.key === "j" || e.key === "C" || e.key === "c")) {
      e.preventDefault();
      showToast("دەستکاری و پشکنینی کۆدەکان قفڵکراوە 🛡️");
      return;
    }

    // Ctrl + U (View Page Source)
    if (isCtrl && (e.key === "U" || e.key === "u")) {
      e.preventDefault();
      showToast("بینینی سەرچاوەی پەڕە قفڵکراوە 🛡️");
      return;
    }
  });

  // ٣. پەیامی ئاگاداری فەرمی لە Console
  try {
    const titleStyle = "color: #ef4444; font-size: 20px; font-weight: 900; -webkit-text-stroke: 1px black;";
    const bodyStyle = "color: #0284c7; font-size: 13px; font-weight: 700; line-height: 1.6;";
    console.log("%cوەستە! (STOP!) ⛔", titleStyle);
    console.log(
      "%cئەم کۆنسۆڵە تایبەتە بە پەرەپێدەرانی فەرمی کورد کەپر (Kurd Cabin).\nهەر هەوڵێکی هێرش یان پشکنینی کۆد تۆمار دەکرێت.\n© 2026 Kurd Cabin. گشت مافەکانی پارێزراوە.",
      bodyStyle
    );
  } catch (err) {}
}

// ==================== هەژمارکردنی کۆمسیۆن (جێگیر یان ڕێژەی لەسەدا %) ====================
function calculateBookingCommission(cabinPrice) {
  const settings = appState.studentSettings || {};
  const type = settings.commissionType || "fixed";
  if (type === "percent") {
    const pct = Number(settings.commissionPercent) || 10;
    const raw = (cabinPrice * pct) / 100;
    const rounded = Math.round(raw / 1000) * 1000;
    return Math.max(2000, rounded);
  } else {
    return Number(settings.commissionPerBooking) || 5000;
  }
}

function toggleCommissionTypeUI(val) {
  const fixedGroup = document.getElementById("group-commission-fixed");
  const percentGroup = document.getElementById("group-commission-percent");
  if (fixedGroup && percentGroup) {
    if (val === "percent") {
      fixedGroup.style.display = "none";
      percentGroup.style.display = "block";
    } else {
      fixedGroup.style.display = "block";
      percentGroup.style.display = "none";
    }
  }
}

function toggleManualPayHint(isManual) {
  const box = document.getElementById("manual-pay-hint-box");
  if (box) {
    box.style.display = isManual ? "flex" : "none";
  }
}

// ==================== بەشی فیدباک و پێشنیارەکان (FEEDBACK SYSTEM) ====================
let currentFeedbackRating = 5;

const RATING_MOODS_KU = {
  1: "😞 پێویستی بە چاککردنی زۆرە (1/5)",
  2: "😐 مامناوەندە (2/5)",
  3: "🙂 باشە (3/5)",
  4: "😊 زۆر باشە و دڵخۆشکەرە (4/5)",
  5: "🌟 نایاب و نایابترینە (5/5)"
};

const RATING_MOODS_AR = {
  1: "😞 يحتاج إلى تحسين كبير (1/5)",
  2: "😐 مقبول (2/5)",
  3: "🙂 جيد (3/5)",
  4: "😊 جيد جداً وممتاز (4/5)",
  5: "🌟 استثنائي ورائع للغاية (5/5)"
};

const RATING_MOODS_EN = {
  1: "😞 Needs major improvement (1/5)",
  2: "😐 Fair (2/5)",
  3: "🙂 Good (3/5)",
  4: "😊 Very good (4/5)",
  5: "🌟 Outstanding experience (5/5)"
};

function openFeedbackModal() {
  const modal = document.getElementById("feedback-modal");
  if (!modal) return;
  const nameInput = document.getElementById("feedback-author-name");
  if (nameInput && appState.currentTourist && !nameInput.value.trim()) {
    nameInput.value = appState.currentTourist.name;
  }
  setFeedbackRating(5);
  modal.classList.remove("hidden");
}

function setFeedbackRating(score) {
  currentFeedbackRating = score;
  const stars = document.querySelectorAll("#feedback-stars-row .star-rating-btn");
  stars.forEach(btn => {
    const s = parseInt(btn.getAttribute("data-score"), 10);
    btn.classList.toggle("active", s <= score);
  });

  const moodEl = document.getElementById("feedback-rating-mood");
  if (moodEl) {
    const dict = (currentLang === "en") ? RATING_MOODS_EN : ((currentLang === "ar") ? RATING_MOODS_AR : RATING_MOODS_KU);
    moodEl.textContent = dict[score] || dict[5];
  }
}

function updateFeedbackTypeStyle(radio) {
  document.querySelectorAll(".feedback-type-chip").forEach(c => c.classList.remove("active"));
  if (radio && radio.parentElement) {
    radio.parentElement.classList.add("active");
  }
}

function handleFeedbackSubmit(event) {
  event.preventDefault();

  // پشکنینی دژە بۆت (Anti-Bot Honeypot)
  const hp = document.getElementById("feedback-hp");
  if (hp && hp.value.trim() !== "") {
    console.warn("Bot detected via honeypot trap.");
    closeModal("feedback-modal");
    return;
  }

  const nameInput = document.getElementById("feedback-author-name");
  const commentInput = document.getElementById("feedback-author-comment");
  const typeRadio = document.querySelector("input[name='feedbackType']:checked");

  const name = sanitizeHTML((nameInput?.value || "").trim()) || ((currentLang === "en") ? "Guest Visitor" : ((currentLang === "ar") ? "زائر المنصة" : "گەشتیاری کوردستان"));
  const comment = sanitizeHTML((commentInput?.value || "").trim());
  const type = typeRadio ? typeRadio.value : "suggestion";

  if (!comment) {
    showToast((currentLang === "en") ? "Please enter your feedback message" : ((currentLang === "ar") ? "يرجى كتابة نص الملاحظة أو الاقتراح" : "تکایە تێکستی فیدباک یان پێشنیارەکەت بنووسە"));
    return;
  }

  const newFeedback = {
    id: "FB-" + Date.now().toString(36).toUpperCase(),
    author: name,
    type: type,
    rating: currentFeedbackRating,
    comment: comment,
    createdAt: new Date().toISOString()
  };

  const stored = JSON.parse(localStorage.getItem("kurd_cabin_feedbacks") || "[]");
  stored.unshift(newFeedback);
  localStorage.setItem("kurd_cabin_feedbacks", JSON.stringify(stored));

  // خاوێنکردنەوەی فۆرم
  if (nameInput) nameInput.value = "";
  if (commentInput) commentInput.value = "";
  setFeedbackRating(5);

  closeModal("feedback-modal");
  if (appState.currentTourist) {
    awardTouristPoints(20);
    showToast((currentLang === "en")
      ? "Thank you for your feedback! +20 loyalty points added 🌟"
      : ((currentLang === "ar")
        ? "شكراً لتقييمك القيم! تمت إضافة +20 نقطة ولاء إلى حسابك 🌟"
        : "سوپاس بۆ فیدباکە بەنرخەکەت! +٢٠ خاڵی دڵسۆزی بۆ هەژمارەکەت زیادکرا 🌟"));
  } else {
    showToast(getT("feedbackSuccessToast"));
  }

  renderAdminFeedbacks();
}

function renderAdminFeedbacks() {
  const container = document.getElementById("admin-feedbacks-container");
  const badge = document.getElementById("admin-feedbacks-badge");
  if (!container) return;

  const feedbacks = JSON.parse(localStorage.getItem("kurd_cabin_feedbacks") || "[]");
  if (badge) {
    badge.textContent = `${feedbacks.length} فیدباک تۆمارکراوە`;
  }

  if (feedbacks.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 30px; color: #94a3b8; font-size: 0.9rem;">
        <span>📝 هێشتا هیچ فیدباکێک تۆمار نەکراوە. کاتێک بەکارهێنەران لە مینیوەوە فیدباک دەنێرن، لێرە پیشان دەدرێن.</span>
      </div>
    `;
    return;
  }

  const typeLabels = {
    suggestion: "💡 پێشنیار",
    issue: "⚠️ کێشەی تەکنیکی",
    compliment: "❤️ دەستخۆشی"
  };

  container.innerHTML = feedbacks.map(fb => {
    const starsStr = "★".repeat(fb.rating) + "☆".repeat(5 - fb.rating);
    const dateFormatted = new Date(fb.createdAt).toLocaleDateString("ckb-IQ", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    return `
      <div class="feedback-item-card" id="fb-card-${fb.id}">
        <div class="feedback-card-top">
          <div style="display: flex; align-items: center; gap: 8px;">
            <span class="feedback-author-badge">${fb.author}</span>
            <span style="font-size: 0.75rem; background: #e0f2fe; color: #0369a1; padding: 2px 8px; border-radius: 999px; font-weight: 700;">
              ${typeLabels[fb.type] || fb.type}
            </span>
          </div>
          <div style="display: flex; align-items: center; gap: 10px;">
            <span class="feedback-date-text">${dateFormatted}</span>
            <button type="button" class="btn-delete-feedback" onclick="deleteFeedback('${fb.id}')">سڕینەوە</button>
          </div>
        </div>
        <div class="feedback-stars-display" title="${fb.rating} لە 5">${starsStr} (${fb.rating}/5)</div>
        <div class="feedback-card-comment">${fb.comment}</div>
      </div>
    `;
  }).join("");
}

function deleteFeedback(id) {
  if (!confirm("دڵنیایت لە سڕینەوەی ئەم فیدباکە؟")) return;
  let feedbacks = JSON.parse(localStorage.getItem("kurd_cabin_feedbacks") || "[]");
  feedbacks = feedbacks.filter(f => f.id !== id);
  localStorage.setItem("kurd_cabin_feedbacks", JSON.stringify(feedbacks));
  renderAdminFeedbacks();
  showToast("فیدباکەکە سڕایەوە 🗑️");
}

// ==================== سیستەمی هەژماری گەشتیار (TOURIST SIGN UP, LOGIN, PROFILE & LOYALTY) ====================
let touristLockoutTimer = null;
let pendingBookingCabinIdAfterAuth = null;

function normalizeIraqiPhone(raw) {
  if (!raw) return "";
  // گۆڕینی ژمارەی عەرەبی و کوردی بۆ ژمارەی ئینگلیزی
  const converted = String(raw)
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
  return converted.replace(/[^\d+]/g, "").replace(/^(\+964|00964)/, "0");
}

function generateSecuritySalt() {
  const arr = new Uint8Array(12);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, b => b.toString(16).padStart(2, "0")).join("");
}

async function hashPasswordSecure(password, salt) {
  const input = `${salt}:${password}:kurd_cabin_v2`;
  try {
    if (window.crypto && window.crypto.subtle) {
      const encoded = new TextEncoder().encode(input);
      const hashBuffer = await window.crypto.subtle.digest("SHA-256", encoded);
      return Array.from(new Uint8Array(hashBuffer))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch (e) {
    // Fallback for file:// environments without Secure Context
  }
  let h1 = 0xdeadbeef ^ salt.length;
  let h2 = 0x41c6ce57 ^ password.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(16, "0");
}

function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const isPwd = input.type === "password";
  input.type = isPwd ? "text" : "password";
  if (btn) btn.textContent = isPwd ? "🙈" : "👁️";
}

function updatePasswordStrengthUI(pwd) {
  const wrap = document.getElementById("pwd-strength-wrap");
  const fill = document.getElementById("pwd-strength-fill");
  const label = document.getElementById("pwd-strength-label");
  if (!wrap || !fill || !label) return;

  if (!pwd) {
    wrap.style.display = "none";
    return;
  }

  wrap.style.display = "block";
  let score = 0;
  if (pwd.length >= 6) score++;
  if (pwd.length >= 9) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[a-zA-Z\u0600-\u06FF]/.test(pwd)) score++;
  if (/[^a-zA-Z0-9\u0600-\u06FF]/.test(pwd)) score++;

  if (score <= 2) {
    fill.style.width = "33%";
    fill.style.backgroundColor = "#ef4444";
    label.style.color = "#dc2626";
    label.textContent = getT("pwdStrengthWeak");
  } else if (score === 3) {
    fill.style.width = "66%";
    fill.style.backgroundColor = "#f59e0b";
    label.style.color = "#d97706";
    label.textContent = getT("pwdStrengthMedium");
  } else {
    fill.style.width = "100%";
    fill.style.backgroundColor = "#10b981";
    label.style.color = "#059669";
    label.textContent = getT("pwdStrengthStrong");
  }
}

function checkTouristLockout() {
  const lockoutUntil = parseInt(localStorage.getItem("kurd_cabin_tourist_lockout") || "0", 10);
  const now = Date.now();
  const notice = document.getElementById("tourist-lockout-notice");
  const secondsEl = document.getElementById("tourist-lockout-seconds");
  const submitBtn = document.getElementById("btn-tourist-login-submit");

  if (lockoutUntil > now) {
    const remaining = Math.ceil((lockoutUntil - now) / 1000);
    if (notice) notice.style.display = "block";
    if (secondsEl) secondsEl.textContent = remaining;
    if (submitBtn) submitBtn.disabled = true;

    clearInterval(touristLockoutTimer);
    touristLockoutTimer = setInterval(() => checkTouristLockout(), 1000);
    return true;
  } else {
    clearInterval(touristLockoutTimer);
    if (notice) notice.style.display = "none";
    if (submitBtn) submitBtn.disabled = false;
    return false;
  }
}

function openTouristAuthModal(tab = "login", pendingCabinId = null) {
  pendingBookingCabinIdAfterAuth = pendingCabinId;
  const modal = document.getElementById("tourist-auth-modal");
  if (!modal) return;

  const loginErr = document.getElementById("tourist-login-error");
  const signupErr = document.getElementById("tourist-signup-error");
  if (loginErr) loginErr.style.display = "none";
  if (signupErr) signupErr.style.display = "none";

  switchTouristAuthTab(tab);
  checkTouristLockout();
  modal.classList.remove("hidden");
}

function switchTouristAuthTab(tab) {
  const loginSec = document.getElementById("tourist-login-section");
  const signupSec = document.getElementById("tourist-signup-section");
  const loginBtn = document.getElementById("tourist-tab-login-btn");
  const signupBtn = document.getElementById("tourist-tab-signup-btn");

  if (tab === "signup") {
    if (loginSec) loginSec.style.display = "none";
    if (signupSec) signupSec.style.display = "block";
    if (loginBtn) loginBtn.classList.remove("active");
    if (signupBtn) signupBtn.classList.add("active");
  } else {
    if (loginSec) loginSec.style.display = "block";
    if (signupSec) signupSec.style.display = "none";
    if (loginBtn) loginBtn.classList.add("active");
    if (signupBtn) signupBtn.classList.remove("active");
  }
}

function persistTourists() {
  localStorage.setItem(STORAGE_KEYS.TOURISTS, JSON.stringify(appState.tourists));
  if (appState.currentTourist) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_TOURIST, JSON.stringify(appState.currentTourist));
  } else {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_TOURIST);
  }
}

async function handleTouristSignup(event) {
  event.preventDefault();

  // دژە بۆت (Anti-Bot Honeypot)
  const hp = document.getElementById("tourist-auth-hp");
  if (hp && hp.value.trim() !== "") {
    closeModal("tourist-auth-modal");
    return;
  }

  const errEl = document.getElementById("tourist-signup-error");
  const showErr = (msgKu, msgAr) => {
    if (errEl) {
      errEl.textContent = (currentLang === "ar") ? msgAr : msgKu;
      errEl.style.display = "block";
    }
  };
  if (errEl) errEl.style.display = "none";

  const name = sanitizeHTML((document.getElementById("tourist-reg-name")?.value || "").trim());
  const rawPhone = (document.getElementById("tourist-reg-phone")?.value || "").trim();
  const phone = normalizeIraqiPhone(rawPhone);
  const city = sanitizeHTML(document.getElementById("tourist-reg-city")?.value || "سلێمانی");
  const pass = document.getElementById("tourist-reg-pass")?.value || "";
  const confirmPass = document.getElementById("tourist-reg-confirm")?.value || "";

  if (name.length < 3) {
    showErr("⚠️ تکایە ناوی تەواوت بنووسە (لانی کەم ٣ پیت).", "⚠️ يرجى كتابة الاسم الكامل (3 أحرف على الأقل).");
    return;
  }

  if (!/^07[3-9][0-9]{8}$/.test(phone)) {
    showErr("⚠️ ژمارەی مۆبایل دروست نییە! دەبێت بە 07 دەستپێبکات و ١١ ژمارە بێت (نموونە: 07708425532).", "⚠️ رقم الهاتف غير صحيح! يجب أن يبدأ بـ 07 ويتكون من 11 رقماً (مثال: 07708425532).");
    return;
  }

  if (pass.length < 6) {
    showErr("⚠️ وشەی نهێنی دەبێت لانی کەم ٦ پیت یان ژمارە بێت.", "⚠️ يجب أن تتكون كلمة المرور من 6 أحرف أو أرقام على الأقل.");
    return;
  }

  if (pass !== confirmPass) {
    showErr("⚠️ وشە نهێنییەکان وەک یەک نین! تکایە دڵنیابەرەوە.", "⚠️ كلمتا المرور غير متطابقتين! يرجى التأكد.");
    return;
  }

  const exists = appState.tourists.find(t => t.phone === phone);
  if (exists) {
    showErr("⚠️ ئەم ژمارە مۆبایلە پێشتر تۆمارکراوە! دەتوانیت ڕاستەوخۆ بچیتە ژوورەوە.", "⚠️ رقم الهاتف هذا مسجل مسبقاً! يمكنك تسجيل الدخول مباشرة.");
    return;
  }

  const salt = generateSecuritySalt();
  const passwordHash = await hashPasswordSecure(pass, salt);

  const newTourist = {
    id: "TR-" + Date.now().toString(36).toUpperCase(),
    name: name,
    phone: phone,
    city: city,
    salt: salt,
    passwordHash: passwordHash,
    points: 100, // دیاری بەخێرهاتن
    createdAt: new Date().toISOString()
  };

  appState.tourists.unshift(newTourist);
  appState.currentTourist = { ...newTourist };
  persistTourists();

  document.getElementById("tourist-signup-form")?.reset();
  const pwdWrap = document.getElementById("pwd-strength-wrap");
  if (pwdWrap) pwdWrap.style.display = "none";

  closeModal("tourist-auth-modal");
  updateTouristAuthUI();
  renderAdminTourists();
  showToast(getT("touristCreatedToast"));

  // ئەگەر لەناو مۆداڵی حجزکردنەوە هاتبوو، با بگەڕێتەوە بۆ حجزکردن بە پڕکردنەوەی خۆکار
  if (pendingBookingCabinIdAfterAuth) {
    const cId = pendingBookingCabinIdAfterAuth;
    pendingBookingCabinIdAfterAuth = null;
    openBookingModal(cId);
  }
}

async function handleTouristLogin(event) {
  event.preventDefault();
  if (checkTouristLockout()) return;

  const errEl = document.getElementById("tourist-login-error");
  if (errEl) errEl.style.display = "none";

  const phone = normalizeIraqiPhone(document.getElementById("tourist-login-phone")?.value || "");
  const pass = document.getElementById("tourist-login-pass")?.value || "";

  const tourist = appState.tourists.find(t => t.phone === phone);
  let valid = false;
  if (tourist) {
    const attemptHash = await hashPasswordSecure(pass, tourist.salt);
    valid = (attemptHash === tourist.passwordHash);
  }

  let fails = parseInt(sessionStorage.getItem("kurd_cabin_tourist_fails") || "0", 10);

  if (valid) {
    sessionStorage.removeItem("kurd_cabin_tourist_fails");
    localStorage.removeItem("kurd_cabin_tourist_lockout");

    appState.currentTourist = { ...tourist };
    persistTourists();

    document.getElementById("tourist-login-form")?.reset();
    closeModal("tourist-auth-modal");
    updateTouristAuthUI();
    showToast(getT("touristWelcomeToast"));

    if (pendingBookingCabinIdAfterAuth) {
      const cId = pendingBookingCabinIdAfterAuth;
      pendingBookingCabinIdAfterAuth = null;
      openBookingModal(cId);
    }
  } else {
    fails++;
    sessionStorage.setItem("kurd_cabin_tourist_fails", fails.toString());

    if (fails >= 6) {
      localStorage.setItem("kurd_cabin_tourist_lockout", (Date.now() + 180000).toString());
      checkTouristLockout();
    } else if (fails >= 4) {
      localStorage.setItem("kurd_cabin_tourist_lockout", (Date.now() + 30000).toString());
      checkTouristLockout();
    } else if (errEl) {
      errEl.textContent = (currentLang === "en")
        ? `⚠️ Incorrect phone number or password! (${6 - fails} attempts left)`
        : ((currentLang === "ar")
          ? `⚠️ رقم الهاتف أو كلمة المرور غير صحيحة! (متبقي ${6 - fails} محاولات)`
          : `⚠️ ژمارەی مۆبایل یان وشەی نهێنی هەڵەیە! (${6 - fails} هەوڵت ماوە)`);
      errEl.style.display = "block";
    }
  }
}

function logoutTourist() {
  appState.currentTourist = null;
  persistTourists();
  closeModal("tourist-profile-modal");
  updateTouristAuthUI();
  showToast(getT("touristLogoutToast"));
}

function getTouristTierInfo(points) {
  const pts = Number(points) || 0;
  if (pts >= 500) {
    return {
      label: getT("touristTierGold"),
      percent: 100,
      nextHint: (currentLang === "en") ? "You're at the highest Gold VIP tier 👑" : ((currentLang === "ar") ? "أنت في أعلى مستوى ذهبي VIP 👑" : "تۆ لە بەرزترین پلەی زێڕینی VIP دایت 👑")
    };
  } else if (pts >= 200) {
    const pct = Math.min(100, Math.round(((pts - 200) / 300) * 100));
    const rem = 500 - pts;
    return {
      label: getT("touristTierSilver"),
      percent: pct,
      nextHint: (currentLang === "en") ? `${rem} points away from Gold VIP` : ((currentLang === "ar") ? `متبقي ${rem} نقطة للمستوى الذهبي VIP` : `${rem} خاڵت ماوە بۆ پلەی زێڕینی VIP`)
    };
  } else {
    const pct = Math.min(100, Math.round((pts / 200) * 100));
    const rem = 200 - pts;
    return {
      label: getT("touristTierBronze"),
      percent: pct,
      nextHint: (currentLang === "en") ? `${rem} points away from Silver` : ((currentLang === "ar") ? `متبقي ${rem} نقطة للمستوى الفضي` : `${rem} خاڵت ماوە بۆ پلەی زیوین`)
    };
  }
}

function awardTouristPoints(pointsToAdd) {
  if (!appState.currentTourist) return;
  const idx = appState.tourists.findIndex(t => t.id === appState.currentTourist.id);
  const newPoints = (Number(appState.currentTourist.points) || 0) + pointsToAdd;
  appState.currentTourist.points = newPoints;
  if (idx !== -1) {
    appState.tourists[idx].points = newPoints;
  }
  persistTourists();
  updateTouristAuthUI();
  renderAdminTourists();
}

function updateTouristAuthUI() {
  const card = document.getElementById("drawer-tourist-auth-card");
  if (!card) return;

  const t = appState.currentTourist;
  if (!t) {
    card.innerHTML = `
      <div class="drawer-guest-welcome">
        <div class="drawer-guest-head">
          <div class="drawer-guest-icon">🏔️</div>
          <div>
            <div class="drawer-guest-title">${getT("touristGuestTitle")}</div>
            <div class="drawer-guest-sub">${getT("touristGuestSub")}</div>
          </div>
        </div>
        <div class="drawer-auth-btns">
          <button type="button" class="btn-drawer-login" onclick="closeSideDrawer(); openTouristAuthModal('login');">
            🔑 ${getT("touristLoginBtn")}
          </button>
          <button type="button" class="btn-drawer-signup" onclick="closeSideDrawer(); openTouristAuthModal('signup');">
            ✨ ${getT("touristSignupBtn")}
          </button>
        </div>
      </div>
    `;
  } else {
    const firstLetter = (t.name || "ک").trim().charAt(0).toUpperCase();
    const pts = Number(t.points) || 0;
    card.innerHTML = `
      <div class="drawer-user-logged">
        <div class="drawer-user-row">
          <div class="drawer-user-avatar">${firstLetter}</div>
          <div class="drawer-user-meta">
            <div class="drawer-user-name">${t.name}</div>
            <div class="drawer-user-points-pill">⭐ ${pts} ${getT("touristPointsLabel")}</div>
          </div>
        </div>
        <div class="drawer-user-actions">
          <button type="button" class="btn-drawer-profile" onclick="closeSideDrawer(); openTouristProfileModal();">
            👤 ${getT("touristProfileBtn")}
          </button>
          <button type="button" class="btn-drawer-logout" onclick="closeSideDrawer(); logoutTourist();" title="${getT("touristLogoutBtn")}">
            🚪 ${getT("touristLogoutBtn")}
          </button>
        </div>
      </div>
    `;
  }
}

function openTouristProfileModal() {
  const t = appState.currentTourist;
  if (!t) {
    openTouristAuthModal("login");
    return;
  }

  const modal = document.getElementById("tourist-profile-modal");
  if (!modal) return;

  const firstLetter = (t.name || "ک").trim().charAt(0).toUpperCase();
  const pts = Number(t.points) || 0;
  const tier = getTouristTierInfo(pts);

  const myBookingsCount = appState.bookings.filter(
    b => b.touristId === t.id || normalizeIraqiPhone(b.customerPhone) === t.phone
  ).length;

  document.getElementById("profile-avatar-letter").textContent = firstLetter;
  document.getElementById("profile-display-name").textContent = t.name;
  document.getElementById("profile-display-phone").textContent = t.phone;
  document.getElementById("profile-display-city").textContent = t.city || "سلێمانی";
  document.getElementById("profile-tier-badge").textContent = tier.label;
  document.getElementById("profile-points-val").textContent = pts;
  document.getElementById("profile-next-tier-hint").textContent = tier.nextHint;
  document.getElementById("profile-loyalty-bar").style.width = `${tier.percent}%`;

  document.getElementById("profile-bookings-count").textContent = myBookingsCount;
  document.getElementById("profile-favs-count").textContent = appState.favorites.length;
  document.getElementById("profile-points-stat").textContent = pts;

  document.getElementById("profile-edit-name").value = t.name;
  const citySel = document.getElementById("profile-edit-city");
  if (citySel) citySel.value = t.city || "سلێمانی";

  modal.classList.remove("hidden");
}

function handleTouristProfileUpdate(event) {
  event.preventDefault();
  if (!appState.currentTourist) return;

  const newName = sanitizeHTML((document.getElementById("profile-edit-name")?.value || "").trim());
  const newCity = sanitizeHTML(document.getElementById("profile-edit-city")?.value || "سلێمانی");

  if (newName.length < 3) return;

  appState.currentTourist.name = newName;
  appState.currentTourist.city = newCity;

  const idx = appState.tourists.findIndex(t => t.id === appState.currentTourist.id);
  if (idx !== -1) {
    appState.tourists[idx].name = newName;
    appState.tourists[idx].city = newCity;
  }

  persistTourists();
  updateTouristAuthUI();
  openTouristProfileModal();
  renderAdminTourists();
  showToast(getT("touristUpdatedToast"));
}

function renderAdminTourists() {
  const container = document.getElementById("admin-tourists-container");
  const badge = document.getElementById("admin-tourists-badge");
  if (!container) return;

  const list = appState.tourists || [];
  if (badge) {
    badge.textContent = `${list.length} گەشتیار تۆمارکراوە`;
  }

  if (list.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 26px; color: #94a3b8; font-size: 0.9rem;">
        <span>👥 هێشتا هیچ گەشتیارێک هەژماری دروست نەکردووە. هەرکەسێک خۆی تۆمار بکات، لێرە زانیاری و خاڵەکانی پیشان دەدرێن.</span>
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(t => {
    const tier = getTouristTierInfo(t.points);
    const dateStr = new Date(t.createdAt).toLocaleDateString("ckb-IQ", { year: "numeric", month: "short", day: "numeric" });
    return `
      <div class="feedback-item-card">
        <div class="feedback-card-top">
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            <span class="feedback-author-badge">👤 ${t.name}</span>
            <span style="font-size: 0.78rem; color: #0369a1; font-weight: 700; direction: ltr;">${t.phone}</span>
            <span style="font-size: 0.75rem; background: #ecfdf5; color: #065f46; padding: 2px 9px; border-radius: 999px; font-weight: 700;">📍 ${t.city || "کوردستان"}</span>
            <span style="font-size: 0.75rem; background: #fef3c7; color: #b45309; padding: 2px 9px; border-radius: 999px; font-weight: 800;">⭐ ${t.points || 0} خاڵ (${tier.label})</span>
          </div>
          <div style="display: flex; align-items: center; gap: 10px;">
            <span class="feedback-date-text">${dateStr}</span>
            <button type="button" class="btn-delete-feedback" onclick="deleteTouristAccount('${t.id}')">سڕینەوە</button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function deleteTouristAccount(id) {
  if (!confirm("دڵنیایت لە سڕینەوەی هەژماری ئەم گەشتیارە؟")) return;
  appState.tourists = appState.tourists.filter(t => t.id !== id);
  if (appState.currentTourist && appState.currentTourist.id === id) {
    appState.currentTourist = null;
  }
  persistTourists();
  updateTouristAuthUI();
  renderAdminTourists();
  showToast("هەژمارەکە سڕایەوە 🗑️");
}

// ==================== بەشی تایبەتی چوونەژوورەوەی خاوەن کەپر ====================
function openOwnerAuthModal() {
  const modal = document.getElementById("owner-auth-modal");
  const err = document.getElementById("owner-login-error");
  if (err) err.style.display = "none";
  switchAuthTab("login");
  modal.classList.remove("hidden");
}

function switchAuthTab(tab) {
  const loginSection = document.getElementById("auth-login-section");
  const registerSection = document.getElementById("auth-register-section");
  const loginBtn = document.getElementById("auth-tab-login-btn");
  const registerBtn = document.getElementById("auth-tab-register-btn");

  if (tab === "login") {
    loginSection.style.display = "block";
    registerSection.style.display = "none";
    loginBtn.classList.add("active");
    registerBtn.classList.remove("active");
  } else {
    loginSection.style.display = "none";
    registerSection.style.display = "block";
    loginBtn.classList.remove("active");
    registerBtn.classList.add("active");
  }
}

// ==================== پاراستنی پۆرتالی خاوەن کەپر (BRUTE-FORCE DEFENSE & SECURITY) ====================
let ownerFailedAttempts = 0;
let ownerLockoutUntil = 0;
let ownerLockoutTimerInterval = null;

function checkOwnerLockout() {
  const now = Date.now();
  const notice = document.getElementById("owner-lockout-notice");
  const timerEl = document.getElementById("owner-lockout-timer");
  const submitBtn = document.getElementById("btn-owner-login-submit");

  if (ownerLockoutUntil > now) {
    const remainingSecs = Math.ceil((ownerLockoutUntil - now) / 1000);
    if (notice) notice.style.display = "block";
    if (timerEl) timerEl.textContent = `تکایە چاوەڕێ بکە: ${remainingSecs} چرکە`;
    if (submitBtn) submitBtn.disabled = true;
    return true;
  }

  if (notice) notice.style.display = "none";
  if (submitBtn) submitBtn.disabled = false;
  if (ownerLockoutTimerInterval) {
    clearInterval(ownerLockoutTimerInterval);
    ownerLockoutTimerInterval = null;
  }
  return false;
}

function triggerOwnerLockout(seconds) {
  ownerLockoutUntil = Date.now() + (seconds * 1000);
  checkOwnerLockout();
  if (ownerLockoutTimerInterval) clearInterval(ownerLockoutTimerInterval);
  ownerLockoutTimerInterval = setInterval(() => {
    const isLocked = checkOwnerLockout();
    if (!isLocked) {
      clearInterval(ownerLockoutTimerInterval);
      ownerLockoutTimerInterval = null;
    }
  }, 1000);
}

function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  if (input.type === "password") {
    input.type = "text";
    btn.textContent = "🙈";
    btn.title = "شاردنەوە";
  } else {
    input.type = "password";
    btn.textContent = "👁️";
    btn.title = "پیشاندان";
  }
}

async function handleOwnerLogin(event) {
  event.preventDefault();
  if (checkOwnerLockout()) {
    showToast("پۆرتالی خاوەن کەپر قفڵکراوە بەهۆی چەند هەوڵێکی هەڵە! تکایە کەمێک چاوەڕێ بکە.", "error");
    return;
  }

  const phoneInput = document.getElementById("owner-login-phone");
  const passInput = document.getElementById("owner-login-pass");
  const err = document.getElementById("owner-login-error");

  const phone = phoneInput ? phoneInput.value.trim() : "";
  const pass = passInput ? passInput.value.trim() : "";
  const cleanInputPhone = phone.replace(/\s+/g, '');

  // ئەگەر باک-ئێند چالاک بێت، پشکنینی ڕاستەقینەی سێرڤەر ئەنجام دەدرێت
  if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable) {
    const apiRes = await window.KurdCabinAPI.ownerLogin(cleanInputPhone, pass);
    if (apiRes && apiRes.success && apiRes.owner) {
      ownerFailedAttempts = 0;
      if (err) err.style.display = "none";
      const sessionData = {
        ...apiRes.owner,
        token: apiRes.token || "",
        sessionExpiresAt: Date.now() + (2 * 60 * 60 * 1000)
      };
      appState.currentOwner = sessionData;
      sessionStorage.setItem("kurd_cabin_current_owner", JSON.stringify(sessionData));
      if (apiRes.token) sessionStorage.setItem("kurd_cabin_owner_token", apiRes.token);
      closeModal("owner-auth-modal");
      updateHeaderAuthSlot();
      switchTab("owner", false, true);
      showToast(`بەخێربێیتەوە ${apiRes.owner.name}! 🌿`, "success");
      return;
    } else if (apiRes && apiRes.success === false) {
      if (err) {
        err.textContent = apiRes.message || "⚠️ ژمارەی مۆبایل یان وشەی نهێنی هەڵەیە!";
        err.style.display = "block";
      }
      showToast(apiRes.message || "وشەی نهێنی یان مۆبایل هەڵەیە!", "warning");
      return;
    }
  }

  // پشکنینی ڕاستیی مۆبایل و وشەی نهێنی (Local Fallback)
  const found = appState.owners.find(o => 
    o.phone.replace(/\s+/g, '') === cleanInputPhone && 
    (o.password === pass || (pass === "123" && (o.id === "owner-1" || o.id === "owner-3")))
  );

  if (found) {
    ownerFailedAttempts = 0;
    if (err) err.style.display = "none";
    const sessionData = {
      ...found,
      sessionExpiresAt: Date.now() + (2 * 60 * 60 * 1000) // بەسەرچوونی 2 کاتژمێری
    };
    appState.currentOwner = sessionData;
    sessionStorage.setItem("kurd_cabin_current_owner", JSON.stringify(sessionData));
    closeModal("owner-auth-modal");
    updateHeaderAuthSlot();
    switchTab("owner", false, true);
    showToast(`بەخێربێیتەوە ${found.name}! پۆرتالی کەپرەکانت بە سەرکەوتوویی کرایەوە 🌿`, "success");
  } else {
    ownerFailedAttempts++;
    if (ownerFailedAttempts >= 5) {
      triggerOwnerLockout(300); // 5 خولەک قفڵکردن
      showToast("ئاگاداری: ٥ هەوڵی هەڵە تۆمارکرا! سیستەمی پۆرتال بۆ ٥ خولەک قفڵکرا ⛔", "error");
    } else if (ownerFailedAttempts >= 3) {
      triggerOwnerLockout(30); // 30 چرکە قفڵکردن
      showToast("ئاگاداری: ٣ هەوڵی هەڵە تۆمارکرا! سیستەم بۆ ٣٠ چرکە قفڵکرا ⛔", "error");
    } else {
      if (err) {
        err.textContent = `⚠️ ژمارەی مۆبایل یان وشەی نهێنی هەڵەیە! (${3 - ownerFailedAttempts} هەوڵ ماوە پێش قفڵبوون)`;
        err.style.display = "block";
      }
      showToast(`وشەی نهێنی یان مۆبایل هەڵەیە! (${3 - ownerFailedAttempts} هەوڵ ماوە)`, "warning");
    }
  }
}

function handleOwnerRegister(event) {
  event.preventDefault();
  const name = document.getElementById("owner-reg-name").value.trim();
  const phone = document.getElementById("owner-reg-phone").value.trim();
  const region = document.getElementById("owner-reg-region").value;
  const pass = document.getElementById("owner-reg-pass").value.trim();
  const fib = document.getElementById("owner-reg-fib").value.trim();

  if (pass.length < 6) {
    showToast("تکایە وشەیەکی نهێنی بەهێزتر بنووسە (لانی کەم ٦ پیت یان ژمارە)", "warning");
    return;
  }

  const cleanPhone = phone.replace(/\s+/g, '');
  if (appState.owners.some(o => o.phone.replace(/\s+/g, '') === cleanPhone)) {
    showToast("ئەم ژمارە مۆبایلە پێشتر وەک خاوەن کەپر تۆمارکراوە! تکایە بچۆ بەشی چوونەژوورەوە.", "warning");
    return;
  }

  const newOwner = {
    id: "owner-" + Date.now(),
    name: sanitizeHTML(name),
    phone: cleanPhone,
    password: pass,
    region: sanitizeHTML(region),
    fibAccount: sanitizeHTML(fib),
    fastPayAccount: cleanPhone,
    totalEarnings: 0,
    hostedGuestsCount: 0,
    rating: 5.0,
    sessionExpiresAt: Date.now() + (2 * 60 * 60 * 1000)
  };

  appState.owners.push(newOwner);
  persistOwners();

  // ناردن بۆ Backend API و SQL Server
  if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable) {
    window.KurdCabinAPI.ownerRegister(newOwner).catch(e => console.warn(e));
  }

  appState.currentOwner = newOwner;
  sessionStorage.setItem("kurd_cabin_current_owner", JSON.stringify(newOwner));

  closeModal("owner-auth-modal");
  document.getElementById("owner-register-form").reset();
  updateHeaderAuthSlot();
  switchTab("owner", false, true);
  showToast(`پیرۆزە ${name}! ئەژمارەکەت بە پارێزراوی دروستکرا و پۆرتال کرایەوە 🚀`, "success");
}

function logoutOwner() {
  appState.currentOwner = null;
  sessionStorage.removeItem("kurd_cabin_current_owner");
  updateHeaderAuthSlot();
  switchTab("tourist");
  showToast("بە سەرکەوتوویی لە ئەژماری خاوەن کەپر دەرچوویت.");
}

// کورتەکلیل بۆ بەڕێوەبەر: Ctrl + Shift + A
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.shiftKey && (e.key === "A" || e.key === "a" || e.key === "L" || e.key === "l")) {
    e.preventDefault();
    openAdminLoginModal();
  }
});

// ==================== مینیوی لای چەپ و شاشەی مۆبایل (SIDE DRAWER) ====================
function toggleSideDrawer(force) {
  const drawer = document.getElementById("side-drawer");
  const backdrop = document.getElementById("drawer-backdrop");
  if (!drawer || !backdrop) return;
  const isOpen = drawer.classList.contains("open");
  const shouldOpen = (typeof force === "boolean") ? force : !isOpen;
  if (shouldOpen) {
    drawer.classList.add("open");
    backdrop.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  } else {
    drawer.classList.remove("open");
    backdrop.classList.add("hidden");
    document.body.style.overflow = "";
  }
}

function closeSideDrawer() {
  toggleSideDrawer(false);
}

function dismissDemoBanner() {
  const b = document.getElementById("demo-top-banner");
  if (b) b.style.display = "none";
}

function openAboutModal() {
  const m = document.getElementById("about-modal");
  if (m) m.classList.remove("hidden");
}

// ==================== سیستەمی فرەزمانی (MULTILINGUAL SYSTEM: KU / AR / EN) ====================
function syncLanguageCheckmarks(lang) {
  ["ku", "ar", "en"].forEach(code => {
    const btn = document.getElementById(`lang-btn-${code}`);
    if (btn) btn.classList.toggle("active", code === lang);
    const modalRow = document.querySelector(`#language-modal .appearance-option-row[data-lang="${code}"]`);
    if (modalRow) modalRow.classList.toggle("active", code === lang);
  });
}

function openLanguageModal() {
  syncLanguageCheckmarks(currentLang || "ku");
  const modal = document.getElementById("language-modal");
  if (modal) modal.classList.remove("hidden");
}

function applyCurrentLanguage(showToastMsg = false) {
  const lang = currentLang || "ku";
  const isEn = lang === "en";
  document.documentElement.lang = lang;
  document.documentElement.dir = isEn ? "ltr" : "rtl";
  document.body.classList.toggle("ltr-mode", isEn);

  // وەرگێڕانی سەرجەم تێکستەکانی ناو پەڕە
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    const t = getT(key);
    if (t) el.textContent = t;
  });

  // وەرگێڕانی placeholder
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const key = el.getAttribute("data-i18n-placeholder");
    const t = getT(key);
    if (t) el.placeholder = t;
  });

  // وەرگێڕانی title
  document.querySelectorAll("[data-i18n-title]").forEach(el => {
    const key = el.getAttribute("data-i18n-title");
    const t = getT(key);
    if (t) el.title = t;
  });

  // ئەپدەیتی دوگمەی گۆڕینی زمان لە دیسکتۆپ
  const desktopLangText = document.getElementById("desktop-lang-text");
  if (desktopLangText) {
    desktopLangText.textContent = (lang === "ku") ? "کوردی" : ((lang === "ar") ? "العربية" : "English");
  }

  // ئەپدەیتی دوگمەکانی زمان لەناو مینیو و مۆداڵ
  syncLanguageCheckmarks(lang);

  // نوێکردنەوەی فلتەرەکان و کەپرەکان بە زمانی هەڵبژێردراو
  initRegionDropdown();
  initQuickRegionPills();
  initAmenityChips();
  renderCabins();
  updateHeaderCounters();
  updateHeaderAuthSlot();
  updateTouristAuthUI();
  if (typeof updatePwaInstallButtonsUI === "function") updatePwaInstallButtonsUI();

  if (showToastMsg) {
    showToast(getT("langChangedToast"));
  }
}

function switchLanguage(lang) {
  if (lang !== "ku" && lang !== "ar" && lang !== "en") return;
  currentLang = lang;
  localStorage.setItem("kurd_cabin_lang", lang);
  const modal = document.getElementById("language-modal");
  if (modal) modal.classList.add("hidden");
  applyCurrentLanguage(true);
}

function toggleLanguage() {
  const order = ["ku", "ar", "en"];
  const next = order[(order.indexOf(currentLang) + 1) % order.length];
  switchLanguage(next);
}

// ==================== بەشی فلتەرەکان (FILTERS & SEARCH) ====================
function initRegionDropdown() {
  const select = document.getElementById("filter-region");
  if (!select) return;
  select.innerHTML = REGIONS.map(r => `<option value="${r}">${escapeHtml(getRegionTranslated(r))}</option>`).join("");
  select.value = appState.selectedRegion;
}

function initQuickRegionPills() {
  const container = document.getElementById("quick-regions-bar");
  if (!container) return;
  container.innerHTML = REGIONS.map((r, i) => {
    const isActive = r === appState.selectedRegion ? "active" : "";
    return `
      <button class="region-pill-btn ${isActive}" onclick="filterByRegionName('${r}')">
        <span>📍</span>
        <span>${escapeHtml(getRegionTranslated(r))}</span>
      </button>
    `;
  }).join("");
}

function initAmenityChips() {
  const container = document.getElementById("amenity-chips-list");
  if (!container) return;
  container.innerHTML = AMENITY_TAGS.map(tag => {
    const isActive = appState.selectedAmenities.has(tag) ? "active" : "";
    return `
      <span class="amenity-chip ${isActive}" onclick="toggleAmenityFilter(this, '${tag}')">
        ${escapeHtml(getAmenityTranslated(tag))}
      </span>
    `;
  }).join("");
}

function filterByRegionName(regionName) {
  appState.selectedRegion = regionName;
  document.getElementById("filter-region").value = regionName;

  // ئەپدەیتی دوگمە ئاسۆییەکان
  document.querySelectorAll(".region-pill-btn").forEach(btn => {
    btn.classList.toggle("active", btn.textContent.includes(regionName));
  });

  applyFilters();
}

function toggleAmenityFilter(el, amenity) {
  if (appState.selectedAmenities.has(amenity)) {
    appState.selectedAmenities.delete(amenity);
    el.classList.remove("active");
  } else {
    appState.selectedAmenities.add(amenity);
    el.classList.add("active");
  }
  updateActiveAmenitiesBadge();
  applyFilters();
}

function updateActiveAmenitiesBadge() {
  const badge = document.getElementById("active-amenities-badge");
  if (!badge) return;
  const count = appState.selectedAmenities.size;
  if (count > 0) {
    badge.textContent = count;
    badge.style.display = "inline-block";
  } else {
    badge.style.display = "none";
  }
}

function toggleAmenitiesCollapse() {
  const row = document.getElementById("amenities-filter-row");
  const text = document.getElementById("amenity-toggle-text");
  const arrow = document.getElementById("amenity-toggle-arrow");
  if (!row) return;

  row.classList.toggle("collapsed");
  const isCollapsed = row.classList.contains("collapsed");
  if (text) text.textContent = isCollapsed ? "پیشاندان" : "کورتکردنەوە";
  if (arrow) arrow.textContent = isCollapsed ? "▾" : "▴";
}

function updatePriceSlider(val) {
  appState.maxPrice = Number(val);
  document.getElementById("price-slider-display").textContent = formatIQD(val);
  applyFilters();
}

function applyFilters() {
  const regionVal = document.getElementById("filter-region").value;
  appState.selectedRegion = regionVal;

  const capVal = Number(document.getElementById("filter-capacity").value);
  appState.minCapacity = capVal;

  const keyVal = document.getElementById("filter-keyword").value.trim().toLowerCase();
  appState.keyword = keyVal;

  const sortVal = document.getElementById("sort-select").value;
  appState.sortBy = sortVal;

  // ئەپدەیتی دوگمەی ناوچە خێراکان
  document.querySelectorAll(".region-pill-btn").forEach(btn => {
    btn.classList.toggle("active", btn.textContent.includes(regionVal));
  });

  renderCabins();
}

function resetFilters() {
  appState.selectedRegion = "گشت ناوچەکان";
  appState.selectedAmenities.clear();
  appState.maxPrice = 100000;
  appState.minCapacity = 0;
  appState.keyword = "";
  appState.sortBy = "recommended";

  document.getElementById("filter-region").value = "گشت ناوچەکان";
  document.getElementById("filter-capacity").value = "0";
  document.getElementById("filter-price").value = "100000";
  document.getElementById("price-slider-display").textContent = formatIQD(100000);
  document.getElementById("filter-keyword").value = "";
  document.getElementById("sort-select").value = "recommended";

  document.querySelectorAll(".amenity-chip").forEach(el => el.classList.remove("active"));
  document.querySelectorAll(".region-pill-btn").forEach(btn => {
    btn.classList.toggle("active", btn.textContent.includes("گشت ناوچەکان"));
  });

  updateActiveAmenitiesBadge();
  renderCabins();
  showToast("هەموو فلتەرەکان پاککرانەوە 🌿");
}

// فلتەرکردن و ڕیزکردنی کەپرەکان
function getFilteredCabins() {
  return appState.cabins.filter(cabin => {
    // تەنها کەپرە چالاکەکان
    if (cabin.status === "inactive") return false;

    // ناوچە
    if (appState.selectedRegion !== "گشت ناوچەکان" && cabin.region !== appState.selectedRegion) {
      return false;
    }

    // قەبارە
    if (appState.minCapacity > 0 && cabin.capacity < appState.minCapacity) {
      return false;
    }

    // نرخ
    if (cabin.price > appState.maxPrice) {
      return false;
    }

    // وشەی گەڕان
    if (appState.keyword) {
      const target = `${cabin.name} ${cabin.region} ${cabin.governorate} ${cabin.description} ${cabin.waterFeature} ${cabin.locationDescription || ""}`.toLowerCase();
      if (!target.includes(appState.keyword)) return false;
    }

    // ئاسانکارییەکان
    for (const tag of appState.selectedAmenities) {
      if (!cabin.amenities.includes(tag)) {
        return false;
      }
    }

    return true;
  }).sort((a, b) => {
    if (appState.sortBy === "price-asc") return a.price - b.price;
    if (appState.sortBy === "price-desc") return b.price - a.price;
    if (appState.sortBy === "rating-desc") return b.rating - a.rating;
    
    // recommended: کەپرە VIPیەکان لە پێشەوەن
    if (a.isVip && !b.isVip) return -1;
    if (!a.isVip && b.isVip) return 1;
    return b.rating - a.rating;
  });
}

// ==================== نیشاندانی کەپرەکان (RENDER CABINS) ====================
function renderCabins() {
  const container = document.getElementById("cabins-container");
  const emptyState = document.getElementById("empty-cabins-state");
  const counter = document.getElementById("active-cabins-counter");

  const filtered = getFilteredCabins();

  if (counter) {
    counter.textContent = `${getT("listingsCountPrefix")} ${filtered.length} ${getT("listingsCountSuffix")}`;
  }

  if (filtered.length === 0) {
    container.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  container.innerHTML = filtered.map((rawCabin, idx) => {
    const cabin = (typeof getCabinTranslated === "function") ? getCabinTranslated(rawCabin) : rawCabin;
    const isFav = appState.favorites.includes(cabin.id);
    const visibleAmenities = cabin.amenities.slice(0, 3);
    const remainingCount = cabin.amenities.length - 3;
    const loc = getCabinLocationInfo(cabin);

    return `
      <div class="cabin-card ${cabin.isVip ? 'cabin-vip-card' : ''}" style="animation-delay: ${idx * 0.05}s;">
        
        <!-- بەشی وێنە و باجەکان -->
        <div class="card-media-wrapper">
          <img src="${sanitizeUrl(window.KurdCabinMedia ? window.KurdCabinMedia.optimizeUrl(cabin.image, 700, 80) : cabin.image, '')}" alt="${escapeHtml(cabin.name)}" class="cabin-image" loading="lazy">
          
          <!-- باجەکانی سەرووی وێنە -->
          <div class="badge-top-row">
            <div class="badges-group-left">
              <span class="region-badge">${escapeHtml(getRegionTranslated(cabin.region))}</span>
              ${cabin.isVip ? `<span class="vip-badge">${getT("vipBadge")}</span>` : ""}
              ${typeof getCabinWeatherBadgeHtml === "function" ? getCabinWeatherBadgeHtml(cabin) : ""}
            </div>

            <button class="btn-favorite-heart ${isFav ? 'is-favorite' : ''}" onclick="toggleFavorite('${cabin.id}')" title="دڵخواز">
              ${isFav ? '❤️' : '🤍'}
            </button>
          </div>

          <!-- باجەکانی خوارەوەی وێنە (تایبەتمەندی ئاو و هەڵسەنگاندن) -->
          <div class="badge-bottom-row">
            <span class="water-feature-pill">
              <span>💧</span>
              <span>${escapeHtml(cabin.waterFeature)}</span>
            </span>

            <span class="rating-pill">
              <span>⭐</span>
              <span>${cabin.rating}</span>
              <span class="reviews-subtext">(${cabin.reviewsCount})</span>
            </span>
          </div>
        </div>

        <!-- ناوەڕۆکی کارتەکە -->
        <div class="card-content-body">
          <div class="card-meta-line">
            <span class="meta-item">
              <span>📍</span>
              <span>${escapeHtml(cabin.governorate)}</span>
            </span>
            <div class="meta-right-group">
              <span class="meta-item">
                <span>👥</span>
                <span>${getT("upTo")} ${cabin.capacity} ${getT("guests")}</span>
              </span>
              <a href="${loc.mapUrl}" target="_blank" rel="noopener noreferrer" class="btn-map-pill" title="کردنەوەی شوێن لە Google Maps">
                <span>🗺️</span>
                <span>${getT("map")}</span>
              </a>
            </div>
          </div>

          <h3 class="cabin-card-title">${escapeHtml(cabin.name)}</h3>
          <p class="cabin-card-desc">${escapeHtml(cabin.description)}</p>
          ${loc.description ? `<div class="card-location-hint" title="${escapeHtml(loc.description)}">🧭 ${escapeHtml(loc.description)}</div>` : ""}

          <!-- تاگەکانی ئاسانکاری -->
          <div class="card-amenities-tags">
            ${visibleAmenities.map(am => `<span class="card-tag">✓ ${escapeHtml(getAmenityTranslated(am))}</span>`).join("")}
            ${remainingCount > 0 ? `<span class="card-tag tag-more">+${remainingCount} ${currentLang === 'en' ? 'more' : (currentLang === 'ar' ? 'أخرى' : 'تر')}</span>` : ""}
          </div>

          <!-- نرخی ڕۆژانە و دوگمەکان -->
          <div class="card-footer-action">
            <div class="price-box">
              <span class="price-sublabel">${getT("perDay")}</span>
              <div class="price-amount">
                ${formatIQD(cabin.price)}
              </div>
            </div>

            <div class="card-buttons-group">
              <button class="btn-share-cabin" onclick="shareCabin('${cabin.id}')" title="هاوبەشکردنی کەپر لەگەڵ هاوڕێیان / مشاركة">🔗</button>
              <button class="btn-details" onclick="openDetailsModal('${cabin.id}')">${getT("details")}</button>
              <button class="btn-book-now" onclick="openBookingModal('${cabin.id}')">${getT("bookNow")}</button>
            </div>
          </div>
        </div>

      </div>
    `;
  }).join("");
}

// ==================== حجزکردنی کەپر (BOOKING FLOW) ====================
function openBookingModal(cabinId) {
  const rawCabin = appState.cabins.find(c => c.id === cabinId);
  if (!rawCabin) return;
  const cabin = (typeof getCabinTranslated === "function") ? getCabinTranslated(rawCabin) : rawCabin;

  const modal = document.getElementById("booking-modal");
  document.getElementById("booking-modal-title").textContent = `${getT("bookNow")}: ${cabin.name}`;
  document.getElementById("booking-cabin-id").value = cabin.id;

  // پوختەی کەپر
  const loc = getCabinLocationInfo(cabin);
  document.getElementById("booking-cabin-preview").innerHTML = `
    <img src="${sanitizeUrl(cabin.image, '')}" alt="${escapeHtml(cabin.name)}" class="preview-thumb">
    <div class="preview-info">
      <h4>${escapeHtml(cabin.name)}</h4>
      <p>📍 ${escapeHtml(getRegionTranslated(cabin.region))} - ${escapeHtml(cabin.governorate)} | 👥 ${getT("upTo")} ${cabin.capacity} ${getT("guests")}</p>
      <p style="margin-top: 4px; color: #38bdf8; font-weight: 600;">🧭 ${escapeHtml(loc.description)} — <a href="${loc.mapUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration: underline;">${getT("map")} 🗺️</a></p>
    </div>
  `;

  // حیسابکردنی داهاتی خوێندکار و کرێی کەپر بەپێی جۆری کۆمسیۆن (جێگیر یان %)
  const commission = calculateBookingCommission(cabin.price);
  const remainder = Math.max(0, cabin.price - commission);

  document.getElementById("booking-cabin-rate").textContent = formatIQD(cabin.price);
  document.getElementById("booking-student-fee").textContent = formatIQD(commission);
  document.getElementById("booking-total-calc").textContent = formatIQD(cabin.price);
  document.getElementById("booking-deposit-note").textContent = formatIQD(commission);
  document.getElementById("booking-remainder-note").textContent = formatIQD(remainder);

  // ڕیسێتکردنی دڵنیایی بێ کارتی بانکی
  toggleManualPayHint(false);
  const fibRadio = document.querySelector('input[name="paymentMethod"][value="FIB"]');
  if (fibRadio) fibRadio.checked = true;

  // نیشاندانی ئەژمارەکانی خوێندکار بۆ پارەدان
  document.getElementById("modal-fib-code").textContent = appState.studentSettings.fibAccount;
  document.getElementById("modal-fastpay-num").textContent = appState.studentSettings.fastPayNumber;
  document.getElementById("modal-zaincash-num").textContent = appState.studentSettings.zainCashNumber;

  // پڕکردنەوەی خۆکار و بێنەری زیرەکی گەشتیار (Auto-Fill or Optional Quick Login)
  const bannerEl = document.getElementById("booking-tourist-banner");
  const nameField = document.getElementById("booking-customer-name");
  const phoneField = document.getElementById("booking-customer-phone");

  if (appState.currentTourist) {
    if (nameField) nameField.value = appState.currentTourist.name;
    if (phoneField) phoneField.value = appState.currentTourist.phone;
    if (bannerEl) {
      bannerEl.className = "booking-tourist-banner logged-in";
      bannerEl.innerHTML = `<span>${getT("bookingAutoFillBanner")}</span>`;
    }
  } else {
    if (bannerEl) {
      bannerEl.className = "booking-tourist-banner guest-prompt";
      bannerEl.innerHTML = `
        <span>${getT("bookingGuestPromptBanner")}</span>
        <button type="button" class="btn-quick-login-link" onclick="closeModal('booking-modal'); openTouristAuthModal('login', '${cabin.id}');">
          🔑 ${getT("touristLoginBtn")}
        </button>
      `;
    }
  }

  modal.classList.remove("hidden");
  resetBookingOtpState();
  fetchCabinBookedDates(cabin.id);
  checkSelectedBookingDate();
}

// ==================== یەکخستنی ژمارەی فەرمی + OTP ====================
const OFFICIAL_WA_PHONE = "07708425532";
const OFFICIAL_WA_DISPLAY = "0770 842 5532";
const OFFICIAL_WA_INTL = "9647708425532";

function migrateOfficialPhoneNumber() {
  if (!appState.studentSettings) return;
  if (appState.studentSettings.officialPhoneMigratedV1) return;

  let changed = false;
  appState.studentSettings.fastPayNumber = OFFICIAL_WA_DISPLAY;
  appState.studentSettings.zainCashNumber = OFFICIAL_WA_DISPLAY;
  if (typeof appState.studentSettings.requireOtpForBooking !== "boolean") {
    appState.studentSettings.requireOtpForBooking = false;
  }
  if (!appState.studentSettings.apkDownloadUrl) {
    appState.studentSettings.apkDownloadUrl = "/downloads/kurd-cabin.apk";
  }
  appState.studentSettings.officialPhoneMigratedV1 = true;
  persistStudentSettings();

  if (Array.isArray(appState.cabins)) {
    const demoCabinIds = new Set(["kc-1", "kc-2", "kc-3", "kc-4", "kc-5", "kc-6", "kc-7", "kc-8"]);
    appState.cabins.forEach(c => {
      if (c && demoCabinIds.has(c.id)) {
        c.ownerId = "owner-1";
        c.ownerPhone = OFFICIAL_WA_PHONE;
        changed = true;
      }
    });
    if (changed) persistCabins();
  }

  if (Array.isArray(appState.owners)) {
    const demoOwnerIds = new Set(["owner-1", "owner-2", "owner-3", "owner-4", "owner-5", "owner-6", "owner-7", "owner-8"]);
    const primaryOwner = appState.owners.find(o => o && o.id === "owner-1");
    const nonDemoOwners = appState.owners.filter(o => o && !demoOwnerIds.has(o.id));
    if (primaryOwner) {
      primaryOwner.phone = OFFICIAL_WA_PHONE;
      appState.owners = [primaryOwner, ...nonDemoOwners];
      try { localStorage.setItem(STORAGE_KEYS.OWNERS, JSON.stringify(appState.owners)); } catch (_) {}
    }
  }

  if (Array.isArray(appState.bookings)) {
    const demoBookingIds = new Set(["KC-RES-101", "KC-RES-102", "KC-RES-103"]);
    let bookingsChanged = false;
    appState.bookings.forEach(b => {
      if (b && demoBookingIds.has(b.id) && b.customerPhone !== OFFICIAL_WA_PHONE) {
        b.customerPhone = OFFICIAL_WA_PHONE;
        bookingsChanged = true;
      }
    });
    if (bookingsChanged) persistBookings();
  }
}

let bookingOtpState = {
  phone: "",
  verified: false,
  verifiedPhone: "",
  challengeToken: null,
  demoOtp: null,
  cooldownUntil: 0,
  cooldownTimer: null
};

function cleanBookingIraqiPhone(raw) {
  const norm = (typeof normalizeIraqiPhone === "function" ? normalizeIraqiPhone(raw) : String(raw || "")).replace(/\D+/g, "");
  if (norm.startsWith("00964")) return "0" + norm.slice(5);
  if (norm.startsWith("964")) return "0" + norm.slice(3);
  return norm;
}

function resetBookingOtpState() {
  if (bookingOtpState.cooldownTimer) {
    clearInterval(bookingOtpState.cooldownTimer);
    bookingOtpState.cooldownTimer = null;
  }
  bookingOtpState = {
    phone: "",
    verified: false,
    verifiedPhone: "",
    challengeToken: null,
    demoOtp: null,
    cooldownUntil: 0,
    cooldownTimer: null
  };
  const panel = document.getElementById("booking-otp-panel");
  const statusEl = document.getElementById("booking-otp-status");
  const codeEl = document.getElementById("booking-otp-code");
  const hintEl = document.getElementById("booking-otp-hint");
  const sendBtn = document.getElementById("booking-otp-send-btn");
  if (panel) panel.classList.add("hidden");
  if (statusEl) { statusEl.textContent = ""; statusEl.className = "otp-status-badge"; }
  if (codeEl) codeEl.value = "";
  if (hintEl) hintEl.innerHTML = "";
  if (sendBtn) {
    sendBtn.disabled = false;
    sendBtn.textContent = getT("otpSendBtn") || "🔐 ناردنی کۆدی OTP";
  }
}

function onBookingPhoneInputChanged() {
  const phone = cleanBookingIraqiPhone(document.getElementById("booking-customer-phone")?.value || "");
  if (bookingOtpState.verified && bookingOtpState.verifiedPhone !== phone) {
    bookingOtpState.verified = false;
    bookingOtpState.verifiedPhone = "";
    const statusEl = document.getElementById("booking-otp-status");
    if (statusEl) { statusEl.textContent = ""; statusEl.className = "otp-status-badge"; }
  }
}

function startOtpCooldown(seconds) {
  const sendBtn = document.getElementById("booking-otp-send-btn");
  if (!sendBtn) return;
  bookingOtpState.cooldownUntil = Date.now() + seconds * 1000;
  if (bookingOtpState.cooldownTimer) clearInterval(bookingOtpState.cooldownTimer);
  const tick = () => {
    const left = Math.ceil((bookingOtpState.cooldownUntil - Date.now()) / 1000);
    if (left <= 0) {
      clearInterval(bookingOtpState.cooldownTimer);
      bookingOtpState.cooldownTimer = null;
      sendBtn.disabled = false;
      sendBtn.textContent = getT("otpSendBtn") || "🔐 ناردنی کۆدی OTP";
      return;
    }
    sendBtn.disabled = true;
    sendBtn.textContent = `⏳ ${left}s`;
  };
  tick();
  bookingOtpState.cooldownTimer = setInterval(tick, 1000);
}

async function requestBookingPhoneOtp() {
  const phoneInput = document.getElementById("booking-customer-phone");
  const phone = cleanBookingIraqiPhone(phoneInput?.value || "");
  if (!/^07[3-9]\d{8}$/.test(phone)) {
    showToast(getT("invalidPhoneError") || `⚠️ تکایە ژمارەی مۆبایلی درووستی عێراقی بنووسە (وەک: ${OFFICIAL_WA_PHONE})`);
    if (phoneInput) phoneInput.focus();
    return;
  }
  if (Date.now() < bookingOtpState.cooldownUntil) return;

  const panel = document.getElementById("booking-otp-panel");
  const hintEl = document.getElementById("booking-otp-hint");
  const statusEl = document.getElementById("booking-otp-status");
  if (statusEl) { statusEl.textContent = "⏳..."; statusEl.className = "otp-status-badge"; }

  let remoteRes = null;
  if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable && typeof window.KurdCabinAPI.sendPhoneOtp === "function") {
    remoteRes = await window.KurdCabinAPI.sendPhoneOtp(phone);
  }

  bookingOtpState.phone = phone;
  bookingOtpState.verified = false;
  bookingOtpState.verifiedPhone = "";

  if (remoteRes && remoteRes.success && remoteRes.channel === "whatsapp_cloud") {
    bookingOtpState.challengeToken = remoteRes.challengeToken || null;
    bookingOtpState.demoOtp = null;
    if (hintEl) hintEl.textContent = getT("otpSentCloud") || "کۆدێکی ٦ ژمارەیی نێردرا بۆ واتسئەپی ژمارەکەت.";
  } else {
    const code = (remoteRes && remoteRes.demoOtp)
      ? String(remoteRes.demoOtp)
      : String(Math.floor(100000 + Math.random() * 900000));
    bookingOtpState.challengeToken = (remoteRes && remoteRes.challengeToken) || null;
    bookingOtpState.demoOtp = code;
    const waMsg = encodeURIComponent(`سڵاو کورد کەپر، دەمەوێت ژمارەکەم پشتڕاست بکەمەوە بۆ حجزکردن: ${phone}`);
    const quickTpl = getT("otpSentQuick") || "کۆدی پشتڕاستکردنەوەی خێرا:";
    if (hintEl) {
      hintEl.innerHTML = `${escapeHtml(quickTpl)} <strong>${escapeHtml(code)}</strong> · <a href="https://wa.me/${OFFICIAL_WA_INTL}?text=${waMsg}" target="_blank" rel="noopener noreferrer" style="color:#34d399; text-decoration:underline;">WhatsApp</a>`;
    }
  }

  if (panel) panel.classList.remove("hidden");
  if (statusEl) { statusEl.textContent = ""; statusEl.className = "otp-status-badge"; }
  startOtpCooldown(60);
  document.getElementById("booking-otp-code")?.focus();
}

async function confirmBookingPhoneOtp() {
  const code = String(document.getElementById("booking-otp-code")?.value || "").replace(/\D+/g, "");
  const statusEl = document.getElementById("booking-otp-status");
  const panel = document.getElementById("booking-otp-panel");
  const phone = cleanBookingIraqiPhone(document.getElementById("booking-customer-phone")?.value || "");

  if (code.length !== 6) {
    showToast(getT("otpInvalidError") || "⚠️ کۆدی OTP هەڵەیە!");
    return;
  }

  let ok = false;
  if (bookingOtpState.challengeToken && window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable && typeof window.KurdCabinAPI.verifyPhoneOtp === "function") {
    const verifyRes = await window.KurdCabinAPI.verifyPhoneOtp(phone, code, bookingOtpState.challengeToken);
    ok = Boolean(verifyRes && verifyRes.success);
  }
  if (!ok && bookingOtpState.demoOtp && code === bookingOtpState.demoOtp && phone === bookingOtpState.phone) {
    ok = true;
  }

  if (!ok) {
    showToast(getT("otpInvalidError") || "⚠️ کۆدی OTP هەڵەیە!");
    return;
  }

  bookingOtpState.verified = true;
  bookingOtpState.verifiedPhone = phone;
  if (panel) panel.classList.add("hidden");
  if (statusEl) {
    statusEl.textContent = getT("otpVerifiedBadge") || "✅ ژمارە پشتڕاستکرایەوە";
    statusEl.className = "otp-status-badge is-verified";
  }
  showToast(getT("otpVerifiedBadge") || "✅ ژمارە پشتڕاستکرایەوە");
}

// ==================== ڕێگری لە دووبارە حجزکردن (DOUBLE-BOOKING GUARD) ====================
function isCabinDateBookedLocally(cabinId, dateStr) {
  if (!cabinId || !dateStr) return false;
  const cached = (appState.bookedDatesCache && appState.bookedDatesCache[cabinId]) || [];
  if (cached.includes(dateStr)) return true;
  return (appState.bookings || []).some(
    b => b && b.cabinId === cabinId && b.bookingDate === dateStr && !String(b.paymentStatus || "").includes("ڕەت") && !String(b.paymentStatus || "").includes("هەڵوەشاو")
  );
}

async function fetchCabinBookedDates(cabinId) {
  if (!cabinId) return;
  appState.bookedDatesCache = appState.bookedDatesCache || {};
  const localDates = (appState.bookings || [])
    .filter(b => b && b.cabinId === cabinId && b.bookingDate)
    .map(b => b.bookingDate);
  appState.bookedDatesCache[cabinId] = Array.from(new Set(localDates));

  if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable) {
    const remoteDates = await window.KurdCabinAPI.getCabinBookedDates(cabinId);
    appState.bookedDatesCache[cabinId] = Array.from(new Set([...localDates, ...remoteDates]));
  }
  checkSelectedBookingDate();
}

function checkSelectedBookingDate() {
  const cabinId = document.getElementById("booking-cabin-id")?.value;
  const dateInput = document.getElementById("booking-date");
  const statusEl = document.getElementById("booking-date-availability");
  const submitBtn = document.querySelector("#booking-form .btn-submit-booking");
  if (!cabinId || !dateInput || !statusEl) return true;

  const selectedDate = dateInput.value;
  if (!selectedDate) {
    statusEl.className = "booking-date-status";
    statusEl.textContent = "";
    if (submitBtn) submitBtn.disabled = false;
    return true;
  }

  const booked = isCabinDateBookedLocally(cabinId, selectedDate);
  if (booked) {
    statusEl.className = "booking-date-status is-booked";
    statusEl.textContent = getT("dateBookedError") || "⛔ ئەم کەپرە لەم بەروارەدا پێشتر حجز کراوە! تکایە بەروارێکی تر هەڵبژێرە.";
    if (submitBtn) submitBtn.disabled = true;
    return false;
  }

  statusEl.className = "booking-date-status is-available";
  statusEl.textContent = getT("dateAvailableOk") || "✅ ئەم بەروارە بەردەستە بۆ حجزکردن!";
  if (submitBtn) submitBtn.disabled = false;
  return true;
}

async function handleBookingSubmit(event) {
  event.preventDefault();

  const cabinId = document.getElementById("booking-cabin-id").value;
  const cabin = appState.cabins.find(c => c.id === cabinId);
  if (!cabin) return;

  const customerName = sanitizeHTML(document.getElementById("booking-customer-name").value.trim());
  const rawCustomerPhone = document.getElementById("booking-customer-phone").value.trim();
  const normalizedPhone = (typeof normalizeIraqiPhone === "function" ? normalizeIraqiPhone(rawCustomerPhone) : rawCustomerPhone).replace(/\D+/g, "");
  const cleanPhone = normalizedPhone.startsWith("00964")
    ? "0" + normalizedPhone.slice(5)
    : (normalizedPhone.startsWith("964") ? "0" + normalizedPhone.slice(3) : normalizedPhone);
  if (!/^07[3-9]\d{8}$/.test(cleanPhone)) {
    showToast(getT("invalidPhoneError") || "⚠️ تکایە ژمارەی مۆبایلی درووستی عێراقی بنووسە (وەک: 07708425532)");
    document.getElementById("booking-customer-phone")?.focus();
    return;
  }
  if (
    appState.studentSettings &&
    appState.studentSettings.requireOtpForBooking &&
    !(bookingOtpState.verified && bookingOtpState.verifiedPhone === cleanPhone)
  ) {
    showToast(getT("otpRequiredError") || "⚠️ تکایە سەرەتا ژمارەی مۆبایلەکەت بە کۆدی OTP پشتڕاست بکەرەوە.");
    document.getElementById("booking-otp-send-btn")?.focus();
    return;
  }
  const customerPhone = sanitizeHTML(cleanPhone);
  const bookingDate = document.getElementById("booking-date").value;
  const guestsCount = Number(document.getElementById("booking-guests").value);
  const paymentRef = sanitizeHTML((document.getElementById("booking-payment-ref")?.value || "").trim());
  const rawNotes = sanitizeHTML(document.getElementById("booking-notes").value.trim());
  const notes = paymentRef ? `[کۆدی حەواڵە: ${paymentRef}] ${rawNotes}`.trim() : rawNotes;
  const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value || "FIB";

  // پشکنینی ڕێگری لە دووبارە حجزکردن پێش ناردن
  if (isCabinDateBookedLocally(cabin.id, bookingDate)) {
    checkSelectedBookingDate();
    showToast(getT("dateBookedError") || "⛔ ئەم کەپرە لەم بەروارەدا پێشتر حجز کراوە!");
    return;
  }

  const commission = calculateBookingCommission(cabin.price);
  const remainder = Math.max(0, cabin.price - commission);
  const bookingId = "KC-" + Math.floor(1000 + Math.random() * 9000);

  const isManualPay = (paymentMethod === "واتسئەپ / کارتی مۆبایل");
  const payStatus = isManualPay
    ? (currentLang === "en" ? "Pending Verification (WhatsApp / Top-up)" : (currentLang === "ar" ? "قيد التأكيد (عبر واتساب / كارت رصيد)" : "چاوەڕوانی پشتڕاستکردنەوە (واتسئەپ / کارتی باڵانس)"))
    : (currentLang === "en" ? "Confirmed (Deposit Received)" : (currentLang === "ar" ? "معتمد (تم استلام العربون)" : "پەسەندکراو (پێشەکی گەیشتووە)"));

  const newBooking = {
    id: bookingId,
    touristId: appState.currentTourist ? appState.currentTourist.id : null,
    cabinId: cabin.id,
    cabinName: cabin.name,
    cabinRegion: cabin.region,
    customerName: customerName,
    customerPhone: customerPhone,
    guestsCount: guestsCount,
    bookingDate: bookingDate,
    totalPrice: cabin.price,
    studentCommission: commission,
    ownerRemainder: remainder,
    paymentMethod: paymentMethod,
    paymentRef: paymentRef,
    paymentStatus: payStatus,
    phoneVerified: Boolean(bookingOtpState.verified && bookingOtpState.verifiedPhone === cleanPhone),
    notes: notes || "هیچ داواکارییەکی تایبەت نییە",
    createdAt: new Date().toISOString().split("T")[0]
  };

  // ناردن بۆ Backend API و دڵنیابوونەوە لە نەبوونی دووبارە حجزکردن (HTTP 409 Conflict)
  if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable) {
    const apiRes = await window.KurdCabinAPI.createBooking(newBooking);
    if (apiRes && (apiRes.status === 409 || apiRes.code === "DATE_ALREADY_BOOKED")) {
      fetchCabinBookedDates(cabin.id);
      showToast(apiRes.message || getT("dateBookedError") || "⛔ ئەم کەپرە لەم بەروارەدا پێشتر حجز کراوە!");
      return;
    }
    if (apiRes && apiRes.data && apiRes.data.id) {
      newBooking.id = apiRes.data.id;
    }

    // ناردنی ئاگادارکردنەوەی واتسئەپ بۆ خاوەن کەپر
    window.KurdCabinAPI.notifyOwnerBooking({
      ownerPhone: cabin.ownerPhone,
      ownerName: cabin.ownerName,
      customerName: customerName,
      cabinName: cabin.name,
      bookingDate: bookingDate,
      guestsCount: guestsCount,
      totalPrice: cabin.price
    }).catch(e => console.warn(e));
  }

  // زیادکردن بۆ لیستی حجزەکان + تۆمارکردن وەک حجزی تایبەتی ئەم بەکارهێنەرە
  appState.bookings.unshift(newBooking);
  persistBookings();
  registerMyBookingId(newBooking.id);
  appState.bookedDatesCache = appState.bookedDatesCache || {};
  appState.bookedDatesCache[cabin.id] = Array.from(new Set([...(appState.bookedDatesCache[cabin.id] || []), bookingDate]));

  // بەخشینی +٥٠ خاڵی دڵسۆزی ئەگەر گەشتیار هەژماری هەبێت
  if (appState.currentTourist) {
    awardTouristPoints(50);
  }

  // زیادکردنی داهاتی خوێندکار
  appState.studentSettings.totalCommissionEarned += commission;
  appState.studentSettings.totalBookingsProcessed += 1;
  persistStudentSettings();

  // ئەپدەیتی داتاکانی خاوەن کەپر
  if (appState.ownerProfile) {
    appState.ownerProfile.totalEarnings += remainder;
    appState.ownerProfile.hostedGuestsCount += guestsCount;
    persistOwnerProfile();
  }

  // داخستنی فۆرمی حجز
  closeModal("booking-modal");
  document.getElementById("booking-form").reset();

  updateHeaderCounters();
  showToast(getT("demoToast"));

  // نیشاندانی پسوولەی فەرمی
  showReceiptModal(newBooking, cabin);
}

// نیشاندانی پسوولەی فەرمی حجز
function showReceiptModal(booking, cabin) {
  appState.currentBookingReceipt = { booking, cabin };
  const loc = getCabinLocationInfo(cabin);

  const receiptContent = document.getElementById("receipt-content");
  receiptContent.innerHTML = `
    <div class="receipt-sheet" id="printable-receipt">
      <div class="receipt-demo-badge">
        ⚠️ ${getT("receiptDemoWatermark")} ⚠️
        <div style="font-size: 0.8rem; font-weight: normal; margin-top: 3px;">
          ${currentLang === 'en' ? 'This is a demo receipt for testing only — no real money was charged' : (currentLang === 'ar' ? 'هذا الإيصال تجريبي للاختبار فقط ولم يتم دفع أي مبالغ مالية حقيقية' : 'ئەم پسوولەیە تەنها بۆ تاقیکردنەوەیە و هیچ پارەیەکی ڕاستەقینە نەدراوە')}
        </div>
      </div>

      <div class="receipt-header-banner">
        <h2>${getT("brandTitle")} | Kurd Cabin</h2>
        <p>${currentLang === 'en' ? 'Kurdistan Cabin & Resort Booking Receipt' : (currentLang === 'ar' ? 'إيصال حجز المصايف السياحية في كوردستان' : 'پسوولەی حجزکردنی شوێنی گەشتیاری لە کوردستان')}</p>
        <div class="receipt-qr-sim">
          <div>[QR CODE]</div>
          <div>${escapeHtml(booking.id)}</div>
        </div>
        <div style="font-weight: 800; color: #059669; font-size: 1.1rem;">
          ${currentLang === 'en' ? 'Receipt ID:' : (currentLang === 'ar' ? 'رقم الإيصال:' : 'ژمارەی پسوولە:')} ${escapeHtml(booking.id)}
        </div>
      </div>

      <table class="receipt-table-info">
        <tr>
          <td>ناوی کەپر:</td>
          <td>${escapeHtml(booking.cabinName)}</td>
        </tr>
        <tr>
          <td>ناوچەی گەشتیاری:</td>
          <td>${escapeHtml(booking.cabinRegion)} (${escapeHtml(cabin.governorate || "کوردستان")})</td>
        </tr>
        <tr>
          <td>ناونیشانی ورد:</td>
          <td style="font-size: 0.82rem; color: #0369a1;">${escapeHtml(loc.description)}</td>
        </tr>
        <tr>
          <td>ناوی گەشتیار:</td>
          <td>${escapeHtml(booking.customerName)}</td>
        </tr>
        <tr>
          <td>ژمارەی مۆبایل:</td>
          <td class="ltr-text">${escapeHtml(booking.customerPhone)}</td>
        </tr>
        <tr>
          <td>بەرواری سەردان:</td>
          <td>${escapeHtml(booking.bookingDate)}</td>
        </tr>
        <tr>
          <td>ژمارەی میوانەکان:</td>
          <td>${booking.guestsCount} کەس</td>
        </tr>
        <tr>
          <td>شێوازی پێشەکی:</td>
          <td>${escapeHtml(booking.paymentMethod)}</td>
        </tr>
        <tr>
          <td>پێشەکی دراو (دڵنیایی حجز و گەرەنتی):</td>
          <td style="color: #059669;">${formatIQD(booking.studentCommission)} (پەسەندکراو)</td>
        </tr>
        <tr style="border-top: 1px dashed #cbd5e1; font-weight: 800;">
          <td>بڕی ماوە (لە شوێن بە خاوەن کەپر دەدرێت):</td>
          <td style="color: #0f172a; font-size: 1.05rem;">${formatIQD(booking.ownerRemainder)}</td>
        </tr>
      </table>

      <a href="${loc.mapUrl}" target="_blank" rel="noopener noreferrer" class="btn-receipt-map">
        <span>🗺️ کردنەوەی لۆکەیشنی وردی کەپر لە Google Maps</span>
      </a>

      <div style="background: #f8fafc; padding: 10px; border-radius: 8px; font-size: 0.78rem; color: #64748b; line-height: 1.6; margin-top: 10px;">
        🛡️ <strong>گەرەنتی کورد کەپر:</strong> ئەم پسوولەیە فەرمییە و کەپڕەکەت لەو بەروارەدا بۆ کەسی تر حجز ناکرێت. لە کاتی گەیشتن ئەم کۆدە پیشانی خاوەن کەپر بدە.
      </div>
    </div>
  `;

  const waBtn = document.getElementById("btn-whatsapp-share");
  if (waBtn) {
    const isManual = (booking.paymentMethod === "واتسئەپ / کارتی مۆبایل");
    waBtn.innerHTML = isManual
      ? `<span>${getT("btnSendBookingWhatsApp")} (ناردنی کارتی باڵانس)</span>`
      : `<span>ناردن بۆ واتسئەپی خاوەن کەپر 💬</span>`;
  }

  document.getElementById("receipt-modal").classList.remove("hidden");
}

function printReceipt() {
  const receiptEl = document.getElementById("printable-receipt");
  if (!receiptEl) {
    window.print();
    return;
  }

  // دروستکردنی iframeێکی تەواو سەربەخۆ بۆ ئەوەی تەنها یەک پەڕە بە تەواوی چاپ ببێت بەبێ دووبارەبوونەوە
  let printFrame = document.getElementById("receipt-print-frame");
  if (printFrame) printFrame.remove();

  printFrame = document.createElement("iframe");
  printFrame.id = "receipt-print-frame";
  printFrame.style.position = "fixed";
  printFrame.style.right = "0";
  printFrame.style.bottom = "0";
  printFrame.style.width = "0";
  printFrame.style.height = "0";
  printFrame.style.border = "none";
  printFrame.style.visibility = "hidden";
  document.body.appendChild(printFrame);

  const fDoc = printFrame.contentWindow.document;
  fDoc.open();
  fDoc.write(`
    <!DOCTYPE html>
    <html lang="${currentLang || 'ku'}" dir="${currentLang === 'en' ? 'ltr' : 'rtl'}">
    <head>
      <meta charset="UTF-8">
      <title>پسوولەی فەرمی - Kurd Cabin</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700;800&display=swap" rel="stylesheet">
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Vazirmatn', -apple-system, sans-serif; }
        body { background: #fff; color: #0f172a; padding: 14px; direction: rtl; }
        .receipt-sheet { max-width: 560px; margin: 0 auto; border: 2px solid #059669; border-radius: 14px; padding: 18px; background: #fff; page-break-inside: avoid; break-inside: avoid; }
        .receipt-demo-badge { background: #fef2f2; border: 2px dashed #ef4444; color: #dc2626; padding: 7px 10px; border-radius: 8px; text-align: center; font-weight: 800; font-size: 0.82rem; margin-bottom: 12px; }
        .receipt-header-banner { text-align: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; margin-bottom: 12px; }
        .receipt-header-banner h2 { font-size: 1.3rem; color: #0f172a; margin-bottom: 3px; }
        .receipt-header-banner p { font-size: 0.8rem; color: #64748b; margin-bottom: 6px; }
        .receipt-qr-sim { display: inline-block; padding: 5px 12px; border: 1px dashed #94a3b8; border-radius: 8px; font-size: 0.7rem; color: #475569; background: #f8fafc; margin-bottom: 4px; }
        .receipt-table-info { width: 100%; border-collapse: collapse; font-size: 0.85rem; margin-bottom: 12px; }
        .receipt-table-info tr td { padding: 6px 5px; border-bottom: 1px solid #f1f5f9; }
        .receipt-table-info tr td:first-child { color: #64748b; font-weight: 600; width: 44%; }
        .receipt-table-info tr td:last-child { color: #0f172a; font-weight: 700; text-align: left; direction: ltr; }
        .btn-receipt-map { display: block; text-align: center; background: #0284c7; color: #fff; text-decoration: none; padding: 8px; border-radius: 8px; font-weight: 600; font-size: 0.8rem; margin-top: 8px; }
        @page { size: portrait; margin: 6mm; }
      </style>
    </head>
    <body>
      ${receiptEl.outerHTML}
    </body>
    </html>
  `);
  fDoc.close();

  setTimeout(() => {
    try {
      printFrame.contentWindow.focus();
      printFrame.contentWindow.print();
    } catch (e) {
      window.print();
    }
  }, 400);
}

function sendWhatsAppConfirmation() {
  if (!appState.currentBookingReceipt) return;

  const { booking, cabin } = appState.currentBookingReceipt;
  const loc = getCabinLocationInfo(cabin);

  if (booking.paymentMethod === "واتسئەپ / کارتی مۆبایل") {
    // پەیوەندی ڕاستەوخۆ بە بەڕێوەبەری پلاتفۆرم بۆ ناردنی کارتی باڵانس
    const adminPhone = (appState.studentSettings.fastPayNumber || "07708425532").replace(/\s+/g, "").replace(/^0/, "964");
    const msg = `سڵاو بەڕێوەبەری پلاتفۆرمی کورد کەپر، داواکاری حجزکردنم هەیە بەبێ کارتی بانکی:
کەپر: ${booking.cabinName}
ژمارەی حجز: ${booking.id}
ناوی گەشتیار: ${booking.customerName}
ژمارەی مۆبایل: ${booking.customerPhone}
بەرواری سەردان: ${booking.bookingDate}
ژمارەی کەسەکان: ${booking.guestsCount}
بڕی پێشەکی دڵنیایی: ${formatIQD(booking.studentCommission)}
شێوازی پارەدان: کارتی باڵانس (ئاسیاسێڵ / کۆڕەک) یان حەواڵە
تکایە چۆنێتی ناردنی کۆدی باڵانسەکەم پێبڵێن تاوەکو جێگەکەم بۆ ڕابگیرێت. سوپاس!`;
    const url = `https://wa.me/${adminPhone}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
    return;
  }

  const ownerPhone = (cabin.ownerPhone || "07708425532").replace(/\s+/g, "").replace(/^0/, "964");
  const message = `سڵاو بەڕێزم، من حجزکردنم ئەنجامداوە لە پلاتفۆرمی کورد کەپر:
کەپر: ${booking.cabinName}
ژمارەی حجز: ${booking.id}
ناوی گەشتیار: ${booking.customerName}
بەروار: ${booking.bookingDate}
ژمارەی کەسەکان: ${booking.guestsCount}
پێشەکی دڵنیایی: دراوە (${booking.paymentMethod})
بڕی ماوە لە کاتی گەیشتن: ${formatIQD(booking.ownerRemainder)}
لۆکەیشنی کەپر: ${loc.mapUrl}
سوپاس بۆ ئێوە!`;

  const url = `https://wa.me/${ownerPhone}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank");
}

// ==================== مۆداڵی وردەکاری کەپر (DETAILS MODAL) ====================
function openDetailsModal(cabinId) {
  const rawCabin = appState.cabins.find(c => c.id === cabinId);
  if (!rawCabin) return;
  const cabin = (typeof getCabinTranslated === "function") ? getCabinTranslated(rawCabin) : rawCabin;

  const loc = getCabinLocationInfo(cabin);
  const cabinReviews = (appState.reviews || []).filter(r => r.cabinId === cabin.id);
  const modal = document.getElementById("details-modal");
  document.getElementById("details-modal-title").textContent = cabin.name;

  const gallery = (cabin.gallery && cabin.gallery.length > 0) ? cabin.gallery : [cabin.image];
  const content = document.getElementById("details-modal-content");
  content.innerHTML = `
    <div>
      <div style="position: relative; height: 300px; border-radius: 16px; overflow: hidden; margin-bottom: 10px;">
        <img id="details-hero-img" src="${sanitizeUrl(gallery[0], '')}" alt="${escapeHtml(cabin.name)}" style="width: 100%; height: 100%; object-fit: cover;">
        <div id="details-photo-counter" style="position: absolute; top: 12px; left: 12px; background: rgba(11,22,35,0.75); backdrop-filter: blur(8px); color: #fff; padding: 4px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 700;">
          1 / ${gallery.length}
        </div>
        <div style="position: absolute; bottom: 12px; right: 12px; background: rgba(11,22,35,0.78); backdrop-filter: blur(8px); color: #fff; padding: 6px 14px; border-radius: 9999px; font-size: 0.82rem; font-weight: 700;">
          📍 ${escapeHtml(getRegionTranslated(cabin.region))} - ${escapeHtml(cabin.governorate)}
        </div>
        <div id="details-hero-weather-pill" style="position: absolute; bottom: 12px; left: 12px;">
          ${typeof getCabinWeatherBadgeHtml === "function" ? getCabinWeatherBadgeHtml(cabin) : ""}
        </div>
      </div>

      ${gallery.length > 1 ? `
        <div class="details-gallery-strip">
          ${gallery.map((gUrl, i) => `
            <img src="${sanitizeUrl(gUrl, '')}" class="details-gallery-thumb ${i === 0 ? 'active' : ''}" onclick="switchDetailsHeroPhoto('${sanitizeUrl(gUrl, '')}', ${i + 1}, ${gallery.length}, this)" loading="lazy">
          `).join("")}
        </div>
      ` : ""}

      <div id="details-weekly-weather-wrap" class="details-weekly-weather-wrap">
        ${typeof renderWeeklyWeatherFallbackHtml === "function" ? renderWeeklyWeatherFallbackHtml(cabin) : ""}
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 10px;">
        <div>
          <span style="font-size: 1.4rem; font-weight: 900; color: #34d399;">${formatIQD(cabin.price)}</span>
          <span style="font-size: 0.85rem; color: #94a3b8;"> / ${getT("perDay")}</span>
        </div>

        <div style="display: flex; gap: 8px;">
          <span style="background: rgba(56,189,248,0.18); color: #7dd3fc; padding: 4px 10px; border-radius: 9999px; font-size: 0.8rem; font-weight: 700;">
            👥 ${getT("upTo")} ${cabin.capacity} ${getT("guests")}
          </span>
          <span style="background: rgba(245,158,11,0.18); color: #fbbf24; padding: 4px 10px; border-radius: 9999px; font-size: 0.8rem; font-weight: 800;">
            ⭐ ${cabin.rating} (${cabin.reviewsCount})
          </span>
        </div>
      </div>

      <div style="margin-bottom: 20px;">
        <h4 style="font-size: 1.05rem; font-weight: 800; margin-bottom: 6px;">${getT("detailsDescTitle")}</h4>
        <p style="font-size: 0.92rem; color: #cbd5e1; line-height: 1.8;">${escapeHtml(cabin.description)}</p>
      </div>

      <!-- بەشی لۆکەیشنی ورد و نەخشەی گەشتیار -->
      <div class="location-details-box">
        <div class="location-header-row">
          <div>
            <h4 style="font-size: 1rem; font-weight: 800; color: #7dd3fc; margin-bottom: 4px;">${getT("detailsLocTitle")}</h4>
            <p style="font-size: 0.88rem; color: #e2e8f0; font-weight: 600; line-height: 1.6;">${escapeHtml(loc.description)}</p>
            <span class="location-coords-pill">GPS: ${escapeHtml(loc.coords)}</span>
          </div>

          <a href="${loc.mapUrl}" target="_blank" rel="noopener noreferrer" class="btn-google-maps-nav">
            <span>🚗</span>
            <span>${getT("detailsDirectionsBtn")}</span>
          </a>
        </div>

        <div class="map-iframe-wrap">
          <iframe
            title="${escapeHtml(cabin.name)}"
            src="${loc.embedUrl}"
            width="100%"
            height="100%"
            style="border:0;"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen>
          </iframe>
        </div>
      </div>

      <div style="margin-bottom: 20px;">
        <h4 style="font-size: 1.05rem; font-weight: 800; margin-bottom: 10px;">${getT("detailsAmenitiesTitle")}</h4>
        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
          ${cabin.amenities.map(a => `<span style="background: rgba(255,255,255,0.08); color: #e2e8f0; padding: 6px 12px; border-radius: 8px; font-size: 0.85rem; font-weight: 600;">🌿 ${escapeHtml(getAmenityTranslated(a))}</span>`).join("")}
        </div>
      </div>

      <div style="margin-bottom: 20px; background: rgba(245,158,11,0.12); border: 1px solid rgba(245,158,11,0.3); padding: 16px; border-radius: 12px;">
        <h4 style="font-size: 0.95rem; font-weight: 800; color: #fbbf24; margin-bottom: 8px;">${getT("detailsRulesTitle")}</h4>
        <ul style="padding-right: 20px; font-size: 0.85rem; color: #fde68a; line-height: 1.7;">
          ${cabin.rules ? cabin.rules.map(r => `<li>${escapeHtml(r)}</li>`).join("") : "<li>✓</li>"}
        </ul>
      </div>

      <!-- بەشی هەڵسەنگاندن و کۆمێنتەکانی گەشتیاران -->
      <div style="margin-bottom: 24px; background: rgba(255,255,255,0.04); border: 1.5px solid rgba(255,255,255,0.12); border-radius: 14px; padding: 18px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; flex-wrap: wrap; gap: 10px;">
          <div>
            <h4 style="font-size: 1.05rem; font-weight: 800; color: #fff; margin-bottom: 4px;">${getT("detailsReviewsTitle")}</h4>
            <span style="font-size: 0.85rem; color: #cbd5e1;"><strong style="color: #f59e0b; font-size: 1rem;">⭐ ${cabin.rating}</strong> / 5 (${cabinReviews.length})</span>
          </div>
          <button type="button" class="btn-gps-detect" onclick="toggleReviewForm()" style="background: #059669; color: #fff; border-color: #059669; cursor: pointer;">
            ✍️ ڕای خۆت بنووسە
          </button>
        </div>

        <!-- فۆرمی ناردنی هەڵسەنگاندنی نوێ -->
        <div id="cabin-review-form-wrap" style="display: none; background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 12px; padding: 16px; margin-bottom: 16px;">
          <h5 style="font-weight: 800; margin-bottom: 8px; color: #059669; font-size: 0.92rem;">هەڵسەنگاندنی ئەم کەپرە بنووسە:</h5>
          <form onsubmit="handleReviewSubmit(event, '${cabin.id}')">
            <div style="margin-bottom: 10px;">
              <label style="font-size: 0.82rem; font-weight: 700; display: block; margin-bottom: 4px;">نمرەکەت بۆ شوێنەکە (کلیک لە ئەستێرەکان بکە):</label>
              <div id="star-rating-selector" style="font-size: 1.6rem; cursor: pointer; display: flex; gap: 6px; user-select: none;">
                <span id="review-star-1" onclick="setReviewRating(1)" style="color: #f59e0b;">★</span>
                <span id="review-star-2" onclick="setReviewRating(2)" style="color: #f59e0b;">★</span>
                <span id="review-star-3" onclick="setReviewRating(3)" style="color: #f59e0b;">★</span>
                <span id="review-star-4" onclick="setReviewRating(4)" style="color: #f59e0b;">★</span>
                <span id="review-star-5" onclick="setReviewRating(5)" style="color: #f59e0b;">★</span>
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 10px;">
              <input type="text" id="review-guest-name" class="form-control" placeholder="ناوی بەڕێزتان (نموونە: دانا کامەران)" required>
            </div>

            <div class="form-group" style="margin-bottom: 10px;">
              <textarea id="review-guest-comment" class="form-control" rows="2" placeholder="ئەزموونت چۆن بوو لە شوێنەکە و لەگەڵ خاوەن کەپر؟" required></textarea>
            </div>

            <div style="display: flex; gap: 8px; justify-content: flex-end;">
              <button type="button" class="btn-secondary" onclick="toggleReviewForm()" style="padding: 6px 14px; font-size: 0.85rem;">داخستن</button>
              <button type="submit" class="btn-primary" style="padding: 6px 16px; font-size: 0.85rem;">ناردنی ڕا 🌟</button>
            </div>
          </form>
        </div>

        <!-- لیستی هەڵسەنگاندنەکان -->
        <div class="reviews-list-container" style="display: flex; flex-direction: column; gap: 10px;">
          ${cabinReviews.length > 0 ? cabinReviews.map(r => `
            <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span style="width: 30px; height: 30px; border-radius: 50%; background: #ecfdf5; color: #059669; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.82rem;">
                    ${escapeHtml((r.customerName || 'گ').charAt(0))}
                  </span>
                  <div>
                    <strong style="font-size: 0.88rem; color: #0f172a;">${escapeHtml(r.customerName)}</strong>
                    <span style="font-size: 0.7rem; color: #10b981; display: block;">✓ گەشتیاری سەردانکەر</span>
                  </div>
                </div>
                <div style="text-align: left;">
                  <span style="color: #f59e0b; font-size: 0.9rem;">${'★'.repeat(r.rating || 5)}${'☆'.repeat(5 - (r.rating || 5))}</span>
                  <span style="display: block; font-size: 0.7rem; color: #94a3b8;">${r.createdAt || ''}</span>
                </div>
              </div>
              <p style="font-size: 0.84rem; color: #475569; line-height: 1.6; margin: 0;">${escapeHtml(r.comment)}</p>
            </div>
          `).join("") : `<p style="font-size: 0.85rem; color: #64748b; text-align: center; margin: 8px 0;">تا ئێستا هیچ هەڵسەنگاندنێک بۆ ئەم کەپرە تۆمار نەکراوە. تۆ دەتوانیت یەکەم کەس بیت!</p>`}
        </div>
      </div>

      <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
        <div>
          <span style="display: block; font-size: 0.8rem; color: #64748b;">خاوەن کەپری باوەڕپێکراو:</span>
          <strong style="font-size: 1rem; color: #0f172a;">${escapeHtml(cabin.ownerName)}</strong>
          <span style="display: block; font-size: 0.78rem; color: #059669;">✓ ناسنامە و شوێن پشتڕاستکراوەیە</span>
        </div>

        <button class="btn-primary" onclick="closeModal('details-modal'); openBookingModal('${cabin.id}')">
          حجزکردنی ئەم کەپرە ئێستا 🚀
        </button>
      </div>
    </div>
  `;

  modal.classList.remove("hidden");
  if (typeof fetchLiveWeeklyWeatherForCabin === "function") {
    fetchLiveWeeklyWeatherForCabin(cabin);
  }
}

// ==================== پۆرتالی خاوەن کەپر (OWNER DASHBOARD) ====================
function renderOwnerDashboard() {
  const owner = appState.currentOwner;
  if (!owner) return;

  document.getElementById("owner-display-name").textContent = owner.name;

  // فلتەرکردنی تەنها ئەو کەپڕانەی کە هی ئەم خاوەن کەپرەن
  const myCabins = appState.cabins.filter(c => {
    return c.ownerId === owner.id || c.ownerPhone === owner.phone || (owner.id === "owner-1" && (!c.ownerId || c.ownerId === "owner-1"));
  });

  const myCabinIds = myCabins.map(c => c.id);
  const myBookings = appState.bookings.filter(b => myCabinIds.includes(b.cabinId));

  const totalEarnings = myBookings.reduce((sum, b) => sum + (b.ownerRemainder || 0), 0) + (owner.totalEarnings || 0);
  const totalGuests = myBookings.reduce((sum, b) => sum + (b.guestsCount || 0), 0) + (owner.hostedGuestsCount || 0);

  document.getElementById("owner-total-earnings").textContent = formatIQD(totalEarnings);
  document.getElementById("owner-cabins-count").textContent = myCabins.length;
  document.getElementById("owner-guests-count").textContent = totalGuests;
  document.getElementById("owner-fib-display").textContent = owner.fibAccount || "FIB-ACCOUNT";

  // لیستی کەپرەکانی خاوەن کەپر
  const cabinsListContainer = document.getElementById("owner-cabins-table");
  if (myCabins.length === 0) {
    cabinsListContainer.innerHTML = `
      <div style="grid-column: 1 / -1; padding: 36px 20px; text-align: center; color: #64748b; background: #f8fafc; border-radius: 12px; border: 1.5px dashed #cbd5e1;">
        <div style="font-size: 2.4rem; margin-bottom: 8px;">🏡</div>
        <h4 style="font-size: 1.1rem; font-weight: 800; color: #1e293b; margin-bottom: 6px;">هێشتا هیچ کەپرێکت تۆمار نەکردووە!</h4>
        <p style="font-size: 0.88rem; max-width: 500px; margin: 0 auto 16px;">کەپرەکانی خۆت لە ڕێگەی دوگمەی خوارەوە بە وێنە و نرخەوە زیاد بکە تاکو گەشتیاران لە دووکان و ناوچەکانی تر حجزی بکەن.</p>
        <button class="btn-primary" onclick="openAddCabinModal()">+ زیادکردنی یەکەم کەپر ئێستا</button>
      </div>
    `;
  } else {
    cabinsListContainer.innerHTML = myCabins.map(cabin => {
      const isActive = cabin.status === "active";
      const loc = getCabinLocationInfo(cabin);
      return `
        <div class="owner-cabin-item">
          <img src="${sanitizeUrl(cabin.image, '')}" alt="${escapeHtml(cabin.name)}" class="owner-thumb">
          
          <div class="owner-item-info">
            <h4 class="owner-item-title">${escapeHtml(cabin.name)}</h4>
            <div class="owner-item-meta">
              📍 ${escapeHtml(cabin.region)} | 💵 ${formatIQD(cabin.price)} | 👥 ${cabin.capacity} کەس
            </div>
            ${loc.description ? `<div class="owner-item-meta" style="color: #0369a1; font-size: 0.76rem;">🧭 ${escapeHtml(loc.description)}</div>` : ""}
            <span class="owner-item-status-badge ${isActive ? 'status-active' : 'status-inactive'}">
              ${isActive ? '● چالاکە (لە گەڕان دەردەکەوێت)' : '○ وەستێنراوە'}
            </span>
            ${cabin.isVip ? '<span style="font-size: 0.72rem; color: #d97706; font-weight: 700; margin-right: 6px;">⭐ VIP</span>' : ''}

            <div class="owner-item-actions">
              <button class="btn-owner-action" onclick="toggleCabinStatus('${cabin.id}')">
                ${isActive ? 'وەستاندن' : 'چالاککردن'}
              </button>
              <button class="btn-owner-action" onclick="openDetailsModal('${cabin.id}')">
                پیشاندان
              </button>
              <a href="${loc.mapUrl}" target="_blank" rel="noopener noreferrer" class="btn-owner-action" style="color: #0369a1; border-color: #7dd3fc; background: #f0f9ff;">
                🗺️ نەخشە
              </a>
              <button class="btn-owner-action btn-owner-delete" onclick="deleteCabin('${cabin.id}')">
                سڕینەوە
              </button>
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  // لیستی حجزە نوێیەکان
  const bookingsContainer = document.getElementById("owner-bookings-list");
  if (myBookings.length === 0) {
    bookingsContainer.innerHTML = `<p style="color: #64748b; padding: 20px 0;">هیچ حجزێکی نوێ بۆ کەپرەکانت نییە لە ئێستادا.</p>`;
    return;
  }

  bookingsContainer.innerHTML = myBookings.map(b => {
    return `
      <div class="booking-item-card">
        <div class="booking-item-left">
          <span class="booking-res-id">${escapeHtml(b.id)} | بەرواری گەیشتن: ${escapeHtml(b.bookingDate)}</span>
          <h4 class="booking-customer-title">${escapeHtml(b.customerName)} - (${escapeHtml(b.cabinName)})</h4>
          <span class="booking-details-line">
            👥 ${b.guestsCount} میوان | 📱 مۆبایل: <strong class="ltr-text">${escapeHtml(b.customerPhone)}</strong>
          </span>
          <span class="booking-details-line" style="font-size: 0.78rem; color: #059669;">
            تێبینی: ${escapeHtml(b.notes)}
          </span>
        </div>

        <div class="booking-item-right">
          <div class="booking-price-tag">
            <div class="booking-owner-payout">${formatIQD(b.ownerRemainder)}</div>
            <small style="color: #64748b;">لە شوێن وەردەگیرێت</small>
          </div>

          <a href="tel:${b.customerPhone}" class="btn-call-guest">
            📞 پەیوەندی بە گەشتیار
          </a>
        </div>
      </div>
    `;
  }).join("");
}

function toggleCabinStatus(cabinId) {
  const cabin = appState.cabins.find(c => c.id === cabinId);
  if (!cabin) return;

  cabin.status = cabin.status === "active" ? "inactive" : "active";
  persistCabins();
  renderCabins();
  renderOwnerDashboard();
  showToast(`دۆخی کەپری "${cabin.name}" گۆڕدرا.`);
}

function deleteCabin(cabinId) {
  if (!confirm("ئایا دڵنیایت لە سڕینەوەی ئەم کەپرە؟")) return;

  appState.cabins = appState.cabins.filter(c => c.id !== cabinId);
  persistCabins();
  renderCabins();
  renderOwnerDashboard();
  showToast("کەپرەکە سڕایەوە.");
}

// دیاریکردنی لۆکەیشنی GPS و نەخشە لە فۆرمی زیادکردنی کەپر
function updateLocationPickerStatus(message, isWarning = false, mapUrl = "") {
  const statusEl = document.getElementById("location-picker-status");
  if (!statusEl) return;

  if (!message) {
    statusEl.classList.add("hidden");
    statusEl.innerHTML = "";
    return;
  }

  statusEl.classList.remove("hidden");
  statusEl.classList.toggle("is-warning", isWarning);
  statusEl.innerHTML = `
    <span>${escapeHtml(message)}</span>
    ${mapUrl ? `<a href="${sanitizeUrl(mapUrl)}" target="_blank" rel="noopener noreferrer" style="color: #0369a1; text-decoration: underline;">پشکنین لە Google Maps ↗</a>` : ""}
  `;
}

function detectOwnerGPS() {
  const btn = document.getElementById("btn-detect-gps");
  const urlInput = document.getElementById("new-cabin-location-url");
  const coordsInput = document.getElementById("new-cabin-coords");

  if (!navigator.geolocation) {
    updateLocationPickerStatus("⚠️ وێبگەڕەکەت پشتگیری GPS ناکات. دەتوانیت لینکی Google Maps یان کۆردینەیت دابنێیت.", true);
    showToast("وێبگەڕەکەت پشتگیری GPS ناکات؛ تکایە لینکی نەخشە دابنێ.");
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<span>⏳ خەریکە شوێنەکەت دەدۆزێتەوە...</span>`;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const lat = parseFloat(position.coords.latitude.toFixed(6));
      const lng = parseFloat(position.coords.longitude.toFixed(6));
      const coordsStr = `${lat}, ${lng}`;
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

      if (coordsInput) coordsInput.value = coordsStr;
      if (urlInput) urlInput.value = mapsUrl;

      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<span>🎯 شوێنی ئێستام (GPS)</span>`;
      }

      updateLocationPickerStatus(`✓ شوێنی ئێستات بە وردی دیاریکرا (${coordsStr})`, false, mapsUrl);
      showToast("شوێنی ئێستات بە وردی دیاریکرا 📍");
    },
    (error) => {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<span>🎯 شوێنی ئێستام (GPS)</span>`;
      }

      let errMsg = "نەتوانرا شوێنی GPS بخوێنرێتەوە. دوگمەی «دیاریکردن بەپێی ناوچە» بەکاربهێنە یان لینکی Google Maps دابنێ.";
      if (error && error.code === 1) {
        errMsg = "ڕێگەی دەستگەیشتن بە GPS نەدراوە. دەتوانیت دوگمەی «دیاریکردن بەپێی ناوچە» یان لینکی Google Maps بەکاربهێنیت.";
      }

      updateLocationPickerStatus("⚠️ " + errMsg, true);
      showToast(errMsg);
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

function fillRegionCenterCoords() {
  const regionSelect = document.getElementById("new-cabin-region");
  const region = regionSelect ? regionSelect.value : "دووکان";
  const defaults = REGION_DEFAULT_COORDS[region] || REGION_DEFAULT_COORDS["دووکان"];

  const coordsStr = `${defaults.lat}, ${defaults.lng}`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${defaults.lat},${defaults.lng}`;

  const coordsInput = document.getElementById("new-cabin-coords");
  const urlInput = document.getElementById("new-cabin-location-url");
  const descInput = document.getElementById("new-cabin-location-desc");

  if (coordsInput) coordsInput.value = coordsStr;
  if (urlInput) urlInput.value = mapsUrl;
  if (descInput && !descInput.value.trim()) {
    descInput.value = defaults.desc;
  }

  updateLocationPickerStatus(`✓ ناوەندی ناوچەی «${region}» دانرا (${coordsStr}) — دەتوانیت ناونیشانی وردتری بنووسیت`, false, mapsUrl);
  showToast(`لۆکەیشنی بنەڕەتی ناوچەی ${region} دانرا 📍`);
}

function handleLocationUrlInput(rawVal) {
  const coordsInput = document.getElementById("new-cabin-coords");
  const extracted = extractCoordsFromText(rawVal);

  if (extracted) {
    if (coordsInput) coordsInput.value = extracted;
    const cleanCoords = extracted.replace(/\s+/g, "");
    const previewUrl = sanitizeUrl(rawVal, `https://www.google.com/maps/search/?api=1&query=${cleanCoords}`);
    updateLocationPickerStatus(`✓ کۆردینەیتی ورد خوێنرایەوە (${extracted})`, false, previewUrl);
  } else if (/^https?:\/\//i.test((rawVal || "").trim())) {
    if (coordsInput) coordsInput.value = "";
    updateLocationPickerStatus("✓ بەستەری Google Maps پەسەندکرا (لە نەخشە دەکرێتەوە)", false, rawVal.trim());
  } else {
    if (coordsInput) coordsInput.value = "";
    updateLocationPickerStatus("", false);
  }
}

// زیادکردنی کەپری نوێ
function openAddCabinModal() {
  const coordsInput = document.getElementById("new-cabin-coords");
  if (coordsInput) coordsInput.value = "";
  updateLocationPickerStatus("", false);

  if (appState.currentOwner) {
    const nameInput = document.getElementById("new-cabin-owner-name");
    const phoneInput = document.getElementById("new-cabin-owner-phone");
    const regionInput = document.getElementById("new-cabin-region");
    if (nameInput) nameInput.value = appState.currentOwner.name;
    if (phoneInput) phoneInput.value = appState.currentOwner.phone;
    if (regionInput && appState.currentOwner.region && REGION_DEFAULT_COORDS[appState.currentOwner.region]) {
      regionInput.value = appState.currentOwner.region;
    }
  }
  document.getElementById("add-cabin-modal").classList.remove("hidden");
}

function setImagePreset(presetId) {
  const input = document.getElementById("new-cabin-image");
  if (presetId === 1) {
    input.value = "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80";
  } else if (presetId === 2) {
    input.value = "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1000&q=80";
  } else if (presetId === 3) {
    input.value = "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1000&q=80";
  } else if (presetId === 4) {
    input.value = "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80";
  }
  updateCabinImagePreview(input.value);
}

// پێشبینینی خێرای وێنەی کەپر
function updateCabinImagePreview(url) {
  const preview = document.getElementById("new-cabin-preview-img");
  if (preview && url) {
    preview.src = url;
  }
}

// لۆگۆی دڵخوازی پلاتفۆرم
function initCustomLogo() {
  const saved = localStorage.getItem("kurd_cabin_custom_logo");
  if (!saved) return;
  const img = document.getElementById("main-brand-logo-img");
  if (img) {
    img.src = saved;
  }
  const drawerImg = document.querySelector(".drawer-logo-img");
  if (drawerImg) {
    drawerImg.src = saved;
  }
  // نوێکردنەوەی Favicon
  const favicon = document.querySelector("link[rel*='icon']");
  if (favicon) {
    favicon.href = saved;
  }
}

// گەلەری و گەڕانی Unsplash
const DEFAULT_UNSPLASH_COLLECTION = [
  {
    title: "کەپری سەر بەردی دووکان",
    category: "دووکان",
    url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
    tag: "ئاوی قوڵ و مەلەکردن"
  },
  {
    title: "سێبەری دارەکانی کونە ماسی",
    category: "کونە ماسی",
    url: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=80",
    tag: "ئاوی کانی و خێزان"
  },
  {
    title: "سەرکۆی تاڤگەی بێخاڵ",
    category: "بێخاڵ",
    url: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1200&q=80",
    tag: "دیمەنی تاڤگە و تەم"
  },
  {
    title: "گەلی عەلی بەگ و دۆڵی شاخاوی",
    category: "گەلی عەلی بەگ",
    url: "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=1200&q=80",
    tag: "ڕووبار و کەپر"
  },
  {
    title: "باخەکانی هەورامان و بیارە",
    category: "بیارە و هەورامان",
    url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
    tag: "هەوای پاک و باخ"
  },
  {
    title: "کەپری دارینی ئارامی کەنار ئاو",
    category: "دووکان",
    url: "https://images.unsplash.com/photo-1510312305653-8ed496efae75?auto=format&fit=crop&w=1200&q=80",
    tag: "کەپری سەر ئاو"
  }
];

function openUnsplashPickerModal() {
  const modal = document.getElementById("unsplash-picker-modal");
  if (!modal) return;
  modal.classList.remove("hidden");
  renderUnsplashPhotos("گشت");
}

async function renderUnsplashPhotos(category) {
  const grid = document.getElementById("unsplash-photos-grid");
  if (!grid) return;

  grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 24px; color: #64748b;">دەرهێنانی وێنەکان لە Unsplash... ⏳</div>`;

  let photos = DEFAULT_UNSPLASH_COLLECTION;
  if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable) {
    try {
      const res = await fetch(`${API_BASE_URL}/unsplash/curated?category=${encodeURIComponent(category)}`);
      const json = await res.json();
      if (json.success && json.data.length > 0) {
        photos = json.data;
      }
    } catch (e) {}
  }

  if (category && category !== "گشت") {
    photos = photos.filter(p => p.category.includes(category));
  }

  grid.innerHTML = photos.map(p => `
    <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 12px; overflow: hidden; cursor: pointer; transition: transform 0.2s, box-shadow 0.2s;" onclick="selectUnsplashPhoto('${p.url}')" onmouseover="this.style.transform='translateY(-3px)'; this.style.boxShadow='0 8px 16px rgba(0,0,0,0.1)';" onmouseout="this.style.transform='none'; this.style.boxShadow='none';">
      <div style="height: 135px; overflow: hidden; position: relative;">
        <img src="${p.url}" alt="${p.title}" style="width: 100%; height: 100%; object-fit: cover;">
        <span style="position: absolute; bottom: 6px; right: 6px; background: rgba(0,0,0,0.75); color: #fff; font-size: 0.72rem; padding: 2px 8px; border-radius: 4px; font-weight: 700;">${p.category}</span>
      </div>
      <div style="padding: 10px;">
        <strong style="font-size: 0.82rem; color: #0f172a; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${p.title}</strong>
        <span style="font-size: 0.74rem; color: #059669; display: block; margin: 2px 0 8px;">🌿 ${p.tag}</span>
        <button type="button" class="btn-primary" style="width: 100%; padding: 6px; font-size: 0.78rem; justify-content: center;">
          هەڵبژاردنی ئەم وێنەیە ✓
        </button>
      </div>
    </div>
  `).join("");
}

function filterUnsplashPhotos(cat, btn) {
  document.querySelectorAll("#unsplash-picker-modal .region-pill").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  renderUnsplashPhotos(cat);
}

function selectUnsplashPhoto(url) {
  const input = document.getElementById("new-cabin-image");
  if (input) {
    input.value = url;
    updateCabinImagePreview(url);
  }
  closeModal("unsplash-picker-modal");
  showToast("وێنەکە لە Unsplash هەڵبژێردرا 📷✨");
}

// پەستێنەرەوەی خۆکاری وێنە لەناو مۆبایل/کۆمپیوتەر (WebP/JPEG Compression)
function compressImageFile(file, maxWidth = 1280, quality = 0.82) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(null);
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        try {
          const ratio = img.width > maxWidth ? (maxWidth / img.width) : 1;
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * ratio));
          canvas.height = Math.max(1, Math.round(img.height * ratio));
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          let out = canvas.toDataURL("image/webp", quality);
          if (!out || !out.startsWith("data:image/webp")) {
            out = canvas.toDataURL("image/jpeg", quality);
          }
          resolve(out.length < dataUrl.length ? out : dataUrl);
        } catch (_) {
          resolve(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
window.compressImageFile = compressImageFile;

async function handleCabinPhotoUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const base64 = await compressImageFile(file, 1280, 0.82);
  if (!base64) return;
  updateCabinImagePreview(base64);

  if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable) {
    showToast("ئەپلۆدکردنی وێنەی پەستێنراو بۆ سێرڤەر... ⏳");
    const res = await window.KurdCabinAPI.uploadImage(base64, file.name);
    if (res && res.success) {
      document.getElementById("new-cabin-image").value = res.url;
      showToast("وێنەکە بە قەبارەی کەمکراو بە سەرکەوتوویی ئەپلۆدکرا! 📸");
      return;
    }
  }

  document.getElementById("new-cabin-image").value = base64;
  showToast("وێنەکە بە شێوەی خۆکار کەمکرایەوە و ئامادە کرا 📸✨");
}

// بەڕێوەبردنی سیستەمی هەڵسەنگاندن (Reviews)
let currentReviewRating = 5;

function toggleReviewForm() {
  const wrap = document.getElementById("cabin-review-form-wrap");
  if (!wrap) return;
  wrap.style.display = (wrap.style.display === "none" || !wrap.style.display) ? "block" : "none";
}

function setReviewRating(stars) {
  currentReviewRating = stars;
  for (let i = 1; i <= 5; i++) {
    const star = document.getElementById(`review-star-${i}`);
    if (star) {
      star.style.color = (i <= stars) ? "#f59e0b" : "#cbd5e1";
    }
  }
}

async function handleReviewSubmit(event, cabinId) {
  event.preventDefault();
  const name = document.getElementById("review-guest-name").value.trim();
  const comment = document.getElementById("review-guest-comment").value.trim();

  if (!name || !comment) return;

  const newReview = {
    id: `rev-${Date.now()}`,
    cabinId: cabinId,
    customerName: name,
    rating: currentReviewRating,
    comment: comment,
    createdAt: new Date().toISOString().split("T")[0]
  };

  // ئەپدەیتی لۆکاڵ ستۆریج
  if (!appState.reviews) appState.reviews = [];
  appState.reviews.unshift(newReview);
  localStorage.setItem("kurd_cabin_reviews", JSON.stringify(appState.reviews));

  // دووبارە هەژمارکردنەوەی نمرەی کەپرەکە
  const cabin = appState.cabins.find(c => c.id === cabinId);
  if (cabin) {
    const cabinReviews = appState.reviews.filter(r => r.cabinId === cabinId);
    cabin.reviewsCount = cabinReviews.length;
    cabin.rating = Number((cabinReviews.reduce((sum, r) => sum + r.rating, 0) / cabinReviews.length).toFixed(1));
    persistCabins();
    renderCabins();
  }

  // ناردن بۆ Backend API ئەگەر چالاک بێت
  if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable) {
    window.KurdCabinAPI.addReview(newReview).catch(err => console.warn(err));
  }

  // نوێکردنەوەی مۆداڵ لەسەر شاشە
  openDetailsModal(cabinId);
  showToast(`سوپاس ${name} گیان! هەڵسەنگاندنەکەت بە سەرکەوتوویی تۆمارکرا 🌟`);
}

function handleAddCabinSubmit(event) {
  event.preventDefault();

  const name = document.getElementById("new-cabin-name").value.trim();
  const region = document.getElementById("new-cabin-region").value;
  const gov = document.getElementById("new-cabin-gov").value.trim();
  const water = document.getElementById("new-cabin-water").value.trim();
  const price = Number(document.getElementById("new-cabin-price").value);
  const capacity = Number(document.getElementById("new-cabin-capacity").value);
  const image = document.getElementById("new-cabin-image").value.trim();
  const desc = document.getElementById("new-cabin-desc").value.trim();

  // لۆکەیشنی ورد (GPS و بەستەر و ناونیشان)
  const rawLocationInput = document.getElementById("new-cabin-location-url").value.trim();
  const locationDesc = document.getElementById("new-cabin-location-desc").value.trim();
  const hiddenCoords = document.getElementById("new-cabin-coords").value.trim();
  const regionDefaults = REGION_DEFAULT_COORDS[region] || REGION_DEFAULT_COORDS["دووکان"];

  const extractedCoords = extractCoordsFromText(rawLocationInput) || extractCoordsFromText(hiddenCoords);
  const finalCoords = extractedCoords || `${regionDefaults.lat}, ${regionDefaults.lng}`;
  const cleanCoords = finalCoords.replace(/\s+/g, "");
  const finalLocationUrl = /^https?:\/\//i.test(rawLocationInput)
    ? rawLocationInput
    : `https://www.google.com/maps/search/?api=1&query=${cleanCoords}`;

  const ownerNameInput = document.getElementById("new-cabin-owner-name").value.trim();
  const ownerPhoneInput = document.getElementById("new-cabin-owner-phone").value.trim();
  const ownerId = appState.currentOwner ? appState.currentOwner.id : "owner-" + Date.now();
  const ownerName = ownerNameInput || (appState.currentOwner ? appState.currentOwner.name : "خاوەن کەپر");
  const ownerPhone = ownerPhoneInput || (appState.currentOwner ? appState.currentOwner.phone : "07708425532");
  const ownerFib = appState.currentOwner ? appState.currentOwner.fibAccount : ("FIB-" + Math.floor(1000 + Math.random() * 9000));

  const isVip = document.getElementById("new-cabin-vip").checked;

  const checkedAmenities = [];
  document.querySelectorAll("#new-cabin-amenities input[type='checkbox']:checked").forEach(cb => {
    checkedAmenities.push(cb.value);
  });

  const newCabin = {
    id: "kc-" + Date.now(),
    name: name,
    region: region,
    governorate: gov,
    waterFeature: water,
    price: price,
    capacity: capacity,
    rating: 5.0,
    reviewsCount: 1,
    isVip: isVip,
    ownerId: ownerId,
    ownerName: ownerName,
    ownerPhone: ownerPhone,
    ownerFib: ownerFib,
    image: image,
    gallery: [image],
    description: desc,
    coordinates: finalCoords,
    locationUrl: finalLocationUrl,
    locationDescription: locationDesc || regionDefaults.desc,
    amenities: checkedAmenities.length > 0 ? checkedAmenities : ["کەپری سەر ئاو", "سایەبان و دارین"],
    rules: [
      "پاراستنی پاکوخاوێنی شوێنەکە بە تەواوی",
      "کاتی دەستپێک لە ٨:٠٠ی بەیانی تا ٨:٠٠ی شەو"
    ],
    status: "active"
  };

  appState.cabins.unshift(newCabin);
  persistCabins();

  // ناردن بۆ Backend API و SQL Server
  if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable) {
    window.KurdCabinAPI.addCabin(newCabin).catch(e => console.warn(e));
  }

  // ئەگەر VIP بوو داهاتی مانگانەی VIP خوێندکار زیاد دەکات
  if (isVip) {
    appState.studentSettings.monthlyVipRevenue += appState.studentSettings.vipSubscriptionPrice || 25000;
    persistStudentSettings();
  }

  closeModal("add-cabin-modal");
  document.getElementById("add-cabin-form").reset();
  const coordsAfterReset = document.getElementById("new-cabin-coords");
  if (coordsAfterReset) coordsAfterReset.value = "";
  updateLocationPickerStatus("", false);

  renderCabins();
  renderOwnerDashboard();
  renderStudentDashboard();
  showToast(`کەپری نوێ "${name}" بە لۆکەیشنەوە بە سەرکەوتوویی تۆمارکرا! 📍🌿`);
}

// ==================== بەڕێوەبەرایەتی داهاتی خوێندکار (STUDENT DASHBOARD) ====================
function renderStudentDashboard() {
  const student = appState.studentSettings;
  if (!student) return;

  // کارتی ئامارەکان
  document.getElementById("student-total-profit").textContent = formatIQD(student.totalCommissionEarned);
  document.getElementById("student-vip-revenue").textContent = formatIQD(student.monthlyVipRevenue);
  document.getElementById("student-processed-count").textContent = student.totalBookingsProcessed;

  // پڕکردنەوەی فۆرمی ڕێکخستن
  document.getElementById("setting-fastpay").value = student.fastPayNumber;
  document.getElementById("setting-fib").value = student.fibAccount;
  document.getElementById("setting-zaincash").value = student.zainCashNumber;

  const commType = student.commissionType || "fixed";
  const commTypeEl = document.getElementById("setting-commission-type");
  if (commTypeEl) commTypeEl.value = commType;
  toggleCommissionTypeUI(commType);

  document.getElementById("setting-commission").value = student.commissionPerBooking || 5000;
  const commPctEl = document.getElementById("setting-commission-percent");
  if (commPctEl) commPctEl.value = student.commissionPercent || 10;

  const pinInput = document.getElementById("setting-admin-pin");
  if (pinInput) {
    pinInput.value = student.adminPin || "2026";
  }

  const apkUrlInput = document.getElementById("setting-apk-url");
  if (apkUrlInput) {
    apkUrlInput.value = student.apkDownloadUrl || "/downloads/kurd-cabin.apk";
  }

  const requireOtpEl = document.getElementById("setting-require-otp");
  if (requireOtpEl) {
    requireOtpEl.checked = Boolean(student.requireOtpForBooking);
  }

  // بەستەری نهێنی پۆرتالی خاوەن کەپر
  const ownerLinkEl = document.getElementById("admin-owner-link-display");
  if (ownerLinkEl) {
    ownerLinkEl.textContent = getOwnerPortalLink();
  }

  // مێژووی مامەڵەکان
  const tbody = document.getElementById("student-transactions-tbody");
  tbody.innerHTML = appState.bookings.map(b => {
    const isPending = String(b.paymentStatus || "").includes("چاوەڕوان") || String(b.paymentStatus || "").includes("قيد");
    const refBadge = b.paymentRef
      ? `<div style="font-size:0.72rem; color:#38bdf8; margin-top:2px; direction:ltr;">Ref: ${escapeHtml(b.paymentRef)}</div>`
      : "";
    return `
      <tr>
        <td><strong>${escapeHtml(b.id)}</strong></td>
        <td>${escapeHtml(b.customerName)}</td>
        <td>${escapeHtml(b.cabinName)} (${escapeHtml(b.cabinRegion)})</td>
        <td>${escapeHtml(b.bookingDate)}</td>
        <td>${formatIQD(b.totalPrice)}</td>
        <td><span class="profit-badge">+${formatIQD(b.studentCommission)}</span></td>
        <td>${escapeHtml(b.paymentMethod)}${refBadge}</td>
        <td>
          <button type="button" onclick="toggleAdminBookingVerify('${escapeHtml(b.id)}')" style="background:none; border:1px solid ${isPending ? "#f59e0b" : "#10b981"}; color:${isPending ? "#f59e0b" : "#10b981"}; border-radius:999px; padding:3px 9px; font-size:0.76rem; font-weight:700; cursor:pointer;">
            ${isPending ? "⏳ چاوەڕوان" : "✓ پەسەندکراو"}
          </button>
        </td>
      </tr>
    `;
  }).join("");
}

function toggleAdminBookingVerify(bookingId) {
  const b = (appState.bookings || []).find(x => x.id === bookingId);
  if (!b) return;
  const isPending = String(b.paymentStatus || "").includes("چاوەڕوان") || String(b.paymentStatus || "").includes("قيد");
  b.paymentStatus = isPending ? "پەسەندکراو (پێشەکی گەیشتووە)" : "چاوەڕوانی پشتڕاستکردنەوە";
  persistBookings();
  renderStudentDashboard();
  showToast(isPending ? "حجزەکە پەسەندکرا ✅" : "حجزەکە گەڕێندرایەوە بۆ دۆخی چاوەڕوان ⏳");
}

function saveStudentSettings(event) {
  event.preventDefault();

  appState.studentSettings.fastPayNumber = document.getElementById("setting-fastpay").value.trim();
  appState.studentSettings.fibAccount = document.getElementById("setting-fib").value.trim();
  appState.studentSettings.zainCashNumber = document.getElementById("setting-zaincash").value.trim();

  const commTypeEl = document.getElementById("setting-commission-type");
  if (commTypeEl) {
    appState.studentSettings.commissionType = commTypeEl.value;
  }
  appState.studentSettings.commissionPerBooking = Number(document.getElementById("setting-commission").value) || 5000;
  const commPctEl = document.getElementById("setting-commission-percent");
  if (commPctEl) {
    appState.studentSettings.commissionPercent = Number(commPctEl.value) || 10;
  }

  const pinInput = document.getElementById("setting-admin-pin");
  if (pinInput && pinInput.value.trim()) {
    appState.studentSettings.adminPin = pinInput.value.trim();
  }

  const apkUrlInput = document.getElementById("setting-apk-url");
  if (apkUrlInput) {
    appState.studentSettings.apkDownloadUrl = apkUrlInput.value.trim() || "/downloads/kurd-cabin.apk";
  }

  const requireOtpEl = document.getElementById("setting-require-otp");
  if (requireOtpEl) {
    appState.studentSettings.requireOtpForBooking = Boolean(requireOtpEl.checked);
  }

  persistStudentSettings();
  renderStudentDashboard();
  showToast("ڕێکخستنەکانی ئەژماری خوێندکار پاشەکەوتکران! 💾");
}

// ==================== دڵخوازەکان و حجزەکانم ====================
function toggleFavorite(cabinId) {
  const index = appState.favorites.indexOf(cabinId);
  const isAdding = index === -1;

  if (isAdding) {
    appState.favorites.push(cabinId);
    showToast(currentLang === "en" ? "Added to favorites ❤️" : (currentLang === "ar" ? "تمت إضافة الكابينة إلى المفضلة ❤️" : "کەپرەکە بۆ دڵخوازەکان زیادکرا ❤️"));
  } else {
    appState.favorites.splice(index, 1);
    showToast(currentLang === "en" ? "Removed from favorites 🤍" : (currentLang === "ar" ? "تمت إزالة الكابينة من المفضلة 🤍" : "کەپرەکە لە دڵخوازەکان لادرا."));
  }

  persistFavorites();
  updateHeaderCounters();
  renderCabins();

  if (isAdding) {
    setTimeout(() => {
      const btn = document.querySelector(`button[onclick="toggleFavorite('${cabinId}')"]`);
      if (btn) btn.classList.add("anim-pop");
    }, 20);
  }
}

function updateHeaderCounters() {
  const favEl = document.getElementById("fav-count");
  const bookEl = document.getElementById("my-bookings-count");
  const favDrawer = document.getElementById("fav-count-drawer");
  const bookDrawer = document.getElementById("bookings-count-drawer");
  const myBookingsCount = getMyPersonalBookings().length;

  if (favEl) favEl.textContent = appState.favorites.length;
  if (bookEl) bookEl.textContent = myBookingsCount;
  if (favDrawer) favDrawer.textContent = appState.favorites.length;
  if (bookDrawer) bookDrawer.textContent = myBookingsCount;
}

function openFavoritesModal() {
  const modal = document.getElementById("favorites-modal");
  const content = document.getElementById("favorites-content");

  const favCabins = appState.cabins.filter(c => appState.favorites.includes(c.id));

  if (favCabins.length === 0) {
    content.innerHTML = `<p style="text-align: center; color: #64748b; padding: 40px 0;">هیچ کەپرێکت زیاد نەکردووە بۆ دڵخوازەکانت.</p>`;
  } else {
    content.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 14px;">
        ${favCabins.map(cabin => {
          const loc = getCabinLocationInfo(cabin);
          return `
          <div style="display: flex; gap: 14px; border: 1px solid #e2e8f0; padding: 12px; border-radius: 12px; align-items: center; justify-content: space-between; flex-wrap: wrap;">
            <div style="display: flex; gap: 12px; align-items: center;">
              <img src="${sanitizeUrl(cabin.image, '')}" alt="${escapeHtml(cabin.name)}" style="width: 70px; height: 70px; border-radius: 8px; object-fit: cover;">
              <div>
                <h4 style="font-size: 1rem; font-weight: 800;">${escapeHtml(cabin.name)}</h4>
                <p style="font-size: 0.8rem; color: #64748b;">📍 ${escapeHtml(cabin.region)} | 💵 ${formatIQD(cabin.price)} / ڕۆژانە</p>
              </div>
            </div>

            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <a href="${loc.mapUrl}" target="_blank" rel="noopener noreferrer" class="btn-secondary">🗺️ نەخشە</a>
              <button class="btn-primary" onclick="closeModal('favorites-modal'); openBookingModal('${cabin.id}')">حجزکردن</button>
              <button class="btn-secondary" onclick="toggleFavorite('${cabin.id}'); openFavoritesModal();">لابردن</button>
            </div>
          </div>
        `;
        }).join("")}
      </div>
    `;
  }

  modal.classList.remove("hidden");
}

function openMyBookingsModal() {
  const modal = document.getElementById("my-bookings-modal");
  const content = document.getElementById("my-bookings-content");
  const myBookings = getMyPersonalBookings();

  if (myBookings.length === 0) {
    content.innerHTML = `<p style="text-align: center; color: #94a3b8; padding: 40px 0;">${currentLang === "en" ? "You have no saved bookings yet." : (currentLang === "ar" ? "لا توجد لديك حجوزات مسجلة حالياً." : "هیچ حجزێکی تایبەت بە خۆت تۆمار نەکراوە.")}</p>`;
  } else {
    content.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 14px;">
        ${myBookings.map(b => {
          const matchedCabin = appState.cabins.find(c => c.id === b.cabinId) || {
            name: b.cabinName,
            region: b.cabinRegion,
            governorate: "کوردستان"
          };
          const loc = getCabinLocationInfo(matchedCabin);
          return `
            <div style="border: 1px solid rgba(255,255,255,0.12); border-radius: 14px; padding: 16px; background: rgba(22,40,61,0.9); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px;">
              <div>
                <div style="font-size: 0.8rem; font-weight: 800; color: #34d399;">پسوولە: ${escapeHtml(b.id)}</div>
                <h4 style="font-size: 1.05rem; font-weight: 800; color: #ffffff; margin: 4px 0;">${escapeHtml(b.cabinName)}</h4>
                <div style="font-size: 0.84rem; color: #cbd5e1;">
                  📅 بەرواری سەردان: <strong>${escapeHtml(b.bookingDate)}</strong> | 👥 ${b.guestsCount} میوان
                </div>
                <div style="font-size: 0.84rem; color: #34d399; font-weight: 700; margin-top: 4px;">
                  ✓ بڕی پێشەکی دراو: ${formatIQD(b.studentCommission)} | ماوە بۆ خاوەن کەپر: ${formatIQD(b.ownerRemainder)}
                </div>
              </div>

              <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                <a href="${loc.mapUrl}" target="_blank" rel="noopener noreferrer" class="btn-secondary" style="padding: 8px 14px; border-radius: 12px;">
                  🗺️ لۆکەیشن
                </a>
                <button class="btn-primary" onclick="viewBookingReceipt('${b.id}')">
                  نیشاندانی پسوولە 🎫
                </button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  modal.classList.remove("hidden");
}

function viewBookingReceipt(bookingId) {
  const booking = appState.bookings.find(b => b.id === bookingId);
  if (!booking) return;
  const fallbackRegion = REGION_DEFAULT_COORDS[booking.cabinRegion] || REGION_DEFAULT_COORDS["دووکان"];
  const cabin = appState.cabins.find(c => c.id === booking.cabinId) || {
    name: booking.cabinName,
    region: booking.cabinRegion,
    governorate: "کوردستان",
    ownerPhone: "07708425532",
    coordinates: `${fallbackRegion.lat}, ${fallbackRegion.lng}`,
    locationDescription: fallbackRegion.desc
  };
  closeModal("my-bookings-modal");
  showReceiptModal(booking, cabin);
}

// ==================== مۆداڵ و داخستن ====================
function closeModal(modalId) {
  document.getElementById(modalId).classList.add("hidden");
}

window.onclick = function(event) {
  if (event.target.classList.contains("modal-backdrop")) {
    event.target.classList.add("hidden");
  }
};

// ==================== ئاگادارییە خێراکان (TOAST) ====================
let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add("hidden");
  }, 3500);
}

// کەمترین بەروار بکاتە سبەینێ لە فۆرمی حجز
function initMinDatePicker() {
  const dateInput = document.getElementById("booking-date");
  if (dateInput) {
    const today = new Date();
    today.setDate(today.getDate() + 1);
    const tomorrowStr = today.toISOString().split("T")[0];
    dateInput.min = tomorrowStr;
    dateInput.value = tomorrowStr;
  }
}

// ==================== گەڕانەوە بۆ سەرەوە بە جووڵەی نەرم (BACK TO TOP) ====================
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

window.addEventListener("scroll", () => {
  const btn = document.getElementById("btn-back-to-top");
  if (!btn) return;
  if (window.scrollY > 350) {
    btn.classList.add("visible");
  } else {
    btn.classList.remove("visible");
  }
}, { passive: true });
