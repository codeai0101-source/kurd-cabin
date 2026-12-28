// ============================================================
// Kurd Cabin - Ultra-Smart Trilingual Concierge (KurdBot v3)
// Auto KU/AR/EN Detection + Fuzzy Typo Matching + Comparison
// + Per-Person Cost Split + Contextual Follow-Up Q&A + Proximity
// + Packing List + Voice Input + Guided Wizard + Gemini AI Proxy
// + WhatsApp Escalation + Admin Bot Inbox + Legal Policies Modal
// ============================================================

(function () {
  const BOT_STORAGE_KEY = "kurd_cabin_bot_inquiries";
  const BOT_SESSION_CHAT_KEY = "kurd_cabin_bot_chat_session";
  const BOT_AVATAR_URL = "icons/kurdbot-avatar.jpg";

  let botInitialized = false;
  let botContext = createEmptyContext();
  let wizardState = { step: 0, regionGroup: "all" };
  let activeRecognition = null;

  function createEmptyContext() {
    return {
      lastRegion: null,
      lastGovernorate: null,
      lastGuests: null,
      lastMaxPrice: null,
      lastDate: null,
      lastTags: [],
      lastSort: null,
      lastCabins: [],
      history: []
    };
  }

  function lang() {
    if (typeof currentLang === "undefined") return "ku";
    if (currentLang === "ar") return "ar";
    if (currentLang === "en") return "en";
    return "ku";
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function tr(l, ku, ar, en) {
    if (l === "en") return en;
    if (l === "ar") return ar;
    return ku;
  }

  // ==================== ١. نۆرماڵکردن و ناسینەوەی زمان ====================
  function normalizeBotText(input) {
    return String(input || "")
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .toLowerCase()
      .replace(/ك/g, "ک")
      .replace(/[يى]/g, "ی")
      .replace(/[أإآ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ڕ/g, "ر")
      .replace(/ڵ/g, "ل")
      .replace(/ڤ/g, "ف")
      .replace(/\s+/g, " ")
      .trim();
  }

  function detectMessageLang(rawText) {
    const raw = String(rawText || "");
    const hasLatin = /[a-zA-Z]{3,}/.test(raw);
    const hasArabicScript = /[\u0600-\u06FF]/.test(raw);
    if (hasLatin && !hasArabicScript) return "en";
    if (/[ێۆڵڕگچپژڤ]/.test(raw)) return "ku";
    const norm = normalizeBotText(raw);
    if (/(ارید|کم |کیف|این|شخص|اشخاص|افراد|عائل|قارن|ارخص|رخیص|احجز|حجوزات|کابین|الکابین|عربون|موقف|کهرباء|سباح|شواء|غدا|الجمعه|دینار|الف)/.test(norm)) {
      return "ar";
    }
    return lang();
  }

  function levenshtein(a, b) {
    const m = a.length;
    const n = b.length;
    if (!m) return n;
    if (!n) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[m][n];
  }

  function toISODate(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getUpcomingDayISO(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return toISODate(d);
  }

  function getNextFridayISO() {
    const d = new Date();
    const day = d.getDay();
    const diff = day === 5 ? 7 : (5 - day + 7) % 7;
    d.setDate(d.getDate() + diff);
    return toISODate(d);
  }

  // ==================== ٢. دەرهێنانی زانیاری بە پشتگیری هەڵەی ڕێنووسی (Fuzzy NLU) ====================
  const REGION_RULES = [
    { key: "دووکان", words: ["دووکان", "دوکان", "dukan", "dokan"] },
    { key: "کونە ماسی", words: ["کونە ماسی", "کونه ماسی", "کونهماسی", "کۆنهماس", "کونه ماس", "kunamasi", "kuna masi", "konamasi"] },
    { key: "بێخاڵ", words: ["بێخال", "بیخال", "bekhal", "bekal", "bexal"] },
    { key: "هەورامان", words: ["هەورامان", "هورامان", "hawraman", "horaman", "avroman"] },
    { key: "بیارە", words: ["بیارە", "بیاره", "byara", "biara", "bayara"] },
    { key: "گەلی عەلی بەگ", words: ["گەلی", "گلی", "عەلی بەگ", "علی بگ", "علی بک", "gali ali beg", "ali beg", "gali"] },
    { key: "ڕواندز", words: ["ڕواندز", "رواندز", "rawanduz", "rowanduz", "rawandoz"] },
    { key: "چنارۆک", words: ["چنارۆک", "چناروک", "chinarok", "chanarok"] },
    { key: "ئەحمەد ئاوا", words: ["ئەحمەد ئاوا", "احمد اوا", "احمد ئاوا", "ahmedawa", "ahmad awa", "ahmadawa"] }
  ];

  const GOV_RULES = [
    { key: "سلێمانی", words: ["سلێمانی", "سلیمانی", "سلیمانیه", "sulaymaniyah", "slemani", "suli"] },
    { key: "هەولێر", words: ["هەولێر", "هولیر", "اربیل", "سۆران", "سوران", "erbil", "hawler", "soran"] },
    { key: "هەڵەبجە", words: ["هەڵەبجە", "هلبجه", "حلبجه", "halabja"] }
  ];

  function findFuzzyRegions(normText) {
    const found = [];
    // Pass 1: exact substring match (ordered by first position in text)
    const exactHits = [];
    for (const r of REGION_RULES) {
      let bestIdx = Infinity;
      for (const w of r.words) {
        const nw = normalizeBotText(w);
        const idx = normText.indexOf(nw);
        if (idx !== -1 && idx < bestIdx) bestIdx = idx;
      }
      if (bestIdx !== Infinity) exactHits.push({ key: r.key, idx: bestIdx });
    }
    exactHits.sort((a, b) => a.idx - b.idx);
    for (const h of exactHits) {
      if (!found.includes(h.key)) found.push(h.key);
    }
    if (found.length >= 2) return found.slice(0, 2);

    // Pass 2: fuzzy token match for typos (e.g., "dokn", "bekal", "hawramn")
    const stopWords = new Set(["from", "with", "that", "this", "what", "when", "have", "does", "want", "need", "best", "good", "near", "like", "kids", "area", "view", "lake", "cost", "each", "trip", "plan", "both", "than", "under", "over", "most", "more", "some", "your", "show", "find", "book", "days", "day"]);
    const tokens = normText.split(/[\s,?.!،؟;:/\\]+/).filter((t) => t.length >= 4 && !stopWords.has(t));
    for (const tok of tokens) {
      if (found.length >= 2) break;
      for (const r of REGION_RULES) {
        if (found.includes(r.key)) continue;
        const maxDist = tok.length >= 7 ? 2 : 1;
        const matched = r.words.some((w) => {
          const nw = normalizeBotText(w);
          if (nw.includes(" ") || Math.abs(nw.length - tok.length) > maxDist) return false;
          return levenshtein(tok, nw) <= maxDist;
        });
        if (matched) {
          found.push(r.key);
          break;
        }
      }
    }
    return found.slice(0, 2);
  }

  function extractBotEntities(rawText) {
    const q = normalizeBotText(rawText);
    const regionsFound = findFuzzyRegions(q);
    const entities = {
      normalized: q,
      detectedLang: detectMessageLang(rawText),
      regions: regionsFound,
      region: regionsFound[0] || null,
      governorate: null,
      guests: null,
      maxPrice: null,
      targetDate: null,
      tags: [],
      sort: null,
      receiptId: null,
      followupCheaper: false,
      followupBigger: false,
      isCompare: false,
      isCostSplit: false,
      hasFilterSignal: regionsFound.length > 0
    };

    const recMatch = String(rawText || "").match(/\b(KC-[A-Z0-9-]{2,16})\b/i);
    if (recMatch) entities.receiptId = recMatch[1].toUpperCase();

    if (!entities.region) {
      for (const g of GOV_RULES) {
        if (g.words.some((w) => q.includes(normalizeBotText(w)))) {
          entities.governorate = g.key;
          entities.hasFilterSignal = true;
          break;
        }
      }
    }

    // Compare intent
    if (regionsFound.length >= 2 || /(بەراورد|باشترە یان|فرق|قارن|ایهما افضل|compare|\bvs\b|versus|difference)/.test(q)) {
      entities.isCompare = true;
    }

    // Per-person split calculator intent
    if (/(هەر یەکە|هەر کەس|بۆ هەر کەس|چەندی بەردەکەوێت|لکل شخص|للشخص|تقسیم|حساب الفرد|per person|split|each person|per guest)/.test(q)) {
      entities.isCostSplit = true;
    }

    // Guest count
    const guestsMatch = q.match(/(\d{1,2})\s*(کەس|کس|کەسین|میوان|نفر|اشخاص|شخص|افراد|فرد|people|guests|persons|adults)/);
    if (guestsMatch) {
      const gVal = Number(guestsMatch[1]);
      if (gVal >= 1 && gVal <= 40) {
        entities.guests = gVal;
        entities.hasFilterSignal = true;
      }
    } else if (entities.isCostSplit) {
      const numOnly = q.match(/\b(\d{1,2})\b/);
      if (numOnly && Number(numOnly[1]) >= 2 && Number(numOnly[1]) <= 40) {
        entities.guests = Number(numOnly[1]);
      }
    }

    // Max budget (IQD) — supports "50k", "50 هەزار", "50 الف", "50000"
    const priceMatches = q.matchAll(/(?:ژێر|ژیر|کەمتر له|تا|به|اقل من|تحت|بحدود|حوالی|under|max|below|budget)?\s*(\d{2,6})\s*(هەزار|هزار|الف|الاف|دینار|د\.ع|iqd|k\b)?/g);
    const hasBudgetKeyword = /(ژێر|ژیر|کەمتر|تحت|اقل|بحدود|نرخ|سعر|بودج|ميزان|میزان|budget|under|max|below|cheap)/.test(q);
    for (const pm of priceMatches) {
      const rawNum = Number(pm[1]);
      const unit = (pm[2] || "").trim();
      const isGuestNum = entities.guests !== null && rawNum === entities.guests && !unit;
      if (isGuestNum) continue;
      if (unit === "k" || unit.includes("زار") || unit.includes("الف") || unit.includes("الاف")) {
        if (rawNum >= 10 && rawNum <= 500) {
          entities.maxPrice = rawNum * 1000;
          entities.hasFilterSignal = true;
          break;
        }
      } else if (rawNum >= 20000 && rawNum <= 500000) {
        entities.maxPrice = rawNum;
        entities.hasFilterSignal = true;
        break;
      } else if (!unit && hasBudgetKeyword && rawNum >= 20 && rawNum <= 250) {
        entities.maxPrice = rawNum * 1000;
        entities.hasFilterSignal = true;
        break;
      }
    }

    // Target Date
    const isoMatch = q.match(/(\d{4}-\d{2}-\d{2})/);
    if (isoMatch) {
      entities.targetDate = isoMatch[1];
      entities.hasFilterSignal = true;
    } else if (/(دووسپەی|دووسبەی|دوو سبەی|بعد غد|day after tomorrow)/.test(q)) {
      entities.targetDate = getUpcomingDayISO(2);
      entities.hasFilterSignal = true;
    } else if (/(سبەی|سبەینێ|سبەینی|غدا|بکره|tomorrow)/.test(q)) {
      entities.targetDate = getUpcomingDayISO(1);
      entities.hasFilterSignal = true;
    } else if (/(هەینی|جمع|جمعه|friday|weekend)/.test(q)) {
      entities.targetDate = getNextFridayISO();
      entities.hasFilterSignal = true;
    }

    // Tags / Amenities
    if (/(vip|فی ای پی|تایبەت|تایبت|فاخر|لوکس|luxury)/.test(q)) {
      entities.tags.push("vip");
      entities.hasFilterSignal = true;
    }
    if (/(خێزان|خیزان|مندال|منداڵ|عائل|اطفال|family|kids|children)/.test(q)) {
      entities.tags.push("family");
      entities.hasFilterSignal = true;
    }
    if (/(مەلە|مله|سباح|swim)/.test(q)) {
      entities.tags.push("swim");
      entities.hasFilterSignal = true;
    }
    if (/(مەنقەل|مەنقەڵ|منقل|شواء|bbq|grill|کەباب|کباب)/.test(q)) {
      entities.tags.push("bbq");
      entities.hasFilterSignal = true;
    }
    if (/(تافگه|تاڤگە|شلال|waterfall)/.test(q)) {
      entities.tags.push("waterfall");
      entities.hasFilterSignal = true;
    }
    if (/(کانی|عین|spring)/.test(q)) {
      entities.tags.push("spring");
      entities.hasFilterSignal = true;
    }
    if (/(کارەبا|کاربا|کهرباء|220|electric|power)/.test(q)) {
      entities.tags.push("electricity");
      entities.hasFilterSignal = true;
    }
    if (/(پارکینگ|موقف|سەیارە|سیاره|parking|car)/.test(q)) {
      entities.tags.push("parking");
      entities.hasFilterSignal = true;
    }
    if (/(دەستشۆر|دستشور|ئاودەست|حمام|مغاسل|wc|restroom|toilet|bathroom)/.test(q)) {
      entities.tags.push("wc");
      entities.hasFilterSignal = true;
    }

    // Sort & follow-ups
    if (/(هەرزانتر|ارخص|ارخصلی|cheaper)/.test(q)) {
      entities.followupCheaper = true;
      entities.sort = "cheap";
      entities.hasFilterSignal = true;
    } else if (/(هەرزان|ئابووری|رخیص|اقتصادی|budget|cheap|affordable)/.test(q)) {
      entities.sort = "cheap";
      entities.hasFilterSignal = true;
    }
    if (/(گەورەتر|گورتر|اکبر|bigger|larger)/.test(q)) {
      entities.followupBigger = true;
      entities.hasFilterSignal = true;
    }
    if (/(باشترین|نایابترین|افضل|اعلى تقییم|احسن|best|top)/.test(q)) {
      entities.sort = "topRated";
      entities.hasFilterSignal = true;
    }

    return entities;
  }

  function isCabinBookedForDate(cabinId, dateStr) {
    if (!cabinId || !dateStr) return false;
    if (typeof window !== "undefined" && typeof window.isCabinDateBookedLocally === "function") {
      return window.isCabinDateBookedLocally(cabinId, dateStr);
    }
    const bookings = (typeof appState !== "undefined" && appState.bookings) || [];
    return bookings.some((b) => b && b.cabinId === cabinId && b.bookingDate === dateStr);
  }

  function cabinMatchesTag(cabin, tag) {
    const amenities = (cabin.amenities || []).join(" ");
    const text = normalizeBotText(`${cabin.name || ""} ${cabin.waterFeature || ""} ${cabin.description || ""} ${amenities}`);
    switch (tag) {
      case "vip": return Boolean(cabin.isVip);
      case "family":
        return text.includes("مندال") || text.includes("خیزان") || text.includes("kids") || text.includes("family") || cabin.region === "کونە ماسی" || cabin.region === "بیارە";
      case "swim":
        return text.includes("مله") || text.includes("قول") || text.includes("swim");
      case "bbq":
        return text.includes("منقل") || text.includes("کباب") || text.includes("مەنقەل") || text.includes("bbq");
      case "waterfall":
        return text.includes("تافگه") || text.includes("waterfall") || cabin.region === "بێخاڵ" || cabin.region === "ئەحمەد ئاوا";
      case "spring":
        return text.includes("کانی") || text.includes("spring") || cabin.region === "کونە ماسی";
      case "electricity":
        return text.includes("کاربا") || text.includes("220") || text.includes("کارەبا") || text.includes("electric");
      case "parking":
        return text.includes("پارکینگ") || text.includes("parking");
      case "wc":
        return text.includes("دستشور") || text.includes("ئاودەست") || text.includes("wc") || text.includes("restroom");
      default:
        return true;
    }
  }

  function matchCabinsWithConstraints(cabins, constraints) {
    const list = Array.isArray(cabins) ? cabins.filter((c) => c && c.status !== "inactive") : [];
    const strict = [];
    const scored = [];

    for (const c of list) {
      let score = Number(c.rating || 4.5) * 10 + (c.isVip ? 6 : 0);
      let passes = true;

      if (constraints.region) {
        if (c.region === constraints.region) score += 40;
        else passes = false;
      } else if (constraints.governorate) {
        if ((c.governorate || "").includes(constraints.governorate)) score += 25;
        else passes = false;
      }

      if (constraints.guests) {
        if (Number(c.capacity) >= constraints.guests) score += 18;
        else {
          passes = false;
          score -= Math.max(0, constraints.guests - Number(c.capacity)) * 5;
        }
      }

      if (constraints.maxPrice) {
        if (Number(c.price) <= constraints.maxPrice) score += 18;
        else {
          passes = false;
          score -= Math.round((Number(c.price) - constraints.maxPrice) / 5000) * 6;
        }
      }

      if (constraints.targetDate) {
        if (isCabinBookedForDate(c.id, constraints.targetDate)) {
          passes = false;
          score -= 50;
        } else {
          score += 10;
        }
      }

      if (constraints.tags && constraints.tags.length > 0) {
        for (const tag of constraints.tags) {
          if (cabinMatchesTag(c, tag)) score += 15;
          else passes = false;
        }
      }

      scored.push({ cabin: c, score });
      if (passes) strict.push({ cabin: c, score });
    }

    const sortFn = (a, b) => {
      if (constraints.sort === "cheap") return Number(a.cabin.price) - Number(b.cabin.price);
      if (constraints.sort === "topRated") return Number(b.cabin.rating || 0) - Number(a.cabin.rating || 0);
      return b.score - a.score;
    };

    strict.sort(sortFn);
    scored.sort(sortFn);

    return {
      exact: strict.map((x) => x.cabin),
      fallback: scored.map((x) => x.cabin).slice(0, 2)
    };
  }

  // ==================== ٣. بەراوردکردنی ناوچەکان و حیسابکردنی تێچوو ====================
  function regLabel(regKey) {
    return typeof getRegionTranslated === "function" ? getRegionTranslated(regKey) : regKey;
  }

  function buildComparisonReply(regA, regB, cabins, l) {
    const unit = l === "en" ? "IQD" : "د.ع";
    const defaults = (typeof REGION_WEATHER_DEFAULTS !== "undefined" && REGION_WEATHER_DEFAULTS) || {};
    const statsFor = (regKey) => {
      const list = (cabins || []).filter((c) => c.region === regKey);
      const prices = list.map((c) => Number(c.price || 0)).filter((p) => p > 0);
      const minP = prices.length ? Math.min(...prices) : 0;
      const maxP = prices.length ? Math.max(...prices) : 0;
      const top = [...list].sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0))[0] || null;
      const w = defaults[regKey] || { temp: 22, icon: "☀️" };
      const topName = top ? (typeof getCabinTranslated === "function" ? getCabinTranslated(top).name : top.name) : "—";
      const priceText = prices.length
        ? (minP === maxP ? `${minP.toLocaleString()} ${unit}` : `${minP.toLocaleString()}–${maxP.toLocaleString()} ${unit}`)
        : "—";
      return { name: regLabel(regKey), count: list.length, priceText, w, top, topName };
    };

    const a = statsFor(regA);
    const b = statsFor(regB);
    if (a.top || b.top) {
      botContext.lastCabins = [a.top, b.top].filter(Boolean);
    }
    const header = tr(
      l,
      `⚖️ بەراوردی نێوان <strong>${esc(a.name)}</strong> و <strong>${esc(b.name)}</strong>:`,
      `⚖️ مقارنة سريعة بين <strong>${esc(a.name)}</strong> و <strong>${esc(b.name)}</strong>:`,
      `⚖️ Quick comparison: <strong>${esc(a.name)}</strong> vs <strong>${esc(b.name)}</strong>:`
    );
    const bookTxt = tr(l, "حجزکردن", "احجز", "Book");
    const colHtml = (s) => `
      <div class="kurdbot-compare-col">
        <strong>📍 ${esc(s.name)}</strong>
        <div>${s.w.icon} ${s.w.temp}°C</div>
        <div>💵 ${esc(s.priceText)}</div>
        <div>⭐ ${s.top ? s.top.rating : "4.8"} • ${esc(s.topName.slice(0, 26))}</div>
        ${s.top ? `<button type="button" onclick="openBookingModalWithDate('${esc(s.top.id)}', '')">${bookTxt}</button>` : ""}
      </div>
    `;
    return `<div>${header}</div><div class="kurdbot-compare-card">${colHtml(a)}${colHtml(b)}</div>`;
  }

  function buildCostSplitReply(guests, cabin, l) {
    const unit = l === "en" ? "IQD" : "د.ع";
    const c = cabin ? (typeof getCabinTranslated === "function" ? getCabinTranslated(cabin) : cabin) : null;
    const total = c ? Number(c.price || 45000) : 45000;
    const g = Math.max(2, Number(guests || 6));
    const deposit = 5000;
    const remainder = Math.max(0, total - deposit);
    const perPerson = Math.ceil(total / g / 250) * 250;
    const cabinTitle = c ? esc(c.name) : tr(l, "کەپرێکی مامناوەند", "كابينة متوسطة", "an average cabin");

    return tr(
      l,
      `🧮 <strong>حیسابکردنی تێچوو بۆ ${g} کەس (${cabinTitle}):</strong><br>• کۆی نرخ: <strong>${total.toLocaleString()} ${unit}</strong><br>• پێشەکی دڵنیایی: ${deposit.toLocaleString()} ${unit} (ماوە بۆ خاوەن کەپر: ${remainder.toLocaleString()} ${unit})<br>• <strong>بۆ هەر کەسێک نزیکەی: ${perPerson.toLocaleString()} ${unit}</strong> 🌿`,
      `🧮 <strong>حساب التكلفة لـ ${g} أشخاص (${cabinTitle}):</strong><br>• السعر الإجمالي: <strong>${total.toLocaleString()} ${unit}</strong><br>• العربون المسبق: ${deposit.toLocaleString()} ${unit} (المتبقي عند الوصول: ${remainder.toLocaleString()} ${unit})<br>• <strong>نصيب كل شخص تقريباً: ${perPerson.toLocaleString()} ${unit}</strong> 🌿`,
      `🧮 <strong>Cost split for ${g} guests (${cabinTitle}):</strong><br>• Total rate: <strong>${total.toLocaleString()} ${unit}</strong><br>• Deposit: ${deposit.toLocaleString()} ${unit} (pay on arrival: ${remainder.toLocaleString()} ${unit})<br>• <strong>Approx. per person: ${perPerson.toLocaleString()} ${unit}</strong> 🌿`
    );
  }

  // ==================== ٤. هەڵگرتن و ڕووکاری پەیامەکان ====================
  function getAdminWhatsAppDigits() {
    const raw =
      (typeof appState !== "undefined" && appState.studentSettings && appState.studentSettings.fastPayNumber) ||
      "07708425532";
    const digits = String(raw).replace(/\D+/g, "");
    if (digits.startsWith("964")) return digits;
    if (digits.startsWith("0")) return "964" + digits.slice(1);
    return digits || "9647708425532";
  }

  function loadInquiriesLocal() {
    try {
      const arr = JSON.parse(localStorage.getItem(BOT_STORAGE_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveInquiriesLocal(list) {
    try {
      localStorage.setItem(BOT_STORAGE_KEY, JSON.stringify(list.slice(0, 100)));
    } catch (_) {}
  }

  function loadChatSession() {
    try {
      const arr = JSON.parse(sessionStorage.getItem(BOT_SESSION_CHAT_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveChatSessionEntry(role, html) {
    try {
      const list = loadChatSession();
      list.push({ role, html });
      sessionStorage.setItem(BOT_SESSION_CHAT_KEY, JSON.stringify(list.slice(-24)));
    } catch (_) {}
  }

  function renderChatBubbleElement(html, role) {
    const box = document.getElementById("kurdbot-messages");
    if (!box) return;
    if (role === "bot") {
      const row = document.createElement("div");
      row.className = "kurdbot-msg-row";
      row.innerHTML = `<img src="${BOT_AVATAR_URL}" alt="KurdBot" class="kurdbot-msg-mini-avatar"><div class="kurdbot-msg kurdbot-msg-bot">${html}</div>`;
      box.appendChild(row);
    } else {
      const div = document.createElement("div");
      div.className = "kurdbot-msg kurdbot-msg-user";
      div.innerHTML = html;
      box.appendChild(div);
    }
    box.scrollTop = box.scrollHeight;
  }

  function appendBotMessage(html, role = "bot", persist = true) {
    renderChatBubbleElement(html, role);
    if (persist) saveChatSessionEntry(role, html);
  }

  function showTypingIndicator() {
    const box = document.getElementById("kurdbot-messages");
    if (!box) return;
    removeTypingIndicator();
    const row = document.createElement("div");
    row.id = "kurdbot-typing-row";
    row.className = "kurdbot-msg-row";
    row.innerHTML = `<img src="${BOT_AVATAR_URL}" alt="KurdBot" class="kurdbot-msg-mini-avatar"><div class="kurdbot-msg kurdbot-msg-bot kurdbot-typing"><span></span><span></span><span></span></div>`;
    box.appendChild(row);
    box.scrollTop = box.scrollHeight;
  }

  function removeTypingIndicator() {
    document.getElementById("kurdbot-typing-row")?.remove();
  }

  function openBookingModalWithDate(cabinId, targetDate) {
    window.toggleKurdBot();
    if (typeof window.openBookingModal === "function") {
      window.openBookingModal(cabinId);
    }
    if (targetDate) {
      setTimeout(() => {
        const dateEl = document.getElementById("booking-date");
        if (dateEl) {
          dateEl.value = targetDate;
          if (typeof window.checkSelectedBookingDate === "function") {
            window.checkSelectedBookingDate();
          }
        }
      }, 90);
    }
  }
  window.openBookingModalWithDate = openBookingModalWithDate;

  function renderMiniCabins(cabins, targetDate = null, l = lang()) {
    const unit = l === "en" ? "IQD" : "د.ع";
    return cabins
      .slice(0, 3)
      .map((raw) => {
        const c = typeof getCabinTranslated === "function" ? getCabinTranslated(raw) : raw;
        const reg = regLabel(c.region);
        const bookLabel = tr(l, "حجزکردن", "احجز الآن", "Book Now");
        const detLabel = tr(l, "وردەکاری", "التفاصيل", "Details");
        const dateArg = targetDate ? `'${esc(targetDate)}'` : "''";
        const availBadge = targetDate
          ? `<span class="kurdbot-avail-tag">${tr(l, `✅ بەردەستە ${esc(targetDate)}`, `✅ متاح ${esc(targetDate)}`, `✅ Available ${esc(targetDate)}`)}</span>`
          : "";
        return `
          <div class="kurdbot-cabin-mini">
            <img src="${esc(c.image)}" alt="${esc(c.name)}">
            <div class="kbm-info">
              <strong>${esc(c.name)}</strong>
              <span>📍 ${esc(reg)} • 👥 ${Number(c.capacity || 8)} • ${Number(c.price).toLocaleString()} ${unit}</span>
              ${availBadge}
              <div class="kbm-actions">
                <button type="button" onclick="openBookingModalWithDate('${esc(c.id)}', ${dateArg})">${bookLabel}</button>
                <button type="button" class="alt" onclick="toggleKurdBot(); openDetailsModal('${esc(c.id)}')">${detLabel}</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderFollowupChips(l) {
    return `
      <div class="kurdbot-followup-chips">
        <button type="button" onclick="sendKurdBotText('${esc(tr(l, "هەرزانتر", "أرخص", "cheaper"))}')">${tr(l, "💰 هەرزانتر", "💰 أرخص", "💰 Cheaper")}</button>
        <button type="button" onclick="sendKurdBotText('${esc(tr(l, "بۆ ٨ کەس هەر یەکە چەندی بەردەکەوێت؟", "كم التكلفة لكل شخص لـ 8 أشخاص؟", "how much per person for 8 guests"))}')">${tr(l, "🧮 دابەشکردن", "🧮 تقسيم السعر", "🧮 Split cost")}</button>
        <button type="button" onclick="sendKurdBotText('${esc(tr(l, "چی لەگەڵ خۆمان بەرین؟", "ماذا نأخذ معنا؟", "what to bring"))}')">${tr(l, "🎒 پێداویستی", "🎒 قائمة التحضير", "🎒 Packing list")}</button>
      </div>
    `;
  }

  async function logAndEscalateInquiry(userText, botReplyText, l = lang()) {
    const tourist = typeof appState !== "undefined" && appState.currentTourist;
    const senderName = tourist ? tourist.name : tr(l, "گەشتیاری کورد کەپر", "زائر كورد كابن", "Kurd Cabin Visitor");
    const senderPhone = tourist ? tourist.phone : "";

    const entry = {
      id: "INQ-" + Date.now().toString(36).toUpperCase(),
      sender_name: senderName,
      sender_phone: senderPhone,
      channel: "web",
      message: userText,
      bot_reply: botReplyText,
      status: "new",
      created_at: new Date().toISOString()
    };

    const list = loadInquiriesLocal();
    list.unshift(entry);
    saveInquiriesLocal(list);

    if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable) {
      window.KurdCabinAPI.submitBotInquiry({
        senderName,
        senderPhone,
        channel: "web",
        message: userText,
        botReply: botReplyText
      }).catch(() => {});
    }

    if (typeof window.renderAdminBotInquiries === "function") {
      window.renderAdminBotInquiries();
    }

    const waPhone = getAdminWhatsAppDigits();
    const waText = tr(
      l,
      `سڵاو بەڕێوەبەری کورد کەپر، پرسیارێکم هەیە لە ڕێگەی بۆتەوە:\n"${userText}"`,
      `مرحباً إدارة كورد كابن، لدي استفسار عبر البوت:\n"${userText}"`,
      `Hello Kurd Cabin team, I have a question via KurdBot:\n"${userText}"`
    );
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(waText)}`;
  }

  function buildConstraintSummary(c, l) {
    const unit = l === "en" ? "IQD" : "د.ع";
    const parts = [];
    if (c.region) parts.push(`📍 ${regLabel(c.region)}`);
    else if (c.governorate) parts.push(`📍 ${c.governorate}`);
    if (c.guests) parts.push(`👥 ${c.guests}+`);
    if (c.maxPrice) parts.push(`💰 ≤ ${Number(c.maxPrice).toLocaleString()} ${unit}`);
    if (c.targetDate) parts.push(`📅 ${c.targetDate}`);
    if (c.tags && c.tags.includes("vip")) parts.push("👑 VIP");
    if (c.tags && c.tags.includes("family")) parts.push(tr(l, "👨‍👩‍👧 خێزانی", "👨‍👩‍👧 عائلي", "👨‍👩‍👧 Family"));
    if (c.tags && c.tags.includes("swim")) parts.push(tr(l, "🏊 مەلەکردن", "🏊 سباحة", "🏊 Swimming"));
    if (c.tags && c.tags.includes("bbq")) parts.push(tr(l, "🔥 مەنقەڵ", "🔥 شواء", "🔥 BBQ"));
    return parts.join(" • ");
  }

  function buildCatalogSummary() {
    const cabins = (typeof appState !== "undefined" && appState.cabins) || [];
    return cabins
      .slice(0, 12)
      .map((c) => `${c.id}: ${c.name} (${c.region}, ${c.price} IQD, cap ${c.capacity}, rating ${c.rating}${c.isVip ? ", VIP" : ""})`)
      .join("; ");
  }

  // ==================== ٥. مێشکی سەرەکی کوردبۆت v3 ====================
  async function generateBotResponse(rawText) {
    const cabins = (typeof appState !== "undefined" && appState.cabins) || [];
    const ent = extractBotEntities(rawText);
    const l = ent.detectedLang || lang();
    const q = ent.normalized;

    // 1. Explicit human agent / WhatsApp escalation
    const wantsHuman = /(بەریوبەر|بەڕێوەبەر|ئەدمین|مرۆف|مرۆڤ|قسە لەگەڵ|تکلم مع|خدمه العملاء|اداره|موظف|واتسئەپ|واتساب|whatsapp|agent|human|support)/.test(q) && !/(خاوەن کەپر|صاحب کابینه|owner)/.test(q);
    if (wantsHuman) {
      const reassure = tr(
        l,
        "نامەکەت گەیشت و بەڕێوەبەرەکەمان لێی ئاگادارکرایەوە! تکایە کەمێک چاوەڕوان بە، لە ماوەیەکی کورتدا وەڵامت دەدەینەوە. دەشتوانیت ڕاستەوخۆ لە واتسئەپ بنێریت:",
        "تم استلام رسالتك بنجاح وإشعار الإدارة بها! يرجى الانتظار قليلاً وسنرد عليك قريباً. يمكنك أيضاً مراسلتنا مباشرة عبر واتساب:",
        "We've received your message and notified our team! Please hold on for a brief reply, or message us directly on WhatsApp to speed things up:"
      );
      const waUrl = await logAndEscalateInquiry(rawText, reassure, l);
      const waBtnLabel = tr(l, "ناردن لە واتسئەپ ئێستا 💬", "إرسال عبر واتساب الآن 💬", "Send on WhatsApp Now 💬");
      return `<div>${reassure}</div><a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="kurdbot-wa-btn">${waBtnLabel}</a>`;
    }

    // 2. Side-by-side region comparison
    if (ent.isCompare && ent.regions.length >= 2) {
      return buildComparisonReply(ent.regions[0], ent.regions[1], cabins, l);
    }

    // 3. Per-person cost split calculator
    if (ent.isCostSplit) {
      const targetCabin =
        (ent.region ? cabins.find((c) => c.region === ent.region) : null) ||
        (botContext.lastCabins && botContext.lastCabins[0]) ||
        cabins[0];
      return buildCostSplitReply(ent.guests || botContext.lastGuests || 6, targetCabin, l);
    }

    // 4. Contextual follow-up Q&A about last recommended cabin
    if (
      botContext.lastCabins.length > 0 &&
      !ent.region &&
      !ent.maxPrice &&
      !ent.guests &&
      /(یاسا|قوانین|rules|هەیە؟|یوجد|does it have|has |پارکینگ|parking|کارەبا|کهرباء|electricity|power|مەنقەڵ|شواء|bbq|دەستشۆر|wc|restroom|لە کوێیە|أين|where is)/.test(q)
    ) {
      const rawC = botContext.lastCabins[0];
      const c = typeof getCabinTranslated === "function" ? getCabinTranslated(rawC) : rawC;
      if (/(یاسا|قوانین|rules)/.test(q)) {
        const rulesList = (c.rules || []).map((r) => `• ${esc(r)}`).join("<br>");
        return `<div><strong>📜 ${esc(c.name)}</strong><br>${rulesList || "—"}</div>`;
      }
      if (/(لە کوێیە|أين|where is)/.test(q)) {
        const locDesc = c.locationDescription || regLabel(c.region);
        return `<div>📍 <strong>${esc(c.name)}</strong>: ${esc(locDesc)}</div>
          <a href="${esc(c.locationUrl || "https://www.google.com/maps")}" target="_blank" rel="noopener noreferrer" class="kurdbot-inline-btn">Google Maps ↗</a>`;
      }
      const ams = (c.amenities || []).map((a) => (typeof getAmenityTranslated === "function" ? getAmenityTranslated(a) : a));
      return `<div><strong>✅ ${esc(c.name)}</strong> — ${tr(l, "ئاسانکارییەکان:", "المرافق المتوفرة:", "Amenities:")}<br>• ${ams.map(esc).join("<br>• ")}</div>`;
    }

    // 5. Greeting / Help
    if (/^(سلاو|سڵاو|مرحبا|هلا|سلام|اهلا|hello|hi|hey|good morning|good evening)\b/.test(q) && !ent.hasFilterSignal) {
      return tr(
        l,
        `<div>سڵاو! من <strong>کوردبۆت v3</strong> یاریدەدەری زیرەکتم 🌿<br>دەتوانیت بە کوردی، عەرەبی یان ئینگلیزی پرسیار بکەیت — نموونە: <em>«دووکان و بێخاڵ بەراورد بکە»</em> یان <em>«بۆ ١٠ کەس لە ژێر ٥٠ هەزار»</em>:</div>
         <div class="kurdbot-wizard-chips">
           <button type="button" onclick="startKurdBotWizard()">🧭 هەڵبژاردنی زیرەک</button>
           <button type="button" onclick="sendKurdBotQuick('compare')">⚖️ بەراورد</button>
           <button type="button" onclick="sendKurdBotQuick('mybookings')">🎫 حجزەکەم</button>
         </div>`,
        `<div>مرحباً! أنا <strong>كورد بوت v3</strong> مساعدك الذكي 🌿<br>تحدث معي بالكوردية أو العربية أو الإنجليزية — مثال: <em>«قارن بين دوكان وبيخال»</em> أو <em>«كابينة لـ 10 أشخاص تحت 50 ألف»</em>:</div>
         <div class="kurdbot-wizard-chips">
           <button type="button" onclick="startKurdBotWizard()">🧭 مساعد الاختيار</button>
           <button type="button" onclick="sendKurdBotQuick('compare')">⚖️ مقارنة</button>
           <button type="button" onclick="sendKurdBotQuick('mybookings')">🎫 حجزي</button>
         </div>`,
        `<div>Hi there! I'm <strong>KurdBot v3</strong>, your smart concierge 🌿<br>Ask in English, Kurdish, or Arabic — e.g. <em>"compare Dukan and Bekhal"</em> or <em>"cabin for 10 under 50k"</em>:</div>
         <div class="kurdbot-wizard-chips">
           <button type="button" onclick="startKurdBotWizard()">🧭 Smart Finder</button>
           <button type="button" onclick="sendKurdBotQuick('compare')">⚖️ Compare</button>
           <button type="button" onclick="sendKurdBotQuick('mybookings')">🎫 My Booking</button>
         </div>`
      );
    }

    // 6. Packing list / what to bring
    if (/(چی لەگەڵ خۆمان|پێداویستی|ماذا ناخذ|ماذا نأخذ|مستلزمات|what to bring|packing|checklist)/.test(q)) {
      return tr(
        l,
        `🎒 <strong>لیستی پێداویستییە گرنگەکان بۆ گەشتی کەپر:</strong><br>• هێلەکی مەلەوانی بۆ منداڵان<br>• جلوبەرگی زیادە و خاولی<br>• خەڵوز، کەباب/ماسی و چای دارین<br>• پاوەربانک، کرێمی خۆر و جاکێتێکی تەنک بۆ ئێواران<br>• ناسنامە و کۆدی پسوولەی حجزەکەت`,
        `🎒 <strong>قائمة التحضير المقترحة لرحلتك:</strong><br>• سترات نجاة للأطفال عند الماء<br>• ملابس إضافية ومناشف<br>• فحم شواء، لحم/سمك، وشاي<br>• شاحن متنقل، واقي شمس، وسترة خفيفة للمساء<br>• الهوية ورمز إيصال الحجز`,
        `🎒 <strong>Smart Cabin Packing Checklist:</strong><br>• Life vests for children near the water<br>• Extra clothes & towels<br>• Charcoal, BBQ meat/fish & tea<br>• Power bank, sunscreen & a light jacket for the evening<br>• ID & your booking receipt code`
      );
    }

    // 7. City proximity / drive times
    if (/(نزیکترین|نزیک لە|اقرب من|قریب من|closest to|nearest to|near slemani|near sulaymaniyah|near erbil|near halabja)/.test(q)) {
      if (/(هەولێر|اربیل|erbil|hawler)/.test(q)) {
        const list = cabins.filter((c) => ["بێخاڵ", "گەلی عەلی بەگ", "ڕواندز"].includes(c.region));
        botContext.lastCabins = list;
        return `<div>${tr(l, "🚗 نزیکترین کەپرەکان لە <strong>هەولێر</strong> (~١:٤٥ کاتژمێر):", "🚗 أقرب المصايف إلى <strong>أربيل</strong> (~1:45 ساعة):", "🚗 Best resorts near <strong>Erbil</strong> (~1h 45m drive):")}</div>${renderMiniCabins(list, null, l)}`;
      }
      if (/(هەڵەبجە|حلبجه|halabja)/.test(q)) {
        const list = cabins.filter((c) => ["ئەحمەد ئاوا", "بیارە", "هەورامان"].includes(c.region));
        botContext.lastCabins = list;
        return `<div>${tr(l, "🚗 نزیکترین کەپرەکان لە <strong>هەڵەبجە</strong> (~٢٥–٣٥ خولەک):", "🚗 أقرب المصايف إلى <strong>حلبجة</strong> (~25–35 دقيقة):", "🚗 Closest resorts to <strong>Halabja</strong> (~25–35 min drive):")}</div>${renderMiniCabins(list, null, l)}`;
      }
      const list = cabins.filter((c) => ["کونە ماسی", "دووکان", "چنارۆک"].includes(c.region));
      botContext.lastCabins = list;
      return `<div>${tr(l, "🚗 نزیکترین کەپرەکان لە <strong>سلێمانی</strong> (~٤٥–٦٠ خولەک):", "🚗 أقرب المصايف إلى <strong>السليمانية</strong> (~45–60 دقيقة):", "🚗 Closest resorts to <strong>Sulaymaniyah</strong> (~45–60 min drive):")}</div>${renderMiniCabins(list, null, l)}`;
    }

    // 8. Receipt / My Bookings Lookup
    if (ent.receiptId || /(حجزەکەم|حجزەکانم|پسوولە|پسوله|حجزی|حجوزاتی|حاله الحجز|تیکت|ایصال|receipt|my booking|booking status)/.test(q)) {
      const myList = typeof window.getMyPersonalBookings === "function" ? window.getMyPersonalBookings() : [];
      if (ent.receiptId) {
        const hit = myList.find((b) => String(b.id || "").toUpperCase() === ent.receiptId);
        if (hit) {
          return `<div>${tr(l, "حجزەکەت دۆزرایەوە:", "تم العثور على حجزك:", "Found your reservation:")}</div>
            <div class="kurdbot-cabin-mini" style="flex-direction:column; gap:4px;">
              <strong style="color:#34d399;">🎫 ${esc(hit.id)} — ${esc(hit.cabinName)}</strong>
              <span>📅 ${esc(hit.bookingDate)} • 👥 ${Number(hit.guestsCount || 2)}</span>
              <span>💳 ${esc(hit.paymentStatus || "")}</span>
              <div class="kbm-actions" style="margin-top:4px;">
                <button type="button" onclick="toggleKurdBot(); viewBookingReceipt('${esc(hit.id)}')">${tr(l, "بینینی پسوولە", "عرض الإيصال", "View Receipt")}</button>
              </div>
            </div>`;
        }
        return tr(
          l,
          `هیچ حجزێک بە کۆدی <strong>${esc(ent.receiptId)}</strong> لەسەر ئەم ئامێرە نەدۆزرایەوە. سەردانی <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); switchBottomTab('bookings');">حجزەکانم</button> بکە.`,
          `لم أجد حجزاً بالرمز <strong>${esc(ent.receiptId)}</strong> على هذا الجهاز. افتح <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); switchBottomTab('bookings');">حجوزاتي</button>`,
          `No booking found with code <strong>${esc(ent.receiptId)}</strong> on this device. Open <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); switchBottomTab('bookings');">My Bookings</button>.`
        );
      }
      if (myList.length === 0) {
        return tr(
          l,
          "تا ئێستا هیچ حجزێکت لەسەر ئەم ئامێرە تۆمار نەکراوە. دەتوانیت بە دوگمەی «هەڵبژاردنی زیرەک» کەپرێک هەڵبژێریت!",
          "لا توجد لديك حجوزات مسجلة حالياً على هذا الجهاز. جرّب زر «مساعد الاختيار الذكي»!",
          "You don't have any bookings saved on this device yet. Try the Smart Finder button!"
        );
      }
      const cards = myList.slice(0, 2).map((b) => `
        <div class="kurdbot-cabin-mini" style="flex-direction:column; gap:4px;">
          <strong style="color:#34d399;">🎫 ${esc(b.id)} — ${esc(b.cabinName)}</strong>
          <span>📅 ${esc(b.bookingDate)} • ${esc(b.paymentStatus || "")}</span>
          <div class="kbm-actions" style="margin-top:4px;">
            <button type="button" onclick="toggleKurdBot(); viewBookingReceipt('${esc(b.id)}')">${tr(l, "بینینی پسوولە", "عرض الإيصال", "View Receipt")}</button>
          </div>
        </div>
      `).join("");
      return `<div>${tr(l, `${myList.length} حجزت هەیە:`, `لديك ${myList.length} حجز/حجوزات:`, `You have ${myList.length} booking(s):`)}</div>${cards}`;
    }

    // 9. Weather Inquiry
    if (/(کەشوهەوا|کەش و هەوا|گەرما|باران|فینک|طقس|حراره|weather|temp|forecast)/.test(q) && !ent.guests && !ent.maxPrice) {
      const defaults = (typeof REGION_WEATHER_DEFAULTS !== "undefined" && REGION_WEATHER_DEFAULTS) || {};
      const live = (typeof liveWeatherCache !== "undefined" && liveWeatherCache) || {};
      const keys = ent.region ? [ent.region] : ["دووکان", "بێخاڵ", "کونە ماسی", "هەورامان"];
      const lines = keys
        .map((r) => {
          const matchedCabin = cabins.find((c) => c.region === r);
          const liveItem = matchedCabin ? live[matchedCabin.id] : null;
          const base = liveItem || defaults[r];
          if (base && typeof base.temp === "number") {
            const icon = base.icon || "☀️";
            const cond = l === "en" ? (base.enLabel || "") : (l === "ar" ? (base.arLabel || "") : (base.kuLabel || ""));
            return `• ${icon} <strong>${esc(regLabel(r))}:</strong> ${Math.round(base.temp)}°C${cond ? ` (${esc(cond)})` : ""}`;
          }
          return null;
        })
        .filter(Boolean);
      if (lines.length > 0) {
        return `<div>${tr(l, "🌤️ کەشوهەوای سەیرانگاکان (بۆ هەفتەی تەواو وردەکاری کەپرەکە بکەرەوە):", "🌤️ الطقس في المصايف (للأسبوع الكامل افتح تفاصيل الكابينة):", "🌤️ Resort weather (open any cabin for the 7-day forecast):")}<br>${lines.join("<br>")}</div>`;
      }
    }

    // 10. Deposit / Payment FAQ
    if (/(پێشەکی|پیشکی|دەپۆزیت|عربون|پارەدان|دفع|fib|fastpay|zaincash|باڵانس|بالانس|حەواڵە|حواله|deposit|payment|pay)/.test(q) && !ent.region) {
      return tr(
        l,
        "💳 <strong>سیستەمی پێشەکی و پارەدان:</strong> تەنها بڕی <strong>٥,٠٠٠ د.ع</strong> وەک پێشەکی دڵنیایی دەدرێت تا کەپرەکەت لەو بەروارەدا تەنها بۆ تۆ بێت، و باقی پارەکە لە شوێنەکە دەیدەیتە خاوەن کەپر. ڕێگاکانی پارەدان: <strong>FIB، FastPay، ZainCash</strong> یان کارتی باڵانس.",
        "💳 <strong>نظام العربون والدفع:</strong> يتم دفع <strong>5,000 د.ع</strong> فقط كعربون لتأكيد الحجز ومنع حجز نفس التاريخ لشخص آخر، وباقي المبلغ يُدفع مباشرة لصاحب الكابينة عند الوصول. الطرق المتاحة: <strong>FIB، FastPay، ZainCash</strong> أو كارت رصيد.",
        "💳 <strong>Deposit & Payment:</strong> Pay just <strong>5,000 IQD</strong> upfront to lock your exact date against double-booking. Pay the remaining balance directly to the owner on arrival. Accepted: <strong>FIB, FastPay, ZainCash</strong>, or mobile top-up via WhatsApp."
      );
    }

    // 11. Cancellation / Policy
    if (/(هەڵوەشاندن|پەشیمان|هلوشاندن|الغاء|cancel|refund|سیاسەت|policy)/.test(q)) {
      return tr(
        l,
        `⚖️ دەتوانیت پێش ٢٤ کاتژمێر لە بەرواری حجزدا پەیوەندی بکەیت بۆ گۆڕینی بەروار یان هەڵوەشاندنەوە: <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); openLegalModal('cancel');">سیاسەتی هەڵوەشاندنەوە</button>`,
        `⚖️ يمكنك إلغاء الحجز قبل 24 ساعة من الموعد أو تغيير التاريخ بالتنسيق مع الإدارة: <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); openLegalModal('cancel');">سياسة الإلغاء</button>`,
        `⚖️ You can reschedule or cancel up to 24 hours before your visit date: <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); openLegalModal('cancel');">Cancellation Policy</button>`
      );
    }

    // 12. Check-in / Check-out hours
    if (/(کاتژمێر|کاتی وەرگرتن|ساعات|موعد الدخول|مغادره|check.?in|check.?out|hours|open time)/.test(q)) {
      return tr(
        l,
        "🕘 <strong>کاتی وەرگرتن و ڕادەستکردن:</strong> بە گشتی لە <strong>٨:٠٠ – ٩:٠٠ی بەیانی</strong> تا <strong>٧:٣٠ – ٩:٠٠ی شەو</strong> (بەپێی کەپرەکە).",
        "🕘 <strong>مواعيد الاستلام والمغادرة:</strong> عادةً من <strong>8:00 – 9:00 صباحاً</strong> حتى <strong>7:30 – 9:00 مساءً</strong> حسب الكابينة.",
        "🕘 <strong>Check-in & Check-out:</strong> Typically <strong>8:00–9:00 AM</strong> to <strong>7:30–9:00 PM</strong> depending on the cabin."
      );
    }

    // 13. Owner onboarding & transparency
    if (/(خاوەن کەپرم|خاون کەپر|کەپر زیاد بکەم|صاحب کابینه|اضافه کابینه|شریک|list my cabin|become a partner|cabin owner)/.test(q)) {
      const waPhone = getAdminWhatsAppDigits();
      const waOwnerText = tr(l, "سڵاو، من خاوەن کەپرم و دەمەوێت کەپرەکەم لە کورد کەپر تۆمار بکەم", "مرحباً، أنا صاحب كابينة وأرغب بتسجيل كابينتي في منصة كورد كابن", "Hello, I own a cabin and would like to list it on Kurd Cabin");
      return tr(
        l,
        `🤝 <strong>تۆمارکردنی کەپر بێبەرامبەرە (٠ د.ع مانگانە)!</strong><br>تەنها پێشەکی ٥,٠٠٠ د.ع بۆ گەرەنتی هاتنی گەشتیارە و باقی کرێکە بە تەواوی هی خۆتە.<br><a href="https://wa.me/${waPhone}?text=${encodeURIComponent(waOwnerText)}" target="_blank" rel="noopener noreferrer" class="kurdbot-wa-btn">پەیوەندی بۆ تۆمارکردنی کەپر 🏡</a>`,
        `🤝 <strong>انضمام أصحاب الكبائن مجاني بالكامل (0 د.ع شهرياً)!</strong><br>فقط عربون 5,000 د.ع لضمان جدية السائح، وباقي المبلغ لك بالكامل.<br><a href="https://wa.me/${waPhone}?text=${encodeURIComponent(waOwnerText)}" target="_blank" rel="noopener noreferrer" class="kurdbot-wa-btn">تواصل معنا لتسجيل كابينتك 🏡</a>`,
        `🤝 <strong>Listing your cabin is 100% free (0 IQD/month)!</strong><br>We only take the 5,000 IQD confirmation deposit from guests — you keep the rest directly.<br><a href="https://wa.me/${waPhone}?text=${encodeURIComponent(waOwnerText)}" target="_blank" rel="noopener noreferrer" class="kurdbot-wa-btn">List Your Cabin via WhatsApp 🏡</a>`
      );
    }

    // 14. Trip Planner / Gem Places / Map
    if (/(پلان|گەشت|برنامه|رحله|trip plan|itinerary|نەخشە|خریطه|خريطة|map|location|نایاب|مخفی|gem|hidden)/.test(q) && !ent.region && !ent.maxPrice && !ent.guests) {
      if (/(پلان|برنامه|رحله|trip plan|itinerary)/.test(q)) {
        return tr(
          l,
          `🧭 با پلانێکی تەواوی گەشتت بۆ ڕێکبخەین: <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); openTripPlannerModal();">کردنەوەی پلانەری گەشت</button>`,
          `🧭 دعنا نرتب لك خطة رحلة كاملة: <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); openTripPlannerModal();">فتح مخطط الرحلة</button>`,
          `🧭 Let's build a tailored itinerary for your trip: <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); openTripPlannerModal();">Open Trip Planner</button>`
        );
      }
      if (/(نایاب|مخفی|gem|hidden)/.test(q)) {
        return tr(
          l,
          `💎 شوێنە شاراوە و نایابەکانی کوردستان ببینە: <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); openGemPlacesView();">شوێنە نایابەکان</button>`,
          `💎 استكشف الأماكن الطبيعية المخفية: <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); openGemPlacesView();">عرض الأماكن المميزة</button>`,
          `💎 Discover Kurdistan's hidden natural gems & road types: <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); openGemPlacesView();">Explore Gem Places</button>`
        );
      }
      return tr(
        l,
        `🗺️ هەموو کەپرەکان لەسەر نەخشەی Google Maps ببینە: <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); switchBottomTab('map');">کردنەوەی نەخشە</button>`,
        `🗺️ استعرض جميع الكبائن على خريطة Google Maps: <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); switchBottomTab('map');">فتح الخريطة</button>`,
        `🗺️ Browse all cabins on the interactive Google Map: <button type="button" class="kurdbot-inline-btn" onclick="toggleKurdBot(); switchBottomTab('map');">Open Map</button>`
      );
    }

    // 15. Multi-Constraint Cabin Search + Context Memory
    if (ent.hasFilterSignal) {
      const merged = {
        region: ent.region || (ent.governorate ? null : botContext.lastRegion),
        governorate: ent.governorate || (ent.region ? null : botContext.lastGovernorate),
        guests: ent.guests || (ent.followupBigger && botContext.lastGuests ? botContext.lastGuests + 4 : botContext.lastGuests),
        maxPrice: ent.maxPrice || (ent.followupCheaper && botContext.lastMaxPrice ? Math.max(25000, botContext.lastMaxPrice - 10000) : botContext.lastMaxPrice),
        targetDate: ent.targetDate || botContext.lastDate,
        tags: ent.tags.length > 0 ? ent.tags : [],
        sort: ent.sort || null
      };
      if (ent.region && !ent.guests && !ent.maxPrice && !ent.followupCheaper && !ent.followupBigger) {
        merged.guests = null;
        merged.maxPrice = null;
      }
      if (ent.tags.length === 0 && (ent.followupCheaper || ent.followupBigger)) {
        merged.tags = [...(botContext.lastTags || [])];
      }

      const { exact, fallback } = matchCabinsWithConstraints(cabins, merged);
      const shown = exact.length > 0 ? exact : fallback;
      botContext = {
        ...botContext,
        lastRegion: merged.region,
        lastGovernorate: merged.governorate,
        lastGuests: merged.guests,
        lastMaxPrice: merged.maxPrice,
        lastDate: merged.targetDate,
        lastTags: merged.tags,
        lastSort: merged.sort,
        lastCabins: shown.slice(0, 3)
      };

      const summary = buildConstraintSummary(merged, l);
      if (exact.length > 0) {
        const intro = tr(
          l,
          `✨ <strong>${exact.length}</strong> کەپری گونجاوم بۆ دۆزیتەوە${summary ? ` (${summary})` : ""}:`,
          `✨ وجدت لك <strong>${exact.length}</strong> خيارات مناسبة${summary ? ` (${summary})` : ""}:`,
          `✨ Found <strong>${exact.length}</strong> matching cabin(s)${summary ? ` (${summary})` : ""}:`
        );
        return `<div>${intro}</div>${renderMiniCabins(exact, merged.targetDate, l)}${renderFollowupChips(l)}`;
      }
      const altIntro = tr(
        l,
        `کەپرێکی تەواو هاوتای هەموو مەرجەکان${summary ? ` (${summary})` : ""} نەدۆزرایەوە، بەڵام ئەمانە نزیکترین پێشنیارن:`,
        `لم أجد مطابقة كاملة لكل الشروط${summary ? ` (${summary})` : ""}، لكن هذه أقرب الخيارات المتاحة:`,
        `No exact match for all filters${summary ? ` (${summary})` : ""}, but here are the closest options:`
      );
      return `<div>${altIntro}</div>${renderMiniCabins(fallback, merged.targetDate, l)}${renderFollowupChips(l)}`;
    }

    // 16. Multi-turn Google Gemini AI Proxy Fallback (when backend key is set)
    if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable && typeof window.KurdCabinAPI.askBotAI === "function") {
      const aiRes = await window.KurdCabinAPI.askBotAI({
        message: rawText,
        lang: l,
        catalogSummary: buildCatalogSummary(),
        history: (botContext.history || []).slice(-6)
      });
      if (aiRes && aiRes.success && aiRes.reply) {
        return `<div>${esc(aiRes.reply).replace(/\n/g, "<br>")}</div>
          <div style="font-size:0.7rem; color:#7dd3fc; margin-top:6px;">✨ KurdBot AI</div>`;
      }
    }

    // 17. Graceful Human Handoff & WhatsApp Alert
    const reassure = tr(
      l,
      "نامەکەت گەیشت و بەڕێوەبەرەکەمان لێی ئاگادارکرایەوە! تکایە کەمێک چاوەڕوان بە، لە ماوەیەکی کورتدا وەڵامت دەدەینەوە. دەشتوانیت ڕاستەوخۆ لە واتسئەپ بینێریت:",
      "تم استلام رسالتك بنجاح وإشعار الإدارة بها! يرجى الانتظار قليلاً وسنرد عليك قريباً. يمكنك أيضاً إرسالها مباشرة عبر واتساب لتسريع الرد:",
      "Message received and our team has been notified! Please wait briefly for a reply, or send it via WhatsApp for the fastest response:"
    );
    const waUrl = await logAndEscalateInquiry(rawText, reassure, l);
    const waBtnLabel = tr(l, "ناردن لە واتسئەپ ئێستا 💬", "إرسال عبر واتساب الآن 💬", "Send via WhatsApp Now 💬");
    return `<div>${reassure}</div><a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="kurdbot-wa-btn">${waBtnLabel}</a>`;
  }

  // ==================== ٦. وێزەردی ڕێنماییکردنی ٢ هەنگاو ====================
  window.startKurdBotWizard = function () {
    wizardState = { step: 1, regionGroup: "all" };
    const l = lang();
    const prompt = tr(
      l,
      `<div><strong>🧭 هەڵبژاردنی زیرەک (١/٢)</strong><br>حەزت لە چ جۆرە سروشتێکە؟</div>
       <div class="kurdbot-wizard-chips">
         <button type="button" onclick="handleKurdBotWizardStep(1, 'waterfall')">🌊 تاڤگە (بێخاڵ / ئەحمەد ئاوا)</button>
         <button type="button" onclick="handleKurdBotWizardStep(1, 'lake')">🏞️ دەریاچە و ڕووبار (دووکان / ڕواندز)</button>
         <button type="button" onclick="handleKurdBotWizardStep(1, 'spring')">🌿 کانی و باخ (کونە ماسی / هەورامان)</button>
         <button type="button" onclick="handleKurdBotWizardStep(1, 'all')">✨ هەمووی</button>
       </div>`,
      `<div><strong>🧭 مساعد الاختيار الذكي (1/2)</strong><br>أي نوع من الطبيعة تفضل؟</div>
       <div class="kurdbot-wizard-chips">
         <button type="button" onclick="handleKurdBotWizardStep(1, 'waterfall')">🌊 شلالات (بيخال / أحمد آوا)</button>
         <button type="button" onclick="handleKurdBotWizardStep(1, 'lake')">🏞️ بحيرة ونهر (دوكان / رواندز)</button>
         <button type="button" onclick="handleKurdBotWizardStep(1, 'spring')">🌿 عيون وبساتين (كونه ماسي / هورامان)</button>
         <button type="button" onclick="handleKurdBotWizardStep(1, 'all')">✨ الكل</button>
       </div>`,
      `<div><strong>🧭 Smart Cabin Finder (1/2)</strong><br>What kind of scenery do you prefer?</div>
       <div class="kurdbot-wizard-chips">
         <button type="button" onclick="handleKurdBotWizardStep(1, 'waterfall')">🌊 Waterfalls (Bekhal / Ahmed Awa)</button>
         <button type="button" onclick="handleKurdBotWizardStep(1, 'lake')">🏞️ Lake & River (Dukan / Rawanduz)</button>
         <button type="button" onclick="handleKurdBotWizardStep(1, 'spring')">🌿 Springs & Orchards (Kuna Masi / Hawraman)</button>
         <button type="button" onclick="handleKurdBotWizardStep(1, 'all')">✨ Any</button>
       </div>`
    );
    appendBotMessage(prompt, "bot");
  };

  window.handleKurdBotWizardStep = function (step, value) {
    const l = lang();
    if (step === 1) {
      wizardState = { step: 2, regionGroup: value };
      const q2 = tr(
        l,
        `<div><strong>🧭 هەڵبژاردنی زیرەک (٢/٢)</strong><br>شێوازی گەشتەکەت چۆنە؟</div>
         <div class="kurdbot-wizard-chips">
           <button type="button" onclick="handleKurdBotWizardStep(2, 'family')">👨‍👩‍👧 خێزانی و سەلامەت بۆ منداڵ</button>
           <button type="button" onclick="handleKurdBotWizardStep(2, 'swim')">🏊 مەلەکردن و مەنقەڵ</button>
           <button type="button" onclick="handleKurdBotWizardStep(2, 'vip')">👑 شاهانە VIP</button>
           <button type="button" onclick="handleKurdBotWizardStep(2, 'cheap')">💰 ئابووری و هەرزان</button>
         </div>`,
        `<div><strong>🧭 مساعد الاختيار الذكي (2/2)</strong><br>ما هو طابع الرحلة؟</div>
         <div class="kurdbot-wizard-chips">
           <button type="button" onclick="handleKurdBotWizardStep(2, 'family')">👨‍👩‍👧 عائلي وآمن للأطفال</button>
           <button type="button" onclick="handleKurdBotWizardStep(2, 'swim')">🏊 سباحة وشواء</button>
           <button type="button" onclick="handleKurdBotWizardStep(2, 'vip')">👑 فخامة VIP</button>
           <button type="button" onclick="handleKurdBotWizardStep(2, 'cheap')">💰 اقتصادي</button>
         </div>`,
        `<div><strong>🧭 Smart Cabin Finder (2/2)</strong><br>What's your trip vibe?</div>
         <div class="kurdbot-wizard-chips">
           <button type="button" onclick="handleKurdBotWizardStep(2, 'family')">👨‍👩‍👧 Family & Kids-Safe</button>
           <button type="button" onclick="handleKurdBotWizardStep(2, 'swim')">🏊 Swimming & BBQ</button>
           <button type="button" onclick="handleKurdBotWizardStep(2, 'vip')">👑 VIP Luxury</button>
           <button type="button" onclick="handleKurdBotWizardStep(2, 'cheap')">💰 Budget-Friendly</button>
         </div>`
      );
      appendBotMessage(q2, "bot");
      return;
    }

    const cabins = (typeof appState !== "undefined" && appState.cabins) || [];
    const groupMap = {
      waterfall: ["بێخاڵ", "ئەحمەد ئاوا", "گەلی عەلی بەگ"],
      lake: ["دووکان", "ڕواندز"],
      spring: ["کونە ماسی", "هەورامان", "بیارە", "چنارۆک"]
    };
    let filtered = groupMap[wizardState.regionGroup]
      ? cabins.filter((c) => groupMap[wizardState.regionGroup].includes(c.region))
      : [...cabins];
    if (value === "family") filtered = filtered.filter((c) => cabinMatchesTag(c, "family"));
    else if (value === "swim") filtered = filtered.filter((c) => cabinMatchesTag(c, "swim") || cabinMatchesTag(c, "bbq"));
    else if (value === "vip") filtered = filtered.filter((c) => c.isVip);
    else if (value === "cheap") filtered.sort((a, b) => Number(a.price) - Number(b.price));

    const results = filtered.length > 0 ? filtered : cabins.slice(0, 3);
    botContext.lastCabins = results.slice(0, 3);
    const intro = tr(l, "🎉 ئەمانە باشترین کەپرە هەڵبژێردراوەکانن بۆ تۆ:", "🎉 هذه أفضل الكبائن المختارة خصيصاً لك:", "🎉 Here are the top cabins picked for you:");
    appendBotMessage(`<div>${intro}</div>${renderMiniCabins(results, null, l)}${renderFollowupChips(l)}`, "bot");
    wizardState.step = 0;
  };

  // ==================== ٧. دەنگ (Voice Input) و کردنەوە و ڕیسێت ====================
  window.toggleKurdBotVoice = function () {
    const btn = document.getElementById("kurdbot-voice-btn");
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      if (typeof showToast === "function") {
        showToast(tr(lang(), "ئەم بڕاوسەرە پشتگیری دەنگ ناکات", "هذا المتصفح لا يدعم الإدخال الصوتي", "Voice input is not supported in this browser"));
      }
      return;
    }
    if (activeRecognition) {
      try { activeRecognition.stop(); } catch (_) {}
      activeRecognition = null;
      btn?.classList.remove("listening");
      return;
    }
    try {
      const rec = new SR();
      rec.lang = lang() === "en" ? "en-US" : (lang() === "ar" ? "ar-IQ" : "ckb-IQ");
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      activeRecognition = rec;
      btn?.classList.add("listening");

      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        const input = document.getElementById("kurdbot-input");
        if (transcript && input) {
          input.value = transcript;
          processBotTurn(transcript);
          input.value = "";
        }
      };
      rec.onerror = () => {};
      rec.onend = () => {
        activeRecognition = null;
        btn?.classList.remove("listening");
      };
      rec.start();
    } catch (_) {
      activeRecognition = null;
      btn?.classList.remove("listening");
    }
  };

  function showWelcomeMessage() {
    const l = lang();
    const welcome = tr(
      l,
      `بەخێربێیت بۆ <strong>کورد کەپر</strong>! 🌿 من کوردبۆتی v3 ـم. بە کوردی، عەرەبی یان ئینگلیزی پرسیار بکە — نموونە: <em>«کەپر لە دووکان بۆ ١٠ کەس لە ژێر ٥٠ هەزار»</em> یان <em>«دووکان و بێخاڵ بەراورد بکە»</em>.`,
      `مرحباً بك في <strong>كورد كابن</strong>! 🌿 أنا كورد بوت v3. اسألني بالعربية أو الكوردية أو الإنجليزية — مثال: <em>«كابينة في دوكان لـ 10 أشخاص تحت 50 ألف»</em> أو <em>«قارن بين دوكان وبيخال»</em>.`,
      `Welcome to <strong>Kurd Cabin</strong>! 🌿 I'm KurdBot v3. Ask in English, Kurdish, or Arabic — e.g. <em>"Bekhal cabin for 10 under 65k"</em> or <em>"compare Dukan and Bekhal"</em>.`
    );
    appendBotMessage(welcome, "bot");
  }

  window.toggleKurdBot = function () {
    const panel = document.getElementById("kurdbot-panel");
    if (!panel) return;
    const willOpen = panel.classList.contains("hidden");
    panel.classList.toggle("hidden");

    if (willOpen && !botInitialized) {
      botInitialized = true;
      const saved = loadChatSession();
      if (saved.length > 0) {
        saved.forEach((m) => renderChatBubbleElement(m.html, m.role));
      } else {
        showWelcomeMessage();
      }
    }
    if (willOpen) {
      setTimeout(() => document.getElementById("kurdbot-input")?.focus(), 80);
    }
  };

  window.resetKurdBotChat = function () {
    botContext = createEmptyContext();
    wizardState = { step: 0, regionGroup: "all" };
    try { sessionStorage.removeItem(BOT_SESSION_CHAT_KEY); } catch (_) {}
    const box = document.getElementById("kurdbot-messages");
    if (box) box.innerHTML = "";
    showWelcomeMessage();
  };

  async function processBotTurn(text) {
    appendBotMessage(esc(text), "user");
    botContext.history = [...(botContext.history || []), { role: "user", text }].slice(-10);
    showTypingIndicator();
    try {
      const reply = await generateBotResponse(text);
      const plainSummary = String(reply || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 260);
      botContext.history = [...(botContext.history || []), { role: "model", text: plainSummary }].slice(-10);
      setTimeout(() => {
        removeTypingIndicator();
        appendBotMessage(reply, "bot");
      }, 220);
    } catch (_) {
      removeTypingIndicator();
      appendBotMessage(
        tr(lang(), "ببوورە، هەڵەیەکی کاتی ڕوویدا. تکایە دووبارە هەوڵ بدەوە.", "عذراً، حدث خطأ مؤقت. يرجى المحاولة مرة أخرى.", "Sorry, a temporary error occurred. Please try again."),
        "bot"
      );
    }
  }

  window.sendKurdBotText = async function (text) {
    if (!text) return;
    await processBotTurn(text);
  };

  window.sendKurdBotMessage = async function (event) {
    event.preventDefault();
    const input = document.getElementById("kurdbot-input");
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    await processBotTurn(text);
  };

  window.sendKurdBotQuick = async function (intent) {
    const l = lang();
    const prompts = {
      dukan: tr(l, "کەپرێکم دەوێت لە دووکان", "أريد كابينة في دوكان", "Show me cabins in Dukan"),
      family: tr(l, "کەپری خێزانی و گونجاو بۆ منداڵ", "كابينة مناسبة للعائلة والأطفال", "Family-friendly cabins safe for kids"),
      cheap: tr(l, "هەرزانترین کەپرەکان کامانەن؟", "أرخص الكابينات المتاحة", "What are the cheapest cabins?"),
      deposit: tr(l, "پێشەکی ٥ هەزار دینار چۆن کاردەکات؟", "كيف يعمل عربون 5000 دينار؟", "How does the 5,000 IQD deposit work?"),
      mybookings: tr(l, "دۆخی حجزەکەم چییە؟", "ما هي حالة حجوزاتي؟", "What is my booking status?"),
      compare: tr(l, "دووکان و بێخاڵ بەراورد بکە", "قارن بين دوكان وبيخال", "Compare Dukan and Bekhal"),
      agent: tr(l, "دەمەوێت قسە لەگەڵ بەڕێوەبەر بکەم لە واتسئەپ", "أريد التحدث مع الإدارة عبر واتساب", "I want to talk to support on WhatsApp")
    };
    await processBotTurn(prompts[intent] || prompts.agent);
  };

  // Expose NLU Engine for automated unit tests & diagnostics
  window.KurdBotEngine = {
    normalizeBotText,
    detectMessageLang,
    findFuzzyRegions,
    extractBotEntities,
    matchCabinsWithConstraints,
    buildComparisonReply,
    buildCostSplitReply,
    generateBotResponse,
    getContext: () => ({ ...botContext }),
    resetContext: () => { botContext = createEmptyContext(); }
  };

  // ==================== ADMIN BOT INBOX ====================
  window.renderAdminBotInquiries = async function () {
    const container = document.getElementById("admin-bot-inquiries-container");
    const badge = document.getElementById("admin-bot-inquiries-badge");
    if (!container) return;

    let items = loadInquiriesLocal();
    if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable) {
      const remote = await window.KurdCabinAPI.getBotInquiries();
      if (remote && remote.length > 0) {
        const seen = new Set(remote.map((r) => r.id));
        items = [...remote, ...items.filter((x) => !seen.has(x.id))];
      }
    }

    if (badge) badge.textContent = `${items.length} نامە تۆمارکراوە`;
    if (items.length === 0) {
      container.innerHTML = `<p style="color:#94a3b8; font-size:0.86rem; text-align:center; padding:16px 0;">تا ئێستا هیچ نامەیەک لە بۆت یان واتسئەپەوە نەهاتووە.</p>`;
      return;
    }

    container.innerHTML = items
      .map((item) => {
        const phoneDigits = String(item.sender_phone || "").replace(/\D+/g, "");
        const waReplyHref = phoneDigits
          ? `https://wa.me/${phoneDigits.startsWith("0") ? "964" + phoneDigits.slice(1) : phoneDigits}?text=${encodeURIComponent("سڵاو بەڕێز، وەڵامی نامەکەت لە پلاتفۆرمی کورد کەپر:")}`
          : "";
        const isReplied = item.status === "replied";
        return `
          <div class="feedback-item-card" style="border-color: ${isReplied ? "rgba(16,185,129,0.35)" : "rgba(56,189,248,0.35)"};">
            <div class="feedback-card-top">
              <div>
                <span class="feedback-author-badge">${item.channel === "whatsapp" ? "💬 WhatsApp" : "🤖 Web Bot"} • ${esc(item.sender_name)}</span>
                ${item.sender_phone ? `<small style="color:#94a3b8; margin-right:8px;" class="ltr-text">${esc(item.sender_phone)}</small>` : ""}
              </div>
              <span class="feedback-date-text">${esc((item.created_at || "").slice(0, 16).replace("T", " "))}</span>
            </div>
            <div class="feedback-card-comment" style="margin:8px 0;">${esc(item.message)}</div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              ${waReplyHref ? `<a href="${waReplyHref}" target="_blank" rel="noopener noreferrer" class="btn-primary" style="padding:6px 12px; font-size:0.78rem;">وەڵامدانەوە لە واتسئەپ 💬</a>` : ""}
              <button type="button" class="btn-secondary" style="padding:6px 12px; font-size:0.78rem;" onclick="markBotInquiryReplied('${esc(item.id)}')">
                ${isReplied ? "✅ وەڵامدراوەتەوە" : "دیاریکردن وەک وەڵامدراو"}
              </button>
            </div>
          </div>
        `;
      })
      .join("");
  };

  window.markBotInquiryReplied = function (id) {
    const list = loadInquiriesLocal();
    const target = list.find((x) => x.id === id);
    if (target) {
      target.status = "replied";
      saveInquiriesLocal(list);
    }
    window.renderAdminBotInquiries();
  };

  // ==================== TRILINGUAL LEGAL & POLICIES MODAL ====================
  const LEGAL_TEXTS = {
    ku: {
      privacy: `
        <h4>🔒 سیاسەتی پاراستنی نهێنی (Privacy Policy)</h4>
        <ul>
          <li>کورد کەپر تەنها ئەو زانیارییانە کۆدەکاتەوە کە بۆ تەواوکردنی حجزەکەت پێویستن (ناو، ژمارەی مۆبایل، بەروار و ژمارەی میوانان).</li>
          <li>زانیارییە کەسییەکانت بە هیچ شێوەیەک نافرۆشرێن و نادرێن بە لایەنی سێیەم؛ تەنها لەگەڵ خاوەن کەپرە دیاریکراوەکە هاوبەش دەکرێت بۆ جێبەجێکردنی حجزەکە.</li>
          <li>وشەی نهێنی ئەژمارەکان بە ستانداردی سکیوریتی (Bcrypt / PBKDF2) دەشاردرێنەوە و هیچ کات وەک دەقی ئاسایی هەڵناگیرێن.</li>
          <li>گەشتیار مافی ئەوەی هەیە داوای سڕینەوەی هەژمار و داتاکانی بکات لە ڕێگەی پشتگیری واتسئەپەوە.</li>
        </ul>`,
      terms: `
        <h4>📜 مەرجەکانی بەکارهێنان (Terms of Service)</h4>
        <ul>
          <li>حجزکردن لە پلاتفۆرمی کورد کەپر بە واتای ڕەزامەندییە لەسەر یاساکانی پاکوخاوێنی و کاتی وەرگرتن و ڕادەستکردنی کەپرەکە.</li>
          <li>بڕی پێشەکی دڵنیایی (٥,٠٠٠ د.ع یان ڕێژەی دیاریکراو) تەنها بۆ مسۆگەرکردنی کەپرەکەیە و ڕێگریکردنە لە دووبارە حجزکردنی هەمان بەروار.</li>
          <li>بڕی ماوەی کرێی کەپر ڕاستەوخۆ لە کاتی گەیشتن بە خاوەن کەپر دەدرێت.</li>
          <li>سەرپێچی لە ڕێنماییەکانی سەلامەتی لە کەنار ئاو و مەلەکردندا لە ئەستۆی گەشتیار خۆیەتی، بەتایبەت چاودێریکردنی منداڵان.</li>
        </ul>`,
      cancel: `
        <h4>🔄 سیاسەتی هەڵوەشاندنەوە و گۆڕینی بەروار (Cancellation Policy)</h4>
        <ul>
          <li>گۆڕینی بەرواری حجز پێش <strong>٢٤ کاتژمێر</strong> لە کاتی سەردان بە بێبەرامبەر ئەنجام دەدرێت (بەپێی بەردەستبوونی کەپرەکە).</li>
          <li>لە کاتی هەڵوەشاندنەوەدا پێش ٢٤ کاتژمێر، دەتوانیت پێشەکییەکەت وەک باڵانس بۆ بەروارێکی تر بەکاربهێنیت یان داوای گەڕاندنەوە بکەیت لە ڕێگەی واتسئەپی پشتگیرییەوە.</li>
          <li>هەڵوەشاندنەوە لە هەمان ڕۆژی حجزدا یان نەهاتن بەبێ ئاگادارکردنەوە، بڕی پێشەکییەکە ناگەڕێتەوە چونکە کەپرەکە بۆ کەسانی تر داخراوە.</li>
        </ul>`
    },
    ar: {
      privacy: `
        <h4>🔒 سياسة الخصوصية (Privacy Policy)</h4>
        <ul>
          <li>تجمع منصة كورد كابن البيانات الضرورية لإتمام الحجز فقط (الاسم، رقم الهاتف، التاريخ، وعدد الضيوف).</li>
          <li>لا يتم بيع أو مشاركة بياناتك الشخصية مع أي طرف ثالث؛ وتتم مشاركتها فقط مع صاحب الكابينة المعني لتأكيد استقبالك.</li>
          <li>يتم تشفير كلمات المرور بخوارزميات قياسية آمنة (Bcrypt / PBKDF2) ولا تُخزَّن كنص صريح أبداً.</li>
          <li>يحق لكل مستخدم طلب تعديل أو حذف بيانات حسابه عبر فريق الدعم في واتساب.</li>
        </ul>`,
      terms: `
        <h4>📜 شروط الاستخدام (Terms of Service)</h4>
        <ul>
          <li>إتمام الحجز عبر منصة كورد كابن يعني الموافقة على قواعد النظافة ومواعيد الاستلام والمغادرة الخاصة بالكابينة.</li>
          <li>مبلغ العربون المسبق (5,000 د.ع أو النسبة المحددة) يضمن حجز الكابينة لك ومنع حجز نفس التاريخ لشخص آخر.</li>
          <li>يتم دفع المبلغ المتبقي من إيجار الكابينة مباشرة إلى صاحب الكابينة عند الوصول.</li>
          <li>الالتزام بتعليمات السلامة قرب الماء والسباحة ومراقبة الأطفال تقع ضمن مسؤولية السائح.</li>
        </ul>`,
      cancel: `
        <h4>🔄 سياسة الإلغاء وتغيير الموعد (Cancellation Policy)</h4>
        <ul>
          <li>يمكن تعديل تاريخ الحجز مجاناً قبل <strong>24 ساعة</strong> من الموعد المحدد حسب توفر الكابينة.</li>
          <li>عند الإلغاء قبل 24 ساعة، يمكن الاحتفاظ بالعربون كرصيد لحجز آخر أو التواصل مع الدعم لاسترداده.</li>
          <li>في حال الإلغاء في نفس اليوم أو عدم الحضور دون إشعار مسبق، لا يُسترد العربون لأن التاريخ حُجز وأُغلق للآخرين.</li>
        </ul>`
    },
    en: {
      privacy: `
        <h4>🔒 Privacy Policy</h4>
        <ul>
          <li>Kurd Cabin collects only the information needed to complete your booking (name, phone number, visit date, and guest count).</li>
          <li>Your personal data is never sold to third parties; it is shared solely with your selected cabin owner to confirm your reservation.</li>
          <li>Account passwords are protected using strong cryptographic hashing (Bcrypt / PBKDF2) and are never stored as plain text.</li>
          <li>You may request updates or deletion of your account data anytime through WhatsApp support.</li>
        </ul>`,
      terms: `
        <h4>📜 Terms of Service</h4>
        <ul>
          <li>Confirming a booking on Kurd Cabin constitutes agreement to cleanliness rules and check-in/check-out hours.</li>
          <li>The advance deposit (5,000 IQD or configured percentage) locks the cabin date exclusively for you and prevents double-booking.</li>
          <li>The remaining balance is paid directly to the cabin owner upon arrival.</li>
          <li>Water safety and supervising children near rivers or swimming areas remain the guest's responsibility.</li>
        </ul>`,
      cancel: `
        <h4>🔄 Cancellation & Rescheduling Policy</h4>
        <ul>
          <li>Rescheduling is free up to <strong>24 hours</strong> before your booking date (subject to availability).</li>
          <li>If you cancel more than 24 hours in advance, your deposit can be kept as credit for a future booking or refunded via support.</li>
          <li>Same-day cancellations or no-shows forfeit the deposit since the date was blocked for other guests.</li>
        </ul>`
    }
  };

  window.openLegalModal = function (tab = "privacy") {
    const modal = document.getElementById("legal-modal");
    if (!modal) return;
    window.switchLegalTab(tab);
    modal.classList.remove("hidden");
  };

  window.switchLegalTab = function (tab = "privacy") {
    const l = lang();
    document.querySelectorAll("#legal-modal .legal-tab-btn").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-ltab") === tab);
    });
    const content = document.getElementById("legal-modal-content");
    if (content) content.innerHTML = (LEGAL_TEXTS[l] || LEGAL_TEXTS.ku)[tab] || LEGAL_TEXTS.ku.privacy;
  };
})();
