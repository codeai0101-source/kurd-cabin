// ============================================================
// Kurd Cabin - Universal Mobile-App PWA Controller
// Native Install Prompt + In-App Browser Detection + iOS Guide
// + Android/Desktop Guide + Offline + Updates + Shortcuts
// ============================================================

(function () {
  const INSTALL_DISMISS_KEY = "kurd_cabin_pwa_dismissed_at";
  const DISMISS_COOLDOWN_MS = 3 * 24 * 60 * 60 * 1000;

  let deferredInstallPrompt = null;
  let waitingWorker = null;
  let hasReloadedForUpdate = false;
  let apkProbeResult = { url: null, checked: false, available: false };

  function activeLang() {
    return typeof currentLang !== "undefined" ? currentLang : "ku";
  }

  function isStandaloneMode() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  }

  function isIosDevice() {
    const ua = window.navigator.userAgent || "";
    return /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  }

  function isAndroidDevice() {
    return /Android/i.test(window.navigator.userAgent || "");
  }

  function isInAppBrowser() {
    const ua = window.navigator.userAgent || "";
    return /FBAN|FBAV|Instagram|Line|TikTok|Snapchat|Telegram|MicroMessenger|WhatsApp|wv\)/i.test(ua);
  }

  function isSafariBrowser() {
    const ua = window.navigator.userAgent || "";
    return /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|Chrome|Android/.test(ua);
  }

  function isInstallDismissedRecently() {
    try {
      const ts = Number(localStorage.getItem(INSTALL_DISMISS_KEY) || 0);
      return ts > 0 && Date.now() - ts < DISMISS_COOLDOWN_MS;
    } catch (_) {
      return false;
    }
  }

  function showBanner(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove("hidden");
  }

  function hideBanner(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  }

  function t(key, fallback) {
    return typeof getT === "function" ? getT(key) : fallback;
  }

  function toast(msg) {
    if (typeof showToast === "function") showToast(msg);
  }

  // ==================== LIVE INSTALL BADGE / STATUS ====================
  window.updatePwaInstallButtonsUI = function () {
    const badge = document.getElementById("pwa-install-status-badge");
    if (badge) {
      if (isStandaloneMode()) {
        badge.textContent = t("pwaInstalledBadge", "✅ دابەزێنراوە");
      } else if (deferredInstallPrompt) {
        badge.textContent = t("pwaReadyBadge", "⚡ ئامادەیە ✓");
      } else {
        badge.textContent = "📲 App";
      }
    }
  };

  function getConfiguredApkUrl() {
    try {
      const configured =
        typeof appState !== "undefined" &&
        appState &&
        appState.studentSettings &&
        appState.studentSettings.apkDownloadUrl;
      if (configured && String(configured).trim()) {
        return String(configured).trim();
      }
    } catch (_) {}
    return "/downloads/kurd-cabin.apk";
  }

  function isSafeDownloadUrl(url) {
    return /^(\/|https:\/\/)/i.test(String(url || "").trim());
  }

  function probeApkAvailability() {
    const apkUrl = getConfiguredApkUrl();
    if (!isSafeDownloadUrl(apkUrl)) return;
    if (apkProbeResult.url === apkUrl && apkProbeResult.checked) return;

    // External HTTPS links (GitHub Releases / Cloudflare R2) are treated as directly downloadable
    if (/^https:\/\//i.test(apkUrl)) {
      apkProbeResult = { url: apkUrl, checked: true, available: true };
      return;
    }

    apkProbeResult = { url: apkUrl, checked: true, available: false };
    fetch(apkUrl, { method: "HEAD", cache: "no-store" })
      .then((res) => {
        const ct = String(res.headers.get("content-type") || "").toLowerCase();
        const isApk = res.ok && !ct.includes("text/html");
        apkProbeResult = { url: apkUrl, checked: true, available: isApk };
        if (isApk) {
          const modal = document.getElementById("pwa-install-guide-modal");
          if (modal && !modal.classList.contains("hidden")) {
            renderUniversalInstallBody();
          }
        }
      })
      .catch(() => {
        apkProbeResult = { url: apkUrl, checked: true, available: false };
      });
  }

  function renderApkDownloadBoxHtml() {
    if (isIosDevice() || isStandaloneMode()) return "";
    const apkUrl = getConfiguredApkUrl();
    if (!isSafeDownloadUrl(apkUrl)) return "";
    if (!apkProbeResult.available) return "";

    const safeHref = apkUrl.replace(/"/g, "&quot;");
    return `
      <div class="pwa-apk-box">
        <a href="${safeHref}" download="kurd-cabin.apk" class="btn-primary" style="width:100%; justify-content:center; text-decoration:none;">
          ${t("pwaApkDownloadBtn", "📦 دابەزاندنی فایلی APK (Android)")}
        </a>
        <p>${t("pwaApkHint", "بۆ دابەزاندنی ڕاستەوخۆ لەسەر مۆبایلی ئەندرۆید بەبێ پێویستی بە Google Play.")}</p>
        <p style="margin-top:4px; opacity:0.85;">${t("pwaApkUnknownSources", "دوای داونلۆد، ڕێگە بە «Install unknown apps» بدە بۆ تەواوکردنی دابەزاندن.")}</p>
      </div>
    `;
  }

  // ==================== UNIVERSAL DEVICE-AWARE INSTALL MODAL ====================
  function renderUniversalInstallBody() {
    const body = document.getElementById("pwa-install-guide-body");
    if (!body) return;
    const l = activeLang();
    const url = window.location.href;
    const hostPath = url.replace(/^https?:\/\//i, "");
    const chromeIntent = `intent://${hostPath}#Intent;scheme=https;package=com.android.chrome;end`;
    const apkBoxHtml = renderApkDownloadBoxHtml();

    if (isStandaloneMode()) {
      body.innerHTML = `
        <div class="pwa-guide-step" style="border-color: rgba(16,185,129,0.45); color:#34d399; text-align:center;">
          ${t("pwaInstallDone", "ئەپەکە بە سەرکەوتوویی دابەزێنراوە 🎉")}
        </div>
      `;
      return;
    }

    if (isInAppBrowser()) {
      body.innerHTML = `
        <div class="pwa-inapp-alert">⚠️ ${t("pwaGuideInAppWarning", "تکایە لینکەکە لە Google Chrome بکەرەوە بۆ دابەزاندنی ئەپەکە.")}</div>
        <div style="display:flex; flex-direction:column; gap:8px;">
          ${isAndroidDevice() ? `<a href="${chromeIntent}" class="btn-primary" style="width:100%; justify-content:center; text-decoration:none;">${t("pwaGuideOpenChromeBtn", "🚀 کردنەوە لە Google Chrome")}</a>` : ""}
          <button type="button" class="btn-secondary" style="width:100%; justify-content:center;" onclick="copyAppInstallUrl()">${t("pwaGuideCopyLinkBtn", "📋 کۆپیکردنی لینک")}</button>
        </div>
        ${apkBoxHtml}
      `;
      return;
    }

    if (isIosDevice()) {
      body.innerHTML = `
        <p style="font-size:0.86rem; line-height:1.65; margin-bottom:10px; color:#cbd5e1;">${t("iosInstallIntro", "")}</p>
        <div class="pwa-guide-steps">
          <div class="pwa-guide-step">⬆️ ${t("iosInstallStep1", "")}</div>
          <div class="pwa-guide-step">➕ ${t("iosInstallStep2", "")}</div>
          <div class="pwa-guide-step">✅ ${t("iosInstallStep3", "")}</div>
        </div>
      `;
      return;
    }

    const directBtn = deferredInstallPrompt
      ? `<button type="button" class="btn-primary" style="width:100%; justify-content:center; margin-bottom:12px;" onclick="triggerPwaInstall()">${t("pwaGuideNativeBtn", "📲 دابەزاندنی ڕاستەوخۆ بە ١ کلیک")}</button>`
      : "";

    const extraNote = l === "en"
      ? "Once installed, Kurd Cabin opens full-screen without browser bars and works offline."
      : (l === "ar"
        ? "بعد التثبيت يعمل تطبيق كورد كابن بملء الشاشة بدون أشرطة المتصفح ويدعم التصفح بدون إنترنت."
        : "دوای دابەزاندن، کورد کەپر بە شاشەی تەواو و بێ باڕی بڕاوسەر و بە ئۆفلاینیش کار دەکات.");

    body.innerHTML = `
      ${directBtn}
      <div class="pwa-guide-steps">
        <div class="pwa-guide-step">${t("pwaGuideAndroidStep1", "")}</div>
        <div class="pwa-guide-step">${t("pwaGuideAndroidStep2", "")}</div>
        <div class="pwa-guide-step">${t("pwaGuideAndroidStep3", "")}</div>
      </div>
      ${apkBoxHtml}
      <div style="font-size:0.78rem; color:#94a3b8; line-height:1.55; margin-top:8px;">💡 ${extraNote}</div>
    `;
  }

  window.openUniversalInstallModal = function () {
    probeApkAvailability();
    renderUniversalInstallBody();
    const modal = document.getElementById("pwa-install-guide-modal");
    if (modal) modal.classList.remove("hidden");
  };

  window.copyAppInstallUrl = function () {
    const url = window.location.href;
    const l = activeLang();
    const okMsg = l === "en" ? "App link copied! Paste it in Chrome ✅" : (l === "ar" ? "تم نسخ الرابط! افتحه في Chrome ✅" : "لینکەکە کۆپی کرا! لە Chrome بیکەرەوە ✅");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => toast(okMsg)).catch(() => prompt("URL:", url));
    } else {
      prompt("URL:", url);
    }
  };

  // ==================== INSTALL PROMPT EVENTS ====================
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    window.updatePwaInstallButtonsUI();
    if (!isStandaloneMode() && !isInstallDismissedRecently()) {
      showBanner("pwa-install-banner");
    }
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    hideBanner("pwa-install-banner");
    const guide = document.getElementById("pwa-install-guide-modal");
    if (guide) guide.classList.add("hidden");
    document.body.classList.add("pwa-standalone");
    window.updatePwaInstallButtonsUI();
    toast(t("pwaInstallDone", "ئەپەکە بە سەرکەوتوویی دابەزێنرا 🎉"));
  });

  window.triggerPwaInstall = async function () {
    if (isStandaloneMode()) {
      toast(t("pwaInstallDone", "ئەپەکە پێشتر دابەزێنراوە ✅"));
      return;
    }

    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === "accepted") {
          hideBanner("pwa-install-banner");
          const guide = document.getElementById("pwa-install-guide-modal");
          if (guide) guide.classList.add("hidden");
        }
      } catch (_) {}
      deferredInstallPrompt = null;
      window.updatePwaInstallButtonsUI();
      return;
    }

    window.openUniversalInstallModal();
  };

  window.dismissPwaInstallBanner = function () {
    hideBanner("pwa-install-banner");
    try {
      localStorage.setItem(INSTALL_DISMISS_KEY, String(Date.now()));
    } catch (_) {}
  };

  // ==================== OFFLINE / ONLINE STATUS ====================
  function syncConnectivityUI(notifyReconnect) {
    if (navigator.onLine) {
      hideBanner("pwa-offline-banner");
      if (notifyReconnect) toast(t("pwaOnlineMsg", "ئینتەرنێت گەڕایەوە ✅"));
    } else {
      showBanner("pwa-offline-banner");
    }
  }

  window.addEventListener("online", () => syncConnectivityUI(true));
  window.addEventListener("offline", () => syncConnectivityUI(false));

  // ==================== SERVICE WORKER & UPDATES ====================
  window.applyPwaUpdate = function () {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: "SKIP_WAITING" });
    } else {
      window.location.reload();
    }
  };

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hasReloadedForUpdate) return;
      hasReloadedForUpdate = true;
      window.location.reload();
    });

    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        if (reg.waiting && navigator.serviceWorker.controller) {
          waitingWorker = reg.waiting;
          showBanner("pwa-update-banner");
        }

        reg.addEventListener("updatefound", () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              waitingWorker = installing;
              showBanner("pwa-update-banner");
            }
          });
        });

        reg.update().catch(() => {});
      })
      .catch(() => {});
  }

  // ==================== SHORTCUT ROUTING & ESC KEY ====================
  function handleLaunchShortcut() {
    try {
      const params = new URLSearchParams(window.location.search);
      const tab = (params.get("tab") || "").toLowerCase();
      if (!tab) return;

      if (tab === "gems" && typeof openGemPlacesView === "function") {
        openGemPlacesView();
      } else if (
        ["map", "reels", "bookings", "profile"].includes(tab) &&
        typeof switchBottomTab === "function"
      ) {
        switchBottomTab(tab);
      }
    } catch (_) {}
  }

  function bindGlobalEscapeClose() {
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const openModals = document.querySelectorAll(".modal-backdrop:not(.hidden)");
      if (openModals.length === 0) return;
      const topModal = openModals[openModals.length - 1];
      topModal.classList.add("hidden");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (isStandaloneMode()) {
      document.body.classList.add("pwa-standalone");
    } else if (isIosDevice() && isSafariBrowser() && !isInstallDismissedRecently()) {
      showBanner("pwa-install-banner");
    }

    window.updatePwaInstallButtonsUI();
    syncConnectivityUI(false);
    registerServiceWorker();
    bindGlobalEscapeClose();

    setTimeout(handleLaunchShortcut, 120);
  });
})();
