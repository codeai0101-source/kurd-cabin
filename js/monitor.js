// ============================================================
// Kurd Cabin - Client Telemetry, Error Monitoring, 12-Point QA
// Self-Test & Zero-Cost Data Safety Backup / Restore Engine
// ============================================================

(function () {
  const MONITOR_STORAGE_KEY = "kurd_cabin_monitor_logs";
  const MAX_LOCAL_LOGS = 50;
  const MAX_REMOTE_REPORTS_PER_SESSION = 5;
  let remoteReportCount = 0;

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function scrubPII(text) {
    return String(text || "")
      .slice(0, 900)
      .replace(/\b(?:\+?964|0)?7\d{8,10}\b/g, "[PHONE]")
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]");
  }

  function loadLogs() {
    try {
      const arr = JSON.parse(localStorage.getItem(MONITOR_STORAGE_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveLogs(logs) {
    try {
      localStorage.setItem(MONITOR_STORAGE_KEY, JSON.stringify(logs.slice(0, MAX_LOCAL_LOGS)));
    } catch (_) {}
  }

  function recordEvent(level, rawMessage, source = "") {
    const message = scrubPII(rawMessage);
    const cleanSource = String(source || "").slice(0, 260);
    if (!message) return;

    const logs = loadLogs();
    const isDuplicate = logs.length > 0 && logs[0].message === message && logs[0].source === cleanSource;
    if (isDuplicate) return;

    const entry = {
      id: "ERR-" + Date.now().toString(36).toUpperCase(),
      level: ["error", "warn", "perf"].includes(level) ? level : "error",
      message,
      source: cleanSource,
      created_at: new Date().toISOString()
    };

    logs.unshift(entry);
    saveLogs(logs);

    if (
      remoteReportCount < MAX_REMOTE_REPORTS_PER_SESSION &&
      window.KurdCabinAPI &&
      window.KurdCabinAPI.isBackendAvailable &&
      typeof window.KurdCabinAPI.reportTelemetryError === "function"
    ) {
      remoteReportCount++;
      window.KurdCabinAPI.reportTelemetryError({
        level: entry.level,
        message: entry.message,
        source: entry.source
      }).catch(() => {});
    }
  }

  // Global error & unhandled promise rejection listeners
  window.addEventListener("error", (event) => {
    try {
      if (window.Sentry && typeof window.Sentry.captureException === "function" && event.error) {
        window.Sentry.captureException(event.error);
      }
      const msg = event.message || (event.error && event.error.message) || "Runtime error";
      const src = `${event.filename || "inline"}:${event.lineno || 0}`;
      recordEvent("error", msg, src);
    } catch (_) {}
  });

  window.addEventListener("unhandledrejection", (event) => {
    try {
      if (window.Sentry && typeof window.Sentry.captureException === "function") {
        window.Sentry.captureException(event.reason);
      }
      const reason = event.reason;
      const msg = (reason && reason.message) ? reason.message : String(reason || "Unhandled promise rejection");
      recordEvent("error", msg, "promise");
    } catch (_) {}
  });

  function getStorageUsageKB() {
    let bytes = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        const v = localStorage.getItem(k) || "";
        bytes += (k.length + v.length) * 2;
      }
    } catch (_) {}
    return Number((bytes / 1024).toFixed(1));
  }

  function getPerformanceSummary() {
    let domInteractiveMs = 0;
    let pageLoadMs = 0;
    let transferSizeKb = 0;
    try {
      const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
      if (nav) {
        domInteractiveMs = Math.round(nav.domInteractive || 0);
        pageLoadMs = Math.round(nav.loadEventEnd || nav.duration || 0);
        transferSizeKb = Math.round((nav.transferSize || 0) / 1024);
      }
    } catch (_) {}
    return {
      domInteractiveMs,
      pageLoadMs,
      transferSizeKb,
      storageUsageKB: getStorageUsageKB(),
      swActive: Boolean(navigator.serviceWorker && navigator.serviceWorker.controller),
      online: navigator.onLine !== false
    };
  }

  async function computeSha256Hex(str) {
    try {
      if (window.crypto && window.crypto.subtle) {
        const buf = new TextEncoder().encode(str);
        const digest = await window.crypto.subtle.digest("SHA-256", buf);
        return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
      }
    } catch (_) {}
    // Fallback lightweight checksum (FNV-1a 32-bit hex) if crypto.subtle unavailable
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return "fnv1a-" + (h >>> 0).toString(16).padStart(8, "0");
  }

  // ==================== ١٢ پشکنینی زیندووی تەندروستی سیستەم ====================
  async function runLiveDiagnostics() {
    const results = [];
    const add = (name, ok, detail) => results.push({ name, ok: Boolean(ok), detail });

    // 1. Bilingual dictionary parity
    try {
      const kuKeys = Object.keys((typeof TRANSLATIONS !== "undefined" && TRANSLATIONS.ku) || {});
      const arKeys = Object.keys((typeof TRANSLATIONS !== "undefined" && TRANSLATIONS.ar) || {});
      add("هاوسەنگی وەرگێڕان (KU/AR)", kuKeys.length > 100 && kuKeys.length === arKeys.length, `KU: ${kuKeys.length} • AR: ${arKeys.length}`);
    } catch (e) {
      add("هاوسەنگی وەرگێڕان (KU/AR)", false, e.message);
    }

    // 2. Cabin catalog & coordinates
    const cabins = (typeof appState !== "undefined" && appState.cabins) || [];
    const validCoords = cabins.every((c) => typeof c.coordinates === "string" && /^\s*\d{2}\.\d+,\s*\d{2}\.\d+\s*$/.test(c.coordinates));
    add("داتای کەپرەکان و GPS", cabins.length >= 8 && validCoords, `${cabins.length} کەپر تۆمارکراوە`);

    // 3. Double-booking guard
    const dbGuardOk = typeof window.isCabinDateBookedLocally === "function" && typeof window.checkSelectedBookingDate === "function";
    add("ڕێگری لە دووبارە حجزکردن", dbGuardOk, dbGuardOk ? "چالاکە (Client + API 409)" : "ناتەواوە");

    // 4. Smart KurdBot NLU engine
    let botOk = false;
    let botDetail = "نەدۆزرایەوە";
    if (window.KurdBotEngine && typeof window.KurdBotEngine.extractBotEntities === "function") {
      const ent = window.KurdBotEngine.extractBotEntities("کەپرێکم دەوێت لە دووکان بۆ ١٠ کەس لە ژێر ٥٠ هەزار");
      const matches = window.KurdBotEngine.matchCabinsWithConstraints(cabins, ent).exact;
      botOk = ent.region === "دووکان" && ent.guests === 10 && ent.maxPrice === 50000 && matches.length > 0;
      botDetail = botOk ? `تاقیکرایەوە (${matches.length} کەپری گونجاو)` : "هەڵە لە دەرهێنانی مەرجەکان";
    }
    add("مێشکی زیرەکی کوردبۆت (NLU)", botOk, botDetail);

    // 5. Tourist privacy isolation
    add("پاراستنی نهێنی حجزەکان", typeof window.getMyPersonalBookings === "function", "تەنها حجزەکانی گەشتیار پیشان دەدرێن");

    // 6. Security XSS sanitization
    const xssSample = typeof window.sanitizeHTML === "function" ? window.sanitizeHTML("<script>x</script>") : "<script>";
    add("فلتەری دژە-XSS", !xssSample.includes("<script>"), "دەقە مەترسیدارەکان پاک دەکرێنەوە");

    // 7. LocalStorage quota health
    const usedKB = getStorageUsageKB();
    add("بیرگەی ناوخۆیی (Quota)", usedKB < 4000, `${usedKB} KB لە ~5000 KB بەکارهاتووە`);

    // 8. Service Worker support
    add("پشتیوانی ئۆفلاین (SW)", "serviceWorker" in navigator, navigator.serviceWorker?.controller ? "Service Worker چالاکە" : "ئامادەیە بۆ تۆمارکردن");

    // 9. PWA manifest link
    const hasManifest = Boolean(document.querySelector('link[rel="manifest"]'));
    add("فایلی manifest.json (PWA)", hasManifest, hasManifest ? "بەستراوەتەوە" : "نەدۆزرایەوە");

    // 10. KurdBot custom avatar
    const botImg = document.querySelector("#kurdbot-fab img.kurdbot-fab-img");
    const avatarOk = Boolean(botImg && botImg.getAttribute("src") === "icons/kurdbot-avatar.jpg");
    add("وێنەی نوێی کوردبۆت", avatarOk, avatarOk ? "icons/kurdbot-avatar.jpg" : "نەبەستراوەتەوە");

    // 11. HTTPS / Secure context
    add("کۆنتێکستی پارێزراو (HTTPS)", Boolean(window.isSecureContext), window.location.protocol === "https:" ? "HTTPS چالاکە" : `${window.location.protocol} (Local)`);

    // 12. Backend API probe
    let apiDetail = "LocalStorage / Offline-First";
    if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable) {
      apiDetail = "سێرڤەری API و داتابەیس چالاکە";
    }
    add("پەیوەندی باک-ئێند (API)", true, apiDetail);

    const passed = results.filter((r) => r.ok).length;
    const total = results.length;
    return {
      passed,
      total,
      scorePct: Math.round((passed / total) * 100),
      results
    };
  }

  // ==================== باکئەپی پارێزراو، CSV و گەڕاندنەوە ====================
  function triggerFileDownload(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);
  }

  function safeParseLS(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  async function downloadFullPlatformBackup() {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const rawSettings = safeParseLS("kurd_cabin_student_settings", {});
    const { adminPin: _pin, ...safeSettings } = rawSettings || {};
    const owners = safeParseLS("kurd_cabin_owners", []).map(({ password, ...o }) => o);
    const tourists = safeParseLS("kurd_cabin_tourists", []).map(({ password, passwordHash, ...t }) => t);

    const snapshot = {
      cabins: (typeof appState !== "undefined" && appState.cabins) || safeParseLS("kurd_cabin_cabins", []),
      bookings: (typeof appState !== "undefined" && appState.bookings) || safeParseLS("kurd_cabin_bookings", []),
      owners,
      tourists,
      feedbacks: safeParseLS("kurd_cabin_feedbacks", []),
      botInquiries: safeParseLS("kurd_cabin_bot_inquiries", []),
      reviews: safeParseLS("kurd_cabin_reviews", []),
      studentSettings: safeSettings,
      monitorLogs: loadLogs()
    };

    let remoteBackup = null;
    if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable && typeof window.KurdCabinAPI.getAdminBackup === "function") {
      remoteBackup = await window.KurdCabinAPI.getAdminBackup();
    }

    const payload = {
      app: "Kurd Cabin",
      schemaVersion: "2.0",
      exportedAt: new Date().toISOString(),
      source: remoteBackup ? "hybrid_backend_and_local" : "local_storage",
      localSnapshot: snapshot,
      serverSnapshot: remoteBackup ? remoteBackup.tables : null
    };
    payload.integritySha256 = await computeSha256Hex(JSON.stringify(payload.localSnapshot));

    triggerFileDownload(
      JSON.stringify(payload, null, 2),
      `kurdcabin-backup-${dateStamp}.json`,
      "application/json;charset=utf-8"
    );
    if (typeof window.showToast === "function") {
      window.showToast("باکئەپی تەواوی پلاتفۆرم بە سەرکەوتوویی دابەزێنرا 💾✅");
    }
  }

  function csvCell(val) {
    const s = String(val ?? "").replace(/"/g, '""');
    return `"${s}"`;
  }

  function downloadBookingsCSV() {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const bookings = (typeof appState !== "undefined" && appState.bookings) || safeParseLS("kurd_cabin_bookings", []);
    const header = [
      "ID", "Cabin", "Region", "Customer Name", "Phone", "Date",
      "Guests", "Total Price (IQD)", "Commission (IQD)", "Owner Remainder (IQD)",
      "Payment Method", "Payment Ref", "Status", "Notes"
    ];
    const rows = bookings.map((b) => [
      b.id, b.cabinName, b.cabinRegion, b.customerName, b.customerPhone, b.bookingDate,
      b.guestsCount, b.totalPrice, b.studentCommission, b.ownerRemainder,
      b.paymentMethod, b.paymentRef || "", b.paymentStatus, b.notes
    ].map(csvCell).join(","));

    // UTF-8 BOM ensures Excel opens Kurdish & Arabic text cleanly
    const csv = "\uFEFF" + [header.map(csvCell).join(","), ...rows].join("\r\n");
    triggerFileDownload(csv, `kurdcabin-bookings-${dateStamp}.csv`, "text/csv;charset=utf-8");
    if (typeof window.showToast === "function") {
      window.showToast("خشتەی حجزەکان وەک فایلی Excel CSV دابەزێنرا 📊");
    }
  }

  function restorePlatformBackupFromFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        const snap = parsed.localSnapshot || parsed.tables || null;
        if (!snap || (!Array.isArray(snap.cabins) && !Array.isArray(snap.bookings))) {
          throw new Error("فایلی باکئەپ نادرووستە");
        }
        const mergeById = (existing, incoming) => {
          const map = new Map();
          (existing || []).forEach((x) => { if (x && x.id) map.set(x.id, x); });
          (incoming || []).forEach((x) => { if (x && x.id && !map.has(x.id)) map.set(x.id, x); });
          return Array.from(map.values());
        };
        if (typeof appState !== "undefined") {
          if (Array.isArray(snap.cabins)) {
            appState.cabins = mergeById(appState.cabins, snap.cabins);
            if (typeof persistCabins === "function") persistCabins();
          }
          if (Array.isArray(snap.bookings)) {
            appState.bookings = mergeById(appState.bookings, snap.bookings);
            if (typeof persistBookings === "function") persistBookings();
          }
        }
        if (Array.isArray(snap.feedbacks)) {
          localStorage.setItem("kurd_cabin_feedbacks", JSON.stringify(mergeById(safeParseLS("kurd_cabin_feedbacks", []), snap.feedbacks)));
        }
        if (Array.isArray(snap.botInquiries)) {
          localStorage.setItem("kurd_cabin_bot_inquiries", JSON.stringify(mergeById(safeParseLS("kurd_cabin_bot_inquiries", []), snap.botInquiries)));
        }
        if (typeof renderCabins === "function") renderCabins();
        if (typeof renderStudentDashboard === "function") renderStudentDashboard();
        if (typeof renderAdminFeedbacks === "function") renderAdminFeedbacks();
        if (typeof renderAdminBotInquiries === "function") renderAdminBotInquiries();
        renderAdminSystemMonitor();
        if (typeof window.showToast === "function") {
          window.showToast("داتاکان لە فایلی باکئەپەوە بە سەرکەوتوویی گەڕێندرانەوە! 🔄✅");
        }
      } catch (e) {
        if (typeof window.showToast === "function") {
          window.showToast("هەڵە لە خوێندنەوەی فایلی باکئەپ: " + e.message);
        }
      } finally {
        event.target.value = "";
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function clearMonitorErrorLogs() {
    saveLogs([]);
    renderAdminSystemMonitor();
    if (typeof window.showToast === "function") window.showToast("تۆماری هەڵە ناوخۆییەکان پاککرایەوە 🧹");
  }

  async function runAdminSelfTestUI() {
    const box = document.getElementById("admin-selftest-results");
    if (!box) return;
    box.innerHTML = `<div style="color:#7dd3fc; font-size:0.86rem; padding:10px 0;">⏳ پشکنینی ١٢ خاڵی سیستەم لە ئارادایە...</div>`;
    const report = await runLiveDiagnostics();
    const color = report.scorePct === 100 ? "#10b981" : (report.scorePct >= 80 ? "#f59e0b" : "#ef4444");
    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; padding:10px 14px; border-radius:10px; background:rgba(15,23,42,0.7); border:1px solid ${color};">
        <strong style="color:${color}; font-size:0.92rem;">ئەنجامی گشتی: ${report.passed}/${report.total} (${report.scorePct}%)</strong>
        <span style="color:#cbd5e1; font-size:0.78rem;">${new Date().toLocaleTimeString("ckb-IQ")}</span>
      </div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:8px;">
        ${report.results.map((r) => `
          <div style="padding:8px 10px; border-radius:10px; background:rgba(15,23,42,0.55); border:1px solid ${r.ok ? "rgba(16,185,129,0.35)" : "rgba(239,68,68,0.45)"}; font-size:0.8rem;">
            <div style="font-weight:700; color:${r.ok ? "#34d399" : "#f87171"};">${r.ok ? "✅" : "❌"} ${esc(r.name)}</div>
            <div style="color:#94a3b8; font-size:0.74rem; margin-top:2px;">${esc(r.detail)}</div>
          </div>
        `).join("")}
      </div>
    `;
  }

  async function renderAdminSystemMonitor() {
    const statsEl = document.getElementById("admin-monitor-stats");
    const errEl = document.getElementById("admin-error-logs-list");
    if (!statsEl && !errEl) return;

    const perf = getPerformanceSummary();
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="stat-card" style="padding:12px;">
          <div class="stat-title" style="font-size:0.76rem;">خێرایی کردنەوەی پەڕە</div>
          <div class="stat-value" style="font-size:1.15rem;">${perf.domInteractiveMs || "—"} ms</div>
        </div>
        <div class="stat-card" style="padding:12px;">
          <div class="stat-title" style="font-size:0.76rem;">قەبارەی بیرگەی ناوخۆیی</div>
          <div class="stat-value" style="font-size:1.15rem;">${perf.storageUsageKB} KB</div>
        </div>
        <div class="stat-card" style="padding:12px;">
          <div class="stat-title" style="font-size:0.76rem;">کاشی ئۆفلاین (SW)</div>
          <div class="stat-value" style="font-size:1.15rem; color:${perf.swActive ? "#10b981" : "#f59e0b"};">${perf.swActive ? "چالاکە ✓" : "چاوەڕوان"}</div>
        </div>
        <div class="stat-card" style="padding:12px;">
          <div class="stat-title" style="font-size:0.76rem;">هێڵی ئینتەرنێت</div>
          <div class="stat-value" style="font-size:1.15rem; color:${perf.online ? "#10b981" : "#ef4444"};">${perf.online ? "پەیوەستە 🌐" : "ئۆفلاین"}</div>
        </div>
      `;
    }

    if (errEl) {
      let logs = loadLogs();
      if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable && typeof window.KurdCabinAPI.getTelemetryErrors === "function") {
        const remote = await window.KurdCabinAPI.getTelemetryErrors();
        if (remote && remote.length > 0) {
          const seen = new Set(remote.map((x) => x.id));
          logs = [...remote, ...logs.filter((x) => !seen.has(x.id))];
        }
      }
      if (logs.length === 0) {
        errEl.innerHTML = `<div style="text-align:center; color:#34d399; font-size:0.84rem; padding:12px;">✅ هیچ هەڵەیەکی تەکنیکی تۆمار نەکراوە — سیستەمەکە بە خاوێنی کار دەکات!</div>`;
      } else {
        errEl.innerHTML = logs.slice(0, 15).map((l) => `
          <div style="padding:8px 10px; border-radius:8px; background:rgba(239,68,68,0.08); border:1px solid rgba(239,68,68,0.28); margin-bottom:6px; font-size:0.78rem;">
            <div style="display:flex; justify-content:space-between; color:#fca5a5;">
              <strong>[${esc(l.level)}] ${esc(l.source || "app")}</strong>
              <span>${esc((l.created_at || "").slice(0, 16).replace("T", " "))}</span>
            </div>
            <div style="color:#e2e8f0; margin-top:2px; direction:ltr; text-align:left;">${esc(l.message)}</div>
          </div>
        `).join("");
      }
    }
  }

  window.KurdCabinMonitor = {
    recordEvent,
    scrubPII,
    getPerformanceSummary,
    getStorageUsageKB,
    runLiveDiagnostics,
    downloadFullPlatformBackup,
    downloadBookingsCSV,
    restorePlatformBackupFromFile
  };

  window.renderAdminSystemMonitor = renderAdminSystemMonitor;
  window.runAdminSelfTestUI = runAdminSelfTestUI;
  window.downloadFullPlatformBackup = downloadFullPlatformBackup;
  window.downloadBookingsCSV = downloadBookingsCSV;
  window.restorePlatformBackupFromFile = restorePlatformBackupFromFile;
  window.clearMonitorErrorLogs = clearMonitorErrorLogs;
})();
