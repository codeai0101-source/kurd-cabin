// ============================================================
// Kurd Cabin - Automated Test & Quality Audit Suite
// Zero dependencies — run with: node tests/run-tests.js
// ============================================================
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
let passed = 0;
let failed = 0;

function readRel(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

async function testGroup(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`[PASS] ${name}`);
  } catch (err) {
    failed++;
    console.error(`[FAIL] ${name}`);
    console.error(`       -> ${err.message}`);
  }
}

(async () => {
  console.log("==================================================");
  console.log("  Kurd Cabin — Trilingual QA & Security Audit");
  console.log("==================================================");

  // 1. JS Syntax Checks
  await testGroup("1. JS Syntax Check (14 files via node --check)", () => {
    const files = [
      "js/translations.js",
      "js/data.js",
      "js/api.js",
      "js/monitor.js",
      "js/media-cdn.js",
      "js/app.js",
      "js/tripal-features.js",
      "js/bot.js",
      "js/pwa.js",
      "sw.js",
      "server/server.js",
      "server/routes/bookings.js",
      "server/routes/admin.js",
      "server/routes/payments.js"
    ];
    for (const rel of files) {
      const full = path.join(ROOT, rel);
      assert.ok(fs.existsSync(full), `Missing file: ${rel}`);
      execFileSync(process.execPath, ["--check", full], { stdio: "pipe" });
    }
  });

  // Load translations + data into VM context for reuse
  const trCtx = {
    localStorage: { getItem: () => "ku", setItem: () => {} },
    console
  };
  vm.createContext(trCtx);
  vm.runInContext(
    readRel("js/translations.js") +
      "\n" +
      readRel("js/data.js") +
      "\nthis.__EXPORT = { TRANSLATIONS, REGION_NAMES_AR, REGION_NAMES_EN, AMENITY_TAGS_AR, AMENITY_TAGS_EN, CABINS_AR, CABINS_EN, DEFAULT_CABINS, REGIONS, AMENITY_TAGS };",
    trCtx
  );
  const {
    TRANSLATIONS,
    REGION_NAMES_AR,
    REGION_NAMES_EN,
    AMENITY_TAGS_AR,
    AMENITY_TAGS_EN,
    CABINS_AR,
    CABINS_EN,
    DEFAULT_CABINS,
    REGIONS,
    AMENITY_TAGS
  } = trCtx.__EXPORT;

  // 2. Trilingual Translation Parity & HTML data-i18n Coverage
  await testGroup("2. Trilingual Translation Parity (KU/AR/EN + HTML data-i18n)", () => {
    const kuKeys = Object.keys(TRANSLATIONS.ku);
    const arKeys = Object.keys(TRANSLATIONS.ar);
    const enKeys = Object.keys(TRANSLATIONS.en);

    assert.strictEqual(kuKeys.filter((k) => !(k in TRANSLATIONS.ar)).length, 0, "Missing KU keys in AR: " + kuKeys.filter((k) => !(k in TRANSLATIONS.ar)).join(", "));
    assert.strictEqual(kuKeys.filter((k) => !(k in TRANSLATIONS.en)).length, 0, "Missing KU keys in EN: " + kuKeys.filter((k) => !(k in TRANSLATIONS.en)).join(", "));
    assert.strictEqual(arKeys.filter((k) => !(k in TRANSLATIONS.ku)).length, 0, "Missing AR keys in KU");
    assert.strictEqual(enKeys.filter((k) => !(k in TRANSLATIONS.ku)).length, 0, "Missing EN keys in KU");

    assert.strictEqual(Array.from(DEFAULT_CABINS).filter((c) => !(c.id in CABINS_AR)).length, 0, "Missing cabins in CABINS_AR");
    assert.strictEqual(Array.from(DEFAULT_CABINS).filter((c) => !(c.id in CABINS_EN)).length, 0, "Missing cabins in CABINS_EN");
    assert.strictEqual(Array.from(REGIONS).filter((r) => !(r in REGION_NAMES_AR)).length, 0, "Missing regions in REGION_NAMES_AR");
    assert.strictEqual(Array.from(REGIONS).filter((r) => !(r in REGION_NAMES_EN)).length, 0, "Missing regions in REGION_NAMES_EN");
    assert.strictEqual(Array.from(AMENITY_TAGS).filter((a) => !(a in AMENITY_TAGS_AR)).length, 0, "Missing amenities in AMENITY_TAGS_AR");
    assert.strictEqual(Array.from(AMENITY_TAGS).filter((a) => !(a in AMENITY_TAGS_EN)).length, 0, "Missing amenities in AMENITY_TAGS_EN");

    const html = readRel("index.html");
    const attrRegex = /data-i18n(?:-placeholder|-title)?="([^"]+)"/g;
    const htmlKeys = new Set();
    let m;
    while ((m = attrRegex.exec(html)) !== null) htmlKeys.add(m[1]);
    for (const langCode of ["ku", "ar", "en"]) {
      const missing = [...htmlKeys].filter((k) => !(k in TRANSLATIONS[langCode]));
      assert.strictEqual(missing.length, 0, `HTML data-i18n missing in ${langCode.toUpperCase()}: ${missing.join(", ")}`);
    }
  });

  // 3. Cabin Catalog & Kurdistan GPS Audit
  await testGroup("3. Cabin Catalog & Kurdistan Coordinates Audit", () => {
    assert.ok(DEFAULT_CABINS.length >= 8, `Expected >= 8 cabins, got ${DEFAULT_CABINS.length}`);
    const ids = new Set();
    for (const c of DEFAULT_CABINS) {
      assert.ok(!ids.has(c.id), `Duplicate cabin id: ${c.id}`);
      ids.add(c.id);
      assert.ok(Number(c.price) > 0, `Invalid price for ${c.id}`);
      assert.ok(Number(c.capacity) > 0, `Invalid capacity for ${c.id}`);
      const parts = String(c.coordinates || "").split(",").map((x) => Number(x.trim()));
      assert.strictEqual(parts.length, 2, `Bad coordinates for ${c.id}: ${c.coordinates}`);
      const [lat, lng] = parts;
      assert.ok(lat >= 34 && lat <= 38 && lng >= 42 && lng <= 47, `Coordinates out of Kurdistan bounds for ${c.id}: ${lat},${lng}`);
    }
  });

  // 4. Smart KurdBot v3 Trilingual NLU, Fuzzy Matching, Comparison & Cost Split Tests
  await testGroup("4. Smart KurdBot v3 Trilingual NLU & Intelligence Tests", async () => {
    const botCtx = {
      window: {},
      document: { getElementById: () => null, querySelectorAll: () => [] },
      localStorage: { getItem: () => "[]", setItem: () => {} },
      sessionStorage: { getItem: () => "[]", setItem: () => {}, removeItem: () => {} },
      currentLang: "ku",
      appState: { cabins: DEFAULT_CABINS, bookings: [], studentSettings: { fastPayNumber: "07708425532" } },
      getRegionTranslated: (r) => REGION_NAMES_EN[r] || r,
      getCabinTranslated: (c) => ({ ...c, ...(CABINS_EN[c.id] || {}) }),
      setTimeout,
      console
    };
    botCtx.window = botCtx;
    vm.createContext(botCtx);
    vm.runInContext(readRel("js/bot.js"), botCtx);
    const engine = botCtx.window.KurdBotEngine;
    assert.ok(engine, "KurdBotEngine not exposed");

    // Kurdish multi-constraint with Kurdish digits
    const kuEnt = engine.extractBotEntities("کەپرێکم دەوێت لە دووکان بۆ ١٠ کەس لە ژێر ٥٠ هەزار");
    assert.strictEqual(kuEnt.region, "دووکان");
    assert.strictEqual(kuEnt.guests, 10);
    assert.strictEqual(kuEnt.maxPrice, 50000);
    assert.ok(engine.matchCabinsWithConstraints(DEFAULT_CABINS, kuEnt).exact.some((c) => c.id === "kc-1"));

    // Arabic multi-constraint
    const arEnt = engine.extractBotEntities("أريد كابينة عائلية في كونه ماسي تحت 40 الف");
    assert.strictEqual(arEnt.region, "کونە ماسی");
    assert.strictEqual(arEnt.maxPrice, 40000);
    assert.ok(engine.matchCabinsWithConstraints(DEFAULT_CABINS, arEnt).exact.some((c) => c.id === "kc-2"));

    // English multi-constraint + auto language detection
    const enEnt = engine.extractBotEntities("Best waterfall cabin in Bekhal for 10 guests under 65k");
    assert.strictEqual(enEnt.detectedLang, "en");
    assert.strictEqual(enEnt.region, "بێخاڵ");
    assert.strictEqual(enEnt.guests, 10);
    assert.strictEqual(enEnt.maxPrice, 65000);
    assert.ok(engine.matchCabinsWithConstraints(DEFAULT_CABINS, enEnt).exact.some((c) => c.id === "kc-3"));

    // Fuzzy typo tolerance ("bekal" -> بێخاڵ, "dokn" -> دووکان)
    assert.ok(engine.findFuzzyRegions("bekal").includes("بێخاڵ"), "Expected fuzzy match bekal -> بێخاڵ");
    assert.ok(engine.findFuzzyRegions("dukan").includes("دووکان"), "Expected fuzzy match dukan -> دووکان");

    // Side-by-side comparison reply
    const cmpHtml = await engine.generateBotResponse("compare Dukan and Bekhal");
    assert.ok(cmpHtml.includes("kurdbot-compare-card"), "Expected comparison card HTML");
    assert.ok(cmpHtml.includes("Dukan") && cmpHtml.includes("Bekhal"), "Expected both region names in comparison");

    // Per-person cost split calculator
    const splitHtml = await engine.generateBotResponse("how much per person for 10 guests");
    assert.ok(splitHtml.includes("per person") && splitHtml.includes("IQD"), "Expected English per-person cost calculation");

    // Double-booking awareness + receipt ID
    botCtx.appState.bookings.push({ cabinId: "kc-1", bookingDate: "2026-07-15" });
    const dateEnt = engine.extractBotEntities("دووکان بۆ 2026-07-15");
    assert.ok(!engine.matchCabinsWithConstraints(DEFAULT_CABINS, dateEnt).exact.some((c) => c.id === "kc-1"));
    assert.strictEqual(engine.extractBotEntities("دۆخی پسوولەی KC-RES-101 چییە؟").receiptId, "KC-RES-101");
  });

  // 5. Double-Booking, Security & API Audit
  await testGroup("5. Double-Booking, Security & API Contract Audit", () => {
    const mysql = readRel("database/kurdcabin_mysql.sql");
    assert.ok(mysql.includes("uq_bookings_cabin_date") && mysql.includes("bot_inquiries") && mysql.includes("error_logs"));

    const mssql = readRel("server/schema.sql");
    assert.ok(mssql.includes("UQ_Bookings_CabinDate") && mssql.includes("BotInquiries") && mssql.includes("ErrorLogs"));

    const phpApi = readRel("api/index.php");
    for (const token of ["beginTransaction", "FOR UPDATE", "409", "/bot/ai", "/telemetry/error", "/admin/backup", "/auth/otp/send", "English"]) {
      assert.ok(phpApi.includes(token), `Missing ${token} in api/index.php`);
    }

    assert.ok(readRel("api/config.php").includes("GEMINI_API_KEY"));
    assert.ok(fs.existsSync(path.join(ROOT, "api/whatsapp-webhook.php")));
    assert.ok(readRel("server/routes/admin.js").includes('"/backup"'));
    assert.ok(readRel("server/server.js").includes('"/api/telemetry/error"'));
  });

  // 6. PWA, Mobile App Install, Robot Avatar & Packaging Audit
  await testGroup("6. PWA, Mobile App Install & Robot Avatar Audit", () => {
    const botBuf = fs.readFileSync(path.join(ROOT, "icons/kurdbot-avatar.jpg"));
    assert.ok(botBuf.length > 10000 && botBuf[0] === 0xff && botBuf[1] === 0xd8 && botBuf[2] === 0xff);

    const html = readRel("index.html");
    for (const token of [
      'src="icons/kurdbot-avatar.jpg"',
      'id="pwa-install-guide-modal"',
      'id="language-modal"',
      'id="lang-btn-en"',
      'id="kurdbot-voice-btn"',
      'id="pwa-install-status-badge"'
    ]) {
      assert.ok(html.includes(token), `Missing ${token} in index.html`);
    }

    const manifest = JSON.parse(readRel("manifest.json"));
    assert.strictEqual(manifest.prefer_related_applications, false, "Expected prefer_related_applications: false");

    const swCode = readRel("sw.js");
    assert.ok(swCode.includes('"kurd-cabin-v26"'), "Expected CACHE_NAME kurd-cabin-v26 in sw.js");
    assert.ok(swCode.includes('"/js/media-cdn.js"'), "Expected /js/media-cdn.js in sw.js precache");
    const arrMatch = swCode.match(/const APP_SHELL_URLS = \[([\s\S]*?)\];/);
    assert.ok(arrMatch);
    for (const u of [...arrMatch[1].matchAll(/"([^"]+)"/g)].map((m) => m[1])) {
      if (u === "/") continue;
      assert.ok(fs.existsSync(path.join(ROOT, u.replace(/^\//, ""))), `SW precache missing: ${u}`);
    }

    assert.ok(readRel(".htaccess").includes("assetlinks.json"), "Expected assetlinks.json allow rule in .htaccess");
    for (const jsonRel of ["capacitor.config.json", "twa-manifest.json", ".well-known/assetlinks.json"]) {
      JSON.parse(readRel(jsonRel));
    }
  });

  // 7. Phone Unification (07708425532 Only), Payments, OTP, Media CDN & APK Audit
  await testGroup("7. Official Phone Unification, Payments, OTP, Media CDN & APK Audit", () => {
    const ALLOWED_DIGITS = new Set(["07708425532", "9647708425532", "009647708425532"]);
    const SCAN_EXTS = new Set([".html", ".js", ".php", ".sql", ".md"]);
    const SKIP_DIRS = new Set(["node_modules", ".git", "uploads", "dist-apk"]);
    const phoneRegex = /(?<!\d)(?:(?:\+?964|00964)[\s\-]?7[3-9]\d[\s\-]?\d{3}[\s\-]?\d{4}|07[3-9]\d[\s\-]?\d{3}[\s\-]?\d{4})(?!\d)/g;

    const offenders = [];
    function walk(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          if (SKIP_DIRS.has(entry.name)) continue;
          walk(path.join(dir, entry.name));
          continue;
        }
        const full = path.join(dir, entry.name);
        const rel = path.relative(ROOT, full).replace(/\\/g, "/");
        if (rel === "tests/run-tests.js") continue;
        if (!SCAN_EXTS.has(path.extname(entry.name).toLowerCase())) continue;

        const lines = fs.readFileSync(full, "utf8").split(/\r?\n/);
        lines.forEach((line, idx) => {
          if (line.includes("images.unsplash.com")) return;
          const matches = line.match(phoneRegex);
          if (!matches) return;
          for (const raw of matches) {
            const digits = raw.replace(/\D+/g, "");
            if (!ALLOWED_DIGITS.has(digits)) {
              offenders.push(`${rel}:${idx + 1} -> ${raw}`);
            }
          }
        });
      }
    }
    walk(ROOT);
    assert.strictEqual(
      offenders.length,
      0,
      `Found stray Iraqi phone number(s) other than 07708425532:\n         ${offenders.join("\n         ")}`
    );

    // Commercial payment gateways & webhook layer
    assert.ok(fs.existsSync(path.join(ROOT, "api/payments.php")), "Missing api/payments.php");
    assert.ok(fs.existsSync(path.join(ROOT, "server/routes/payments.js")), "Missing server/routes/payments.js");
    assert.ok(readRel("database/kurdcabin_mysql.sql").includes("payment_transactions"), "Missing payment_transactions in MySQL schema");
    assert.ok(readRel("server/schema.sql").includes("PaymentTransactions"), "Missing PaymentTransactions in SQL Server schema");
    assert.ok(readRel("api/index.php").includes("/payments/webhook"), "Missing /payments/webhook route in api/index.php");

    // OTP UI & admin settings
    const html = readRel("index.html");
    for (const token of ['id="booking-otp-panel"', 'id="booking-otp-send-btn"', 'id="setting-require-otp"', 'id="setting-apk-url"', 'js/media-cdn.js']) {
      assert.ok(html.includes(token), `Missing ${token} in index.html`);
    }

    // Media CDN optimization
    const mediaCtx = { window: {}, document: { addEventListener: () => {} }, URL, console };
    vm.createContext(mediaCtx);
    vm.runInContext(readRel("js/media-cdn.js"), mediaCtx);
    assert.ok(mediaCtx.window.KurdCabinMedia, "KurdCabinMedia not exposed");
    const opt = mediaCtx.window.KurdCabinMedia.optimizeUrl("https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800", 600, 75);
    assert.ok(opt.includes("fm=webp") && opt.includes("w=600"), `Unexpected optimized URL: ${opt}`);

    // APK distribution & compression headers
    for (const rel of [
      "mobile-apk/package.json",
      "mobile-apk/build-apk.ps1",
      ".github/workflows/build-apk.yml",
      "downloads/.htaccess",
      "downloads/README.txt",
      "docs/PRODUCTION_PLAYBOOK.md"
    ]) {
      assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing file: ${rel}`);
    }
    JSON.parse(readRel("mobile-apk/package.json"));
    const htaccess = readRel(".htaccess");
    assert.ok(htaccess.includes("mod_deflate"), "Missing mod_deflate in .htaccess");
    assert.ok(htaccess.includes("application/vnd.android.package-archive"), "Missing APK MIME type in .htaccess");
  });

  console.log("==================================================");
  console.log(`  Result: ${passed} passed, ${failed} failed`);
  console.log("==================================================");
  process.exit(failed > 0 ? 1 : 0);
})();
