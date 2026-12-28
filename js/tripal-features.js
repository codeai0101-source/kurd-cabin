// ============================================================
// Kurd Cabin - Bilingual Tripal-Style Views, Interactive Map,
// Gem Places, Reels, Bookings Hub, Profile Hub & Owner Transparency
// ============================================================

const KURD_STORIES = [
  {
    id: "story-dukan",
    cabinId: "kc-1",
    region: "دووکان",
    ring: "story-ring-blue",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=700&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-a-lake-surrounded-by-mountains-42886-large.mp4",
    ku: { title: "دەریاچەی دووکان", caption: "کەپرە شووشەیی و دارینەکانی سەر ئاوی دووکان — ئامادەن بۆ گەرمای هاوین!" },
    ar: { title: "بحيرة دوكان", caption: "الكبائن الزجاجية والخشبية على مياه دوكان — جاهزة لعطلتك الصيفية!" },
    en: { title: "Dukan Lake", caption: "Glass & timber overwater cabins on Dukan Lake — ready for your summer escape!" }
  },
  {
    id: "story-kunamasi",
    cabinId: "kc-2",
    region: "کونە ماسی",
    ring: "story-ring-green",
    image: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=700&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-waterfall-in-a-forest-2213-large.mp4",
    ku: { title: "کونە ماسی", caption: "ئاوی سارد و سازگاری کانی و سێبەری دارەکان — باشترین شوێن بۆ خێزان و منداڵان." },
    ar: { title: "كونه ماسي", caption: "مياه العيون الباردة وظلال الأشجار — المكان المثالي للعائلات والأطفال." },
    en: { title: "Kuna Masi", caption: "Icy mountain springs & shaded trees — the safest spot for families and kids." }
  },
  {
    id: "story-bekhal",
    cabinId: "kc-3",
    region: "بێخاڵ",
    ring: "story-ring-gold",
    image: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=700&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-river-flowing-through-a-forest-42891-large.mp4",
    ku: { title: "تاڤگەی بێخاڵ", caption: "سەرکۆی VIP بەرامبەر تاڤگە فێنکەکەی بێخاڵ لە سۆران." },
    ar: { title: "شلال بيخال", caption: "جلسات VIP مطلة مباشرة على شلال بيخال المنعش في سوران." },
    en: { title: "Bekhal Waterfall", caption: "VIP decks directly facing the refreshing Bekhal Waterfall in Soran." }
  },
  {
    id: "story-hawraman",
    cabinId: "kc-5",
    region: "هەورامان",
    ring: "story-ring-orange",
    image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=700&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-sunlight-through-trees-in-the-mountains-42882-large.mp4",
    ku: { title: "هەورامان و زەڵم", caption: "کوخی دارین و باخچەی سەرچاوە سروشتییەکانی هەورامان و ئەحمەد ئاوا." },
    ar: { title: "هورامان وزلم", caption: "الأكواخ الخشبية وبساتين ينابيع هورامان وأحمد آوا الساحرة." },
    en: { title: "Hawraman & Zalm", caption: "Timber cabins & spring-fed orchards across Hawraman and Ahmed Awa." }
  },
  {
    id: "story-gali",
    cabinId: "kc-6",
    region: "گەلی عەلی بەگ",
    ring: "story-ring-blue",
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=700&q=80",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-stream-in-a-green-valley-42889-large.mp4",
    ku: { title: "گەلی عەلی بەگ", caption: "کەشوهەوای فێنک و دەنگی خوڕەی ئاو لە ناو دڵی شاخەکاندا." },
    ar: { title: "كلي علي بك", caption: "الأجواء الباردة وصوت تدفق المياه وسط الجبال الشاهقة." },
    en: { title: "Gali Ali Beg", caption: "Cool canyon air and rushing river sounds deep inside Kurdistan's mountains." }
  }
];

const GEM_PLACES_DATA = [
  {
    id: "gem-korek",
    lat: 36.5882,
    lng: 44.4601,
    carType: "normal_car",
    roadType: "asphalt",
    image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=700&q=80",
    ku: {
      name: "چیای کۆڕەک",
      desc: "چیای کۆڕەک یەکێکە لە شوێنە گەشتیارییە بەناوبانگەکانی پارێزگای هەولێر، نزیک بێخاڵ و ڕواندز، دیمەنی تەلەفریک و کەشوهەوای فێنکی هەیە."
    },
    ar: {
      name: "جبل كورك",
      desc: "يعد جبل كورك من أشهر المعالم السياحية في أربيل بالقرب من بيخال ورواندز، ويتميز بالتلفريك وأجوائه الباردة الخلابة."
    },
    en: {
      name: "Mount Korek",
      desc: "One of Erbil's most iconic mountain resorts near Bekhal and Rawanduz, known for its cable car and crisp alpine views."
    }
  },
  {
    id: "gem-hajiomaran",
    lat: 36.6708,
    lng: 45.0500,
    carType: "normal_car",
    roadType: "asphalt",
    image: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=700&q=80",
    ku: {
      name: "حاجی ئۆمەران",
      desc: "حاجی ئۆمەران شارۆچکەیەکی سنووری و شاخاوییە لە قەزای چۆمان، بە ئاو و هەوای سارد و کوێستانە سەوزەکانی ناسراوە."
    },
    ar: {
      name: "حاجي عمران",
      desc: "بلدة جبلية حدودية في قضاء جومان بأربيل، تشتهر بهوائها النقي البارد وقممها المغطاة بالثلوج والمروج الخضراء."
    },
    en: {
      name: "Haji Omran",
      desc: "A scenic highland border town in Choman, Erbil, celebrated for pure mountain air, snow-capped peaks, and green meadows."
    }
  },
  {
    id: "gem-bermasard",
    lat: 36.7010,
    lng: 44.8720,
    carType: "suv_4x4",
    roadType: "mixed",
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=700&q=80",
    ku: {
      name: "بێرمە سارد (هەڵگورد)",
      desc: "بێرمە سارد یەکێکە لە جوانترین بێرمە سروشتییەکانی ناوچەی چیای هەڵگورد لە چۆمان، گونجاوە بۆ سەرکێشی و وێنەگرتن."
    },
    ar: {
      name: "بيرمة سارد (هلكورد)",
      desc: "إحدى أجمل البحيرات الطبيعية الجليدية في منطقة جبل هلكورد بجومان، وجهة مفضلة لمحبي المغامرة والطبيعة البكر."
    },
    en: {
      name: "Berma Sard (Halgurd)",
      desc: "One of Kurdistan's most breathtaking glacial pools on Mount Halgurd in Choman — a paradise for adventure and photography."
    }
  },
  {
    id: "gem-ahmedawa",
    lat: 35.3080,
    lng: 46.0770,
    carType: "normal_car",
    roadType: "asphalt",
    image: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=700&q=80",
    ku: {
      name: "سەیرانگای ئەحمەد ئاوا و زەڵم",
      desc: "تاڤگەی سروشتی و ئاوی سازگار لە باوەشی هەورامان، دەیان کەپری سەر ئاو و خواردنی کوردەواری لێیە."
    },
    ar: {
      name: "مصيف أحمد آوا وزلم",
      desc: "شلالات طبيعية ومياه عذبة في أحضان هورامان، تضم عشرات الكبائن فوق الماء وأشهى المأكولات الكوردية."
    },
    en: {
      name: "Ahmed Awa & Zalm Resort",
      desc: "Natural waterfalls and fresh springs nestled in Hawraman, lined with overwater cabins and traditional Kurdish food."
    }
  }
];

let activeReelIndex = 0;
let activeBookingsStatus = "all";
let mapMode = "cabins";
let mapPriceFilter = "all";
let kurdLeafletMap = null;
let kurdMapMarkersLayer = null;
let gemFavorites = new Set(JSON.parse(localStorage.getItem("kurd_cabin_gem_favs") || "[]"));

document.addEventListener("DOMContentLoaded", () => {
  initSavedThemeAppearance();
  wrapLanguageRefresh();
  renderAllTripalUI();
});

function getActiveLang() {
  return (typeof currentLang !== "undefined" && currentLang) ? currentLang : "ku";
}

function renderAllTripalUI() {
  renderStoriesStrip();
  renderFeaturedCarousel();
  renderReelsView();
  renderGemPlacesView();
  renderBookingsView();
  renderProfileView();
  syncOwnerTransparencyNotice();
}

function toggleHeroExtraFilters() {
  const box = document.getElementById("hero-extra-filters");
  if (box) box.classList.toggle("hidden");
}

function wrapLanguageRefresh() {
  if (typeof window.applyCurrentLanguage === "function" && !window.__tripalWrappedLang) {
    const origApply = window.applyCurrentLanguage;
    window.applyCurrentLanguage = function (showToastMsg = false) {
      origApply(showToastMsg);
      renderAllTripalUI();
      if (document.getElementById("map-view")?.classList.contains("active")) {
        renderMapPinsAndList();
      }
    };
    window.__tripalWrappedLang = true;
  }
}

// ==================== ١. ستۆری و ڕیلزی ناوچەکان ====================
function renderStoriesStrip() {
  const container = document.getElementById("stories-strip-container");
  if (!container) return;
  const lang = getActiveLang();

  container.innerHTML = KURD_STORIES.map((story, idx) => {
    const t = story[lang] || story.ku;
    return `
      <div class="story-card ${story.ring}" onclick="openReelViewer(${idx})">
        <div class="story-inner">
          <img src="${story.image}" alt="${t.title}" loading="lazy">
          <div class="story-overlay">
            <span class="story-title">${t.title}</span>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

// ==================== ٠. کەشوهەوای سەر ڕەسمی کەپر و پێشبینی ٧ ڕۆژی هەفتە ====================
const REGION_WEATHER_DEFAULTS = {
  "دووکان": { temp: 24, icon: "☀️", kuLabel: "خۆش", arLabel: "صافي", enLabel: "Sunny", high: 25, low: 15 },
  "کونە ماسی": { temp: 22, icon: "⛅", kuLabel: "فێنک", arLabel: "لطيف", enLabel: "Cool", high: 23, low: 13 },
  "بێخاڵ": { temp: 20, icon: "💧", kuLabel: "فێنک", arLabel: "منعش", enLabel: "Fresh", high: 21, low: 12 },
  "ڕواندز": { temp: 21, icon: "☀️", kuLabel: "خۆش", arLabel: "معتدل", enLabel: "Mild", high: 22, low: 12 },
  "بیارە": { temp: 19, icon: "🌿", kuLabel: "فێنک", arLabel: "معتدل", enLabel: "Breezy", high: 20, low: 11 },
  "هەورامان": { temp: 19, icon: "🌿", kuLabel: "فێنک", arLabel: "جبلي", enLabel: "Alpine", high: 20, low: 11 },
  "گەلی عەلی بەگ": { temp: 21, icon: "⛅", kuLabel: "فێنک", arLabel: "لطيف", enLabel: "Cool", high: 22, low: 13 },
  "چنارۆک": { temp: 23, icon: "☀️", kuLabel: "خۆش", arLabel: "صافي", enLabel: "Sunny", high: 24, low: 14 },
  "ئەحمەد ئاوا": { temp: 20, icon: "💧", kuLabel: "فێنک", arLabel: "منعش", enLabel: "Fresh", high: 21, low: 12 }
};

const liveWeatherCache = {};

function wmoCodeToIcon(code) {
  if (code === 0 || code === 1) return "☀️";
  if (code === 2 || code === 3) return "⛅";
  if (code >= 45 && code <= 48) return "🌫️";
  if (code >= 51 && code <= 67) return "🌧️";
  if (code >= 71 && code <= 77) return "❄️";
  if (code >= 80) return "🌦️";
  return "☀️";
}

function getCabinWeatherBadgeHtml(cabin) {
  const lang = getActiveLang();
  const cached = liveWeatherCache[cabin.id];
  const base = REGION_WEATHER_DEFAULTS[cabin.region] || { temp: 22, icon: "☀️", kuLabel: "جوان", arLabel: "جميل", enLabel: "Clear" };
  const temp = cached ? Math.round(cached.currentTemp) : base.temp;
  const icon = cached ? cached.currentIcon : base.icon;
  const label = lang === "en" ? (base.enLabel || "Clear") : (lang === "ar" ? base.arLabel : base.kuLabel);
  return `<span class="cabin-weather-pill">${icon} ${temp}° • ${label}</span>`;
}

function switchDetailsHeroPhoto(url, idx, total, thumbEl) {
  const img = document.getElementById("details-hero-img");
  const counter = document.getElementById("details-photo-counter");
  if (img) img.src = url;
  if (counter) counter.textContent = `${idx} / ${total}`;
  document.querySelectorAll(".details-gallery-thumb").forEach(t => t.classList.remove("active"));
  if (thumbEl) thumbEl.classList.add("active");
}

function getDayNamesList(lang) {
  if (lang === "en") return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return lang === "ar"
    ? ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]
    : ["یەکشەممە", "دووشەممە", "سێشەممە", "چوارشەممە", "پێنجشەممە", "هەینی", "شەممە"];
}

function buildWeeklyWeatherCardsHtml(daysArray) {
  const srcTxt = typeof getT === "function" ? getT("weatherWeeklySource") : "کەشوهەوای گەشتیاری هەفتانە • Open-Meteo";
  return `
    <div class="weekly-weather-scroll">
      ${daysArray.map((d, i) => `
        <div class="weekly-day-card ${i === 0 ? "today" : ""}">
          <span class="wday-name">${d.dayName}</span>
          <span class="wday-icon">${d.icon}</span>
          <span class="wday-temps">${d.high}°–${d.low}°</span>
        </div>
      `).join("")}
    </div>
    <div class="weekly-weather-source">${srcTxt}</div>
  `;
}

function renderWeeklyWeatherFallbackHtml(cabin) {
  const lang = getActiveLang();
  const base = REGION_WEATHER_DEFAULTS[cabin.region] || { high: 23, low: 13, icon: "☀️" };
  const dayNames = getDayNamesList(lang);
  const todayIdx = new Date().getDay();
  const icons = [base.icon, "☀️", "⛅", "☀️", "💧", "⛅", "☀️"];
  const offsets = [0, 1, -1, 0, -2, -1, 1];

  const days = Array.from({ length: 7 }, (_, i) => ({
    dayName: dayNames[(todayIdx + i) % 7],
    icon: icons[i % icons.length],
    high: base.high + offsets[i],
    low: base.low + offsets[i]
  }));
  return buildWeeklyWeatherCardsHtml(days);
}

async function fetchLiveWeeklyWeatherForCabin(cabin) {
  const wrap = document.getElementById("details-weekly-weather-wrap");
  const heroPill = document.getElementById("details-hero-weather-pill");
  if (!wrap) return;

  const [lat, lng] = parseCabinCoords(cabin);
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) return;
    const data = await res.json();
    if (!data.daily || !data.daily.time) return;

    const lang = getActiveLang();
    const dayNames = getDayNamesList(lang);
    const currentTemp = data.current ? Math.round(data.current.temperature_2m) : Math.round(data.daily.temperature_2m_max[0]);
    const currentIcon = data.current ? wmoCodeToIcon(data.current.weather_code) : wmoCodeToIcon(data.daily.weather_code[0]);

    liveWeatherCache[cabin.id] = { currentTemp, currentIcon };
    if (heroPill) {
      heroPill.innerHTML = getCabinWeatherBadgeHtml(cabin);
    }

    const days = data.daily.time.slice(0, 7).map((isoDate, i) => {
      const dt = new Date(isoDate + "T00:00:00");
      return {
        dayName: dayNames[dt.getDay()],
        icon: wmoCodeToIcon(data.daily.weather_code[i]),
        high: Math.round(data.daily.temperature_2m_max[i]),
        low: Math.round(data.daily.temperature_2m_min[i])
      };
    });
    wrap.innerHTML = buildWeeklyWeatherCardsHtml(days);
  } catch (_) {
    // Fallback weekly weather is already displayed smoothly
  }
}

function openAlertsModal() {
  const modal = document.getElementById("alerts-modal");
  const list = document.getElementById("alerts-modal-list");
  if (!modal || !list) return;
  const lang = getActiveLang();

  const items = lang === "en" ? [
    { icon: "🔥", title: "Weekend Bonus in Dukan", desc: "Book any VIP cabin in Dukan and earn +50 extra loyalty points." },
    { icon: "💧", title: "Ideal Weather in Bekhal & Kuna Masi", desc: "Today's resort temp is 21°C — perfect for families and riverside BBQ." },
    { icon: "🤝", title: "Guaranteed with 5,000 IQD Deposit", desc: "Every reservation is protected against double-booking and confirmed with owners." }
  ] : lang === "ar" ? [
    { icon: "🔥", title: "خصم نهاية الأسبوع في دوكان", desc: "احجز أي كابينة VIP في دوكان واحصل على 50 نقطة ولاء إضافية." },
    { icon: "💧", title: "طقس مثالي في بيخال وكونه ماسي", desc: "درجة الحرارة اليوم 21°C — الأجواء رائعة للعائلات والشواء على ضفاف الماء." },
    { icon: "🤝", title: "حجز مضمون بعربون 5,000 د.ع", desc: "جميع الحجوزات محمية ومؤكدة مباشرة مع أصحاب الكبائن." }
  ] : [
    { icon: "🔥", title: "ئۆفەری کۆتایی هەفتە لە دووکان", desc: "هەر کەپرێکی VIP لە دووکان حجز بکەیت ٥٠ خاڵی دیاری زیادە وەردەگریت." },
    { icon: "💧", title: "کەشوهەوای نایاب لە بێخاڵ و کونە ماسی", desc: "پلەی گەرما ئەمڕۆ ٢١°Cـە — گونجاوترین کاتە بۆ گەشتی خێزانی." },
    { icon: "🤝", title: "حجزی گەرەنتیکراو بە تەنها ٥,٠٠٠ د.ع", desc: "هەموو حجزەکان بە ڕاستگۆیی و ڕاستەوخۆ لەگەڵ خاوەن کەپر پشتڕاست دەکرێنەوە." }
  ];

  list.innerHTML = items.map(it => `
    <div style="display: flex; gap: 12px; align-items: flex-start; padding: 12px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; margin-bottom: 10px;">
      <span style="font-size: 1.4rem;">${it.icon}</span>
      <div>
        <strong style="display: block; color: #fff; font-size: 0.92rem; margin-bottom: 3px;">${it.title}</strong>
        <p style="font-size: 0.8rem; color: #cbd5e1; line-height: 1.5; margin: 0;">${it.desc}</p>
      </div>
    </div>
  `).join("");

  const badge = document.getElementById("alerts-dot-badge");
  if (badge) badge.style.display = "none";
  modal.classList.remove("hidden");
}

// ==================== ٢. کارۆسێڵی شوێنە دیارەکان (RTL SCROLL + ARROWS + DRAG) ====================
function renderFeaturedCarousel() {
  const track = document.getElementById("featured-carousel-track");
  const dotsWrap = document.getElementById("featured-carousel-dots");
  if (!track || typeof appState === "undefined") return;

  const badgeText = typeof getT === "function" ? getT("featuredBadge") : "★ شوێنە دیارەکان";
  const subText = typeof getT === "function" ? getT("featuredSub") : "پێشنیارکراو بۆ تۆ";
  const ctaText = typeof getT === "function" ? getT("featuredCta") : "ئێستا تۆماری بکە";

  const featured = (appState.cabins || []).filter(c => c.isVip);
  const others = (appState.cabins || []).filter(c => !c.isVip);
  const slides = [...featured, ...others].slice(0, 6);

  track.innerHTML = slides.map(rawCabin => {
    const cabin = (typeof getCabinTranslated === "function") ? getCabinTranslated(rawCabin) : rawCabin;
    const regName = typeof getRegionTranslated === "function" ? getRegionTranslated(cabin.region) : cabin.region;
    return `
      <div class="featured-slide-card">
        <img src="${cabin.image}" alt="${cabin.name}" loading="lazy">
        <div class="featured-slide-overlay">
          <span class="featured-pill-badge">${badgeText}</span>
          <div class="featured-slide-bottom">
            <div class="featured-slide-info">
              <h3>${cabin.name}</h3>
              <p>${regName} • ${subText}</p>
            </div>
            <button type="button" class="btn-featured-cta" onclick="openBookingModal('${cabin.id}')">
              ${ctaText}
            </button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  if (dotsWrap) {
    dotsWrap.innerHTML = slides.map((_, i) => `
      <span class="featured-dot ${i === 0 ? "active" : ""}" onclick="scrollToFeaturedSlide(${i})"></span>
    `).join("");

    track.onscroll = () => {
      const slideWidth = track.firstElementChild ? track.firstElementChild.offsetWidth + 14 : 320;
      const offset = Math.abs(track.scrollLeft);
      const activeIdx = Math.min(slides.length - 1, Math.round(offset / slideWidth));
      dotsWrap.querySelectorAll(".featured-dot").forEach((d, idx) => {
        d.classList.toggle("active", idx === activeIdx);
      });
    };
  }

  enableDragScroll(track);
}

function scrollFeaturedCarousel(dir) {
  const track = document.getElementById("featured-carousel-track");
  if (!track) return;
  const slideWidth = track.firstElementChild ? track.firstElementChild.offsetWidth + 14 : 360;
  const isRtl = document.documentElement.dir === "rtl";
  track.scrollBy({ left: (isRtl ? -dir : dir) * slideWidth, behavior: "smooth" });
}

function scrollToFeaturedSlide(index) {
  const track = document.getElementById("featured-carousel-track");
  if (!track) return;
  const slideWidth = track.firstElementChild ? track.firstElementChild.offsetWidth + 14 : 360;
  const isRtl = document.documentElement.dir === "rtl";
  track.scrollTo({ left: (isRtl ? -1 : 1) * index * slideWidth, behavior: "smooth" });
}

function enableDragScroll(el) {
  if (!el || el.__dragBound) return;
  el.__dragBound = true;
  let isDown = false, startX = 0, scrollStart = 0;
  el.addEventListener("mousedown", e => {
    isDown = true;
    startX = e.pageX - el.offsetLeft;
    scrollStart = el.scrollLeft;
  });
  window.addEventListener("mouseup", () => { isDown = false; });
  el.addEventListener("mousemove", e => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    el.scrollLeft = scrollStart - (x - startX);
  });
}

// ==================== ٣. فلتەری پۆلێنە وێنەییەکان ====================
function filterByVisualCategory(cat, btnEl) {
  document.querySelectorAll("#category-grid-8 .cat-grid-item").forEach(el => el.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");

  if (cat === "nature") {
    openGemPlacesView();
    return;
  }

  const keywordInput = document.getElementById("filter-keyword");
  const sortSelect = document.getElementById("sort-select");

  if (typeof resetFilters === "function") resetFilters();

  if (cat === "river" && keywordInput) keywordInput.value = "ئاو";
  else if (cat === "garden" && keywordInput) keywordInput.value = "دارین";
  else if (cat === "resort" && keywordInput) keywordInput.value = "کەپر";
  else if (cat === "activity" && keywordInput) keywordInput.value = "مەلە";
  else if (cat === "family" && keywordInput) keywordInput.value = "خێزان";
  else if (cat === "vip" && sortSelect) sortSelect.value = "recommended";

  if (typeof applyFilters === "function") applyFilters();

  const listings = document.getElementById("cabins-container");
  if (listings) listings.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ==================== ٤. گۆڕینی خێرای بەشەکانی باڕی خوارەوە (ZERO-LAG TABS) ====================
function closeAllOpenModalsFast() {
  document.querySelectorAll(".modal-backdrop:not(.hidden)").forEach(m => m.classList.add("hidden"));
  if (typeof closeSideDrawer === "function") closeSideDrawer();
}

function switchBottomTab(tab, btnEl) {
  closeAllOpenModalsFast();

  document.querySelectorAll("#tripal-bottom-nav .bnav-item").forEach(b => b.classList.remove("active"));
  const targetBtn = btnEl || document.querySelector(`#tripal-bottom-nav .bnav-item[data-bnav="${tab}"]`);
  if (targetBtn) targetBtn.classList.add("active");

  document.querySelectorAll(".view-section").forEach(v => v.classList.remove("active"));
  document.querySelectorAll(".nav-tab").forEach(t => t.classList.remove("active"));

  if (tab === "home") {
    document.getElementById("tourist-view")?.classList.add("active");
    document.getElementById("tab-tourist-btn")?.classList.add("active");
  } else if (tab === "map") {
    document.getElementById("map-view")?.classList.add("active");
    initAndRenderMapView();
  } else if (tab === "reels") {
    document.getElementById("reels-view")?.classList.add("active");
    renderReelsView();
  } else if (tab === "bookings") {
    document.getElementById("bookings-view")?.classList.add("active");
    renderBookingsView();
  } else if (tab === "profile") {
    document.getElementById("profile-view")?.classList.add("active");
    renderProfileView();
  }

  window.scrollTo({ top: 0, behavior: "instant" });
}

function openGemPlacesView() {
  closeAllOpenModalsFast();
  document.querySelectorAll(".view-section").forEach(v => v.classList.remove("active"));
  document.getElementById("gem-places-view")?.classList.add("active");
  renderGemPlacesView();
  window.scrollTo({ top: 0, behavior: "instant" });
}

// ==================== ٥. نەخشەی کارلێکی کوردستان (INTERACTIVE MAP VIEW) ====================
function setMapMode(mode) {
  mapMode = mode;
  document.getElementById("map-mode-cabins")?.classList.toggle("active", mode === "cabins");
  document.getElementById("map-mode-gems")?.classList.toggle("active", mode === "gems");
  document.getElementById("map-selected-preview")?.classList.add("hidden");
  renderMapPinsAndList();
}

function setMapPriceFilter(filter, btnEl) {
  mapPriceFilter = filter;
  document.querySelectorAll("#map-filter-pills .region-pill").forEach(p => p.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");
  renderMapPinsAndList();
}

let kurdGoogleTileLayer = null;

function setGoogleMapLayer(type = "m") {
  if (!kurdLeafletMap || typeof L === "undefined") return;
  if (kurdGoogleTileLayer) {
    kurdLeafletMap.removeLayer(kurdGoogleTileLayer);
  }
  const hl = getActiveLang() === "ar" ? "ar" : "en";
  kurdGoogleTileLayer = L.tileLayer(`https://mt1.google.com/vt/lyrs=${type}&hl=${hl}&x={x}&y={y}&z={z}`, {
    attribution: "&copy; Google Maps",
    maxZoom: 19
  }).addTo(kurdLeafletMap);

  document.getElementById("gmap-btn-street")?.classList.toggle("active", type === "m");
  document.getElementById("gmap-btn-sat")?.classList.toggle("active", type === "y");
}

function initAndRenderMapView() {
  const mapEl = document.getElementById("kurd-leaflet-map");
  if (!mapEl) return;

  if (typeof L !== "undefined" && !kurdLeafletMap) {
    kurdLeafletMap = L.map("kurd-leaflet-map", { zoomControl: true }).setView([36.05, 44.85], 8);
    setGoogleMapLayer("m");
    kurdMapMarkersLayer = L.layerGroup().addTo(kurdLeafletMap);
  }

  setTimeout(() => {
    if (kurdLeafletMap) kurdLeafletMap.invalidateSize();
    renderMapPinsAndList();
  }, 60);
}

function parseCabinCoords(cabin) {
  if (cabin.coordinates && cabin.coordinates.includes(",")) {
    const [lat, lng] = cabin.coordinates.split(",").map(s => parseFloat(s.trim()));
    if (!isNaN(lat) && !isNaN(lng)) return [lat, lng];
  }
  return [35.9333, 44.9500];
}

function renderMapPinsAndList() {
  const grid = document.getElementById("map-pins-grid");
  const lang = getActiveLang();
  if (!grid || typeof appState === "undefined") return;

  if (kurdMapMarkersLayer) kurdMapMarkersLayer.clearLayers();

  if (mapMode === "gems") {
    if (kurdMapMarkersLayer && typeof L !== "undefined") {
      GEM_PLACES_DATA.forEach(gem => {
        const gt = gem[lang] || gem.ku;
        const icon = L.divIcon({
          className: "custom-price-pin",
          html: `<div class="price-map-marker vip">💎 ${gt.name}</div>`,
          iconSize: [120, 30]
        });
        const marker = L.marker([gem.lat, gem.lng], { icon }).addTo(kurdMapMarkersLayer);
        marker.on("click", () => showMapGemPreview(gem));
      });
    }
    grid.innerHTML = GEM_PLACES_DATA.map(gem => {
      const gt = gem[lang] || gem.ku;
      return `
        <div class="map-pin-card">
          <img src="${gem.image}" alt="${gt.name}" loading="lazy">
          <div class="map-pin-body">
            <h4>💎 ${gt.name}</h4>
            <p>${gt.desc.slice(0, 75)}...</p>
            <button type="button" class="btn-primary" style="width: 100%; justify-content: center; padding: 8px; font-size: 0.78rem;" onclick="openGemPlacesView()">
              ${typeof getT === "function" ? getT("gemReadMore") : "زیاتر بخوێنەوە"}
            </button>
          </div>
        </div>
      `;
    }).join("");
    return;
  }

  let cabins = (appState.cabins || []).filter(c => {
    if (mapPriceFilter === "under50") return Number(c.price) <= 50000;
    if (mapPriceFilter === "vip") return Boolean(c.isVip);
    return true;
  });

  if (kurdMapMarkersLayer && typeof L !== "undefined") {
    cabins.forEach(c => {
      const [lat, lng] = parseCabinCoords(c);
      const priceLabel = `IQD ${Number(c.price).toLocaleString()}`;
      const icon = L.divIcon({
        className: "custom-price-pin",
        html: `<div class="price-map-marker ${c.isVip ? "vip" : ""}">${priceLabel}</div>`,
        iconSize: [96, 30]
      });
      const marker = L.marker([lat, lng], { icon }).addTo(kurdMapMarkersLayer);
      marker.on("click", () => showMapCabinPreview(c));
    });
  }

  grid.innerHTML = cabins.map(rawCabin => {
    const c = (typeof getCabinTranslated === "function") ? getCabinTranslated(rawCabin) : rawCabin;
    const regName = typeof getRegionTranslated === "function" ? getRegionTranslated(c.region) : c.region;
    return `
      <div class="map-pin-card">
        <img src="${c.image}" alt="${c.name}" loading="lazy">
        <div class="map-pin-body">
          <h4>${c.name}</h4>
          <p>📍 ${regName} • ${Number(c.price).toLocaleString()} IQD</p>
          <div style="display: flex; gap: 8px;">
            <a href="${c.locationUrl || "#"}" target="_blank" rel="noopener" class="btn-secondary" style="flex: 1; text-align: center; padding: 7px; font-size: 0.75rem; border-radius: 10px;">
              Google Maps ↗
            </a>
            <button type="button" class="btn-primary" style="flex: 1; justify-content: center; padding: 7px; font-size: 0.75rem;" onclick="openDetailsModal('${c.id}')">
              ${typeof getT === "function" ? getT("details") : "وردەکاری"}
            </button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function showMapCabinPreview(rawCabin) {
  const cabin = (typeof getCabinTranslated === "function") ? getCabinTranslated(rawCabin) : rawCabin;
  const el = document.getElementById("map-selected-preview");
  if (!el) return;
  const regName = typeof getRegionTranslated === "function" ? getRegionTranslated(cabin.region) : cabin.region;
  el.innerHTML = `
    <img src="${cabin.image}" alt="${cabin.name}" style="width: 64px; height: 64px; border-radius: 12px; object-fit: cover;">
    <div style="flex: 1;">
      <strong style="display: block; color: #fff; font-size: 0.9rem;">${cabin.name}</strong>
      <span style="font-size: 0.76rem; color: #7dd3fc;">📍 ${regName} • ${Number(cabin.price).toLocaleString()} IQD</span>
    </div>
    <button type="button" class="btn-primary" style="padding: 8px 12px; font-size: 0.76rem;" onclick="openBookingModal('${cabin.id}')">
      ${typeof getT === "function" ? getT("bookNow") : "حجزکردن"}
    </button>
  `;
  el.classList.remove("hidden");
}

function showMapGemPreview(gem) {
  const el = document.getElementById("map-selected-preview");
  const lang = getActiveLang();
  const gt = gem[lang] || gem.ku;
  if (!el) return;
  el.innerHTML = `
    <img src="${gem.image}" alt="${gt.name}" style="width: 64px; height: 64px; border-radius: 12px; object-fit: cover;">
    <div style="flex: 1;">
      <strong style="display: block; color: #fff; font-size: 0.9rem;">💎 ${gt.name}</strong>
      <span style="font-size: 0.76rem; color: #cbd5e1;">${gt.desc.slice(0, 55)}...</span>
    </div>
    <button type="button" class="btn-primary" style="padding: 8px 12px; font-size: 0.76rem;" onclick="openGemPlacesView()">
      ${typeof getT === "function" ? getT("gemReadMore") : "زیاتر بخوێنەوە"}
    </button>
  `;
  el.classList.remove("hidden");
}

// ==================== ٦. بەشی ڤیدیۆی ڕیلز (TIKTOK-STYLE VERTICAL VIDEO PLAYER) ====================
let reelsMuted = true;

function renderReelsView() {
  const stage = document.getElementById("reels-vertical-stage");
  if (!stage) return;
  const lang = getActiveLang();
  const btnLabel = typeof getT === "function" ? getT("reelsViewPlaceBtn") : "شوێنەکە ببینە";

  stage.innerHTML = KURD_STORIES.map((story, idx) => {
    const t = story[lang] || story.ku;
    const regName = typeof getRegionTranslated === "function" ? getRegionTranslated(story.region) : story.region;
    return `
      <div class="reel-vslide" data-reel-idx="${idx}">
        <video
          class="reel-vmedia"
          src="${story.videoUrl}"
          poster="${story.image}"
          playsinline
          loop
          ${reelsMuted ? "muted" : ""}
          onclick="toggleReelVideoPlay(this)">
        </video>
        <div class="reel-voverlay"></div>
        <span class="reel-play-pill">🎬 ${regName}</span>

        <div class="reel-side-actions">
          <button type="button" class="reel-side-btn" onclick="toggleReelsMute(this)" title="دەنگ">
            ${reelsMuted ? "🔇" : "🔊"}
          </button>
          <button type="button" class="reel-side-btn" onclick="toggleReelBookmark('${story.cabinId}', this)" title="هەڵگرتن">
            🔖
          </button>
          <button type="button" class="reel-side-btn" onclick="shareCabin('${story.cabinId}')" title="هاوبەشکردن">
            🔗
          </button>
        </div>

        <div class="reel-bottom-bar">
          <div class="reel-author-chip">
            <img src="${story.image}" alt="${t.title}" class="reel-author-thumb">
            <div class="reel-author-meta">
              <strong>${t.title}</strong>
              <span>${t.caption.slice(0, 48)}...</span>
            </div>
          </div>
          <button type="button" class="reel-view-place-btn" onclick="openReelPlaceDetails('${story.cabinId}', '${story.region}')">
            ${btnLabel}
          </button>
        </div>
      </div>
    `;
  }).join("");

  setupReelsAutoPlayObserver();
}

function setupReelsAutoPlayObserver() {
  const stage = document.getElementById("reels-vertical-stage");
  if (!stage || !("IntersectionObserver" in window)) return;
  const videos = stage.querySelectorAll("video");
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const vid = entry.target;
      if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });
  }, { root: stage, threshold: [0.6] });

  videos.forEach(v => obs.observe(v));
}

function toggleReelVideoPlay(videoEl) {
  if (!videoEl) return;
  if (videoEl.paused) videoEl.play().catch(() => {});
  else videoEl.pause();
}

function toggleReelsMute() {
  reelsMuted = !reelsMuted;
  document.querySelectorAll("#reels-vertical-stage video").forEach(v => {
    v.muted = reelsMuted;
  });
  document.querySelectorAll("#reels-vertical-stage .reel-side-btn:first-child").forEach(b => {
    b.textContent = reelsMuted ? "🔇" : "🔊";
  });
}

function toggleReelBookmark(cabinId, btnEl) {
  if (typeof toggleFavorite === "function") toggleFavorite(cabinId);
  if (btnEl) btnEl.textContent = "❤️";
}

function openReelPlaceDetails(cabinId, region) {
  if (cabinId && typeof openDetailsModal === "function") {
    openDetailsModal(cabinId);
  } else {
    filterRegionFromStory(region);
  }
}

function openReelViewer(index = 0) {
  const modal = document.getElementById("reels-viewer-modal");
  const content = document.getElementById("reels-viewer-content");
  if (!modal || !content) return;

  const lang = getActiveLang();
  activeReelIndex = (index + KURD_STORIES.length) % KURD_STORIES.length;
  const story = KURD_STORIES[activeReelIndex];
  const t = story[lang] || story.ku;
  const regName = typeof getRegionTranslated === "function" ? getRegionTranslated(story.region) : story.region;

  content.innerHTML = `
    <div class="reel-feed-card" style="height: 390px;">
      <img src="${story.image}" alt="${t.title}">
      <div class="reel-feed-overlay">
        <span class="featured-pill-badge" style="margin-bottom: 10px;">📍 ${regName}</span>
        <h3>${t.title}</h3>
        <p>${t.caption}</p>
        <div style="display: flex; gap: 8px;">
          <button type="button" class="btn-primary" style="flex: 1; justify-content: center;" onclick="closeModal('reels-viewer-modal'); filterRegionFromStory('${story.region}')">
            ${typeof getT === "function" ? getT("reelsViewRegionBtn") : "بینینی کەپرەکان"}
          </button>
          <button type="button" class="btn-secondary" style="padding: 10px 14px;" onclick="openReelViewer(${activeReelIndex + 1})">
            ◀
          </button>
        </div>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");
}

function filterRegionFromStory(region) {
  switchBottomTab("home");
  const select = document.getElementById("filter-region");
  if (select) {
    select.value = region;
    if (typeof applyFilters === "function") applyFilters();
  }
  document.getElementById("cabins-container")?.scrollIntoView({ behavior: "smooth" });
}

// ==================== ٧. شوێنە نایابەکان (GEM PLACES VIEW) ====================
function renderGemPlacesView() {
  const listEl = document.getElementById("gem-places-list");
  if (!listEl) return;

  const lang = getActiveLang();
  const query = (document.getElementById("gem-places-search")?.value || "").trim().toLowerCase();
  const carNormalText = typeof getT === "function" ? getT("gemCarNormal") : "ئۆتۆمبێلی ئاسایی";
  const carSuvText = typeof getT === "function" ? getT("gemCarSuv") : "دەبڵ ئەکسل (4×4)";
  const roadAsphaltText = typeof getT === "function" ? getT("gemRoadAsphalt") : "ڕێگای قیڕتاو";
  const roadMixedText = typeof getT === "function" ? getT("gemRoadMixed") : "ڕێگای تێکەڵ / خۆڵ";

  const filtered = GEM_PLACES_DATA.filter(g => {
    const gt = g[lang] || g.ku;
    return !query || gt.name.toLowerCase().includes(query) || gt.desc.toLowerCase().includes(query);
  });

  listEl.innerHTML = filtered.map(gem => {
    const gt = gem[lang] || gem.ku;
    const isFav = gemFavorites.has(gem.id);
    const carLabel = gem.carType === "suv_4x4" ? `🚙 ${carSuvText}` : `🚗 ${carNormalText}`;
    const roadLabel = gem.roadType === "mixed" ? `⛰️ ${roadMixedText}` : `🛣️ ${roadAsphaltText}`;

    return `
      <div class="gem-card">
        <div class="gem-card-media">
          <img src="${gem.image}" alt="${gt.name}" loading="lazy">
          <button type="button" class="gem-fav-btn" onclick="toggleGemFavorite('${gem.id}')">${isFav ? "❤️" : "🤍"}</button>
        </div>
        <div class="gem-card-body">
          <div>
            <h3>${gt.name}</h3>
            <p>${gt.desc}</p>
          </div>
          <div class="gem-road-badges">
            <span class="gem-road-pill">${carLabel}</span>
            <span class="gem-road-pill">${roadLabel}</span>
            <a href="https://www.google.com/maps/search/?api=1&query=${gem.lat},${gem.lng}" target="_blank" rel="noopener" class="gem-road-pill" style="color: #7dd3fc;">
              📍 Maps ↗
            </a>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function toggleGemFavorite(gemId) {
  if (gemFavorites.has(gemId)) gemFavorites.delete(gemId);
  else gemFavorites.add(gemId);
  localStorage.setItem("kurd_cabin_gem_favs", JSON.stringify([...gemFavorites]));
  renderGemPlacesView();
}

// ==================== ٨. بەشی تۆمارەکان (BOOKINGS VIEW) ====================
function setBookingsStatusFilter(status, btnEl) {
  activeBookingsStatus = status;
  document.querySelectorAll("#bookings-status-pills .region-pill").forEach(p => p.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");
  renderBookingsView();
}

function renderBookingsView() {
  const listEl = document.getElementById("bookings-view-list");
  if (!listEl || typeof appState === "undefined") return;

  const query = (document.getElementById("bookings-view-search")?.value || "").trim().toLowerCase();
  const allBookings = (typeof getMyPersonalBookings === "function") ? getMyPersonalBookings() : [];

  const filtered = allBookings.filter(b => {
    const statusStr = (b.paymentStatus || "").toLowerCase();
    let matchStatus = true;
    if (activeBookingsStatus === "paid") matchStatus = statusStr.includes("پارەدراو");
    else if (activeBookingsStatus === "approved") matchStatus = statusStr.includes("پەسەندکراو");
    else if (activeBookingsStatus === "pending") matchStatus = statusStr.includes("چاوەڕوان");

    const matchQuery = !query || (b.cabinName || "").toLowerCase().includes(query) || (b.cabinRegion || "").toLowerCase().includes(query) || (b.id || "").toLowerCase().includes(query);
    return matchStatus && matchQuery;
  });

  if (filtered.length === 0) {
    const emptyTitle = typeof getT === "function" ? getT("bookingsEmptyTitle") : "تۆمارەکان";
    const emptyDesc = typeof getT === "function" ? getT("bookingsEmptyDesc") : "هیچ داواکارییەک نەدۆزرایەوە";
    listEl.innerHTML = `
      <div class="bookings-empty-card">
        <div class="bookings-empty-icon">🎟️</div>
        <h3 style="color: #fff; margin-bottom: 6px;">${emptyTitle}</h3>
        <p style="color: #94a3b8; font-size: 0.88rem;">${emptyDesc}</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = filtered.map(b => `
    <div class="booking-ticket-card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <strong style="color: #fff; font-size: 0.98rem;">${b.cabinName}</strong>
        <span class="term-badge" style="margin: 0;">${b.paymentStatus || "چاوەڕوان"}</span>
      </div>
      <p style="color: #94a3b8; font-size: 0.82rem; margin-bottom: 10px;">
        📍 ${b.cabinRegion || ""} • 📅 ${b.bookingDate || ""} • 👥 ${b.guestsCount || 4} • 💵 ${Number(b.totalPrice || 0).toLocaleString()} IQD
      </p>
      <div style="display: flex; gap: 8px; justify-content: flex-end;">
        <button type="button" class="btn-secondary" style="padding: 7px 12px; font-size: 0.78rem; border-radius: 10px;" onclick="viewBookingReceiptById('${b.id}')">
          🧾 ${typeof getT === "function" ? getT("receiptTitle") : "پسوولە"}
        </button>
      </div>
    </div>
  `).join("");
}

function viewBookingReceiptById(bookingId) {
  const b = (appState.bookings || []).find(x => x.id === bookingId);
  if (b && typeof showBookingReceipt === "function") {
    showBookingReceipt(b);
  } else if (typeof openMyBookingsModal === "function") {
    openMyBookingsModal();
  }
}

// ==================== ٩. بەشی پڕۆفایل (TRIPAL-STYLE PROFILE HUB) ====================
function renderProfileView() {
  if (typeof appState === "undefined") return;
  const tourist = appState.currentTourist;
  const lang = getActiveLang();

  const nameEl = document.getElementById("pv-user-name");
  const avatarEl = document.getElementById("pv-avatar-initials");
  const tierEl = document.getElementById("pv-user-tier");
  const pointsEl = document.getElementById("pv-stat-points");
  const favsEl = document.getElementById("pv-stat-favs");
  const bookingsEl = document.getElementById("pv-stat-bookings");
  const tripsEl = document.getElementById("pv-stat-trips");
  const levelBadgeEl = document.getElementById("pv-level-badge");
  const levelProgEl = document.getElementById("pv-level-progress");
  const langValEl = document.getElementById("pv-lang-value");
  const authTextEl = document.getElementById("pv-auth-action-text");

  const points = tourist ? (tourist.points || 100) : 100;
  const bookingsCount = (typeof getMyPersonalBookings === "function") ? getMyPersonalBookings().length : 0;
  const favsCount = (appState.favorites || []).length;

  if (nameEl) nameEl.textContent = tourist ? tourist.name : (typeof getT === "function" ? getT("profileGuestName") : "گەشتیاری خۆشەویست");
  if (avatarEl) {
    if (tourist && tourist.avatar) {
      avatarEl.innerHTML = `<img src="${tourist.avatar}" alt="${tourist.name}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
    } else {
      avatarEl.textContent = tourist && tourist.name ? tourist.name.trim().charAt(0).toUpperCase() : "K";
    }
  }
  if (pointsEl) pointsEl.textContent = points;
  if (favsEl) favsEl.textContent = favsCount;
  if (bookingsEl) bookingsEl.textContent = bookingsCount;
  if (tripsEl) tripsEl.textContent = bookingsCount;

  if (tierEl) {
    if (points >= 300) tierEl.textContent = typeof getT === "function" ? getT("touristTierGold") : "👑 VIP";
    else if (points >= 180) tierEl.textContent = typeof getT === "function" ? getT("touristTierSilver") : "🥈 Silver";
    else tierEl.textContent = typeof getT === "function" ? getT("touristTierBronze") : "🌿 Bronze";
  }

  const level = Math.floor(points / 100) + 1;
  const pct = Math.min(100, (points % 100) || 25);
  if (levelBadgeEl) levelBadgeEl.textContent = `Level ${level} • ${points} XP`;
  if (levelProgEl) levelProgEl.style.width = `${pct}%`;

  if (langValEl) langValEl.textContent = lang === "en" ? "English (EN)" : (lang === "ar" ? "العربية (AR)" : "کوردی (KU)");
  if (authTextEl) {
    authTextEl.textContent = tourist
      ? (typeof getT === "function" ? getT("profileMenuLogout") : "دەرچوون")
      : (typeof getT === "function" ? getT("profileMenuLogin") : "چوونەژوورەوە");
  }
}

function handleProfileEditClick() {
  openEditProfileView();
}

function openEditProfileView() {
  closeAllOpenModalsFast();
  document.querySelectorAll(".view-section").forEach(v => v.classList.remove("active"));
  document.getElementById("edit-profile-view")?.classList.add("active");

  const tourist = (typeof appState !== "undefined" && appState.currentTourist) ? appState.currentTourist : null;
  const extras = JSON.parse(localStorage.getItem("kurd_cabin_profile_extras") || "{}");

  const fullName = tourist ? tourist.name : (extras.fullName || "");
  const username = extras.username || (tourist ? (tourist.username || tourist.phone) : "");
  const bio = extras.bio || "";
  const city = tourist ? (tourist.city || "سلێمانی") : (extras.city || "سلێمانی");
  const phone = tourist ? tourist.phone : (extras.phone || "+964 770 842 5532");

  document.getElementById("ep-username-input").value = username;
  document.getElementById("ep-fullname-input").value = fullName;
  document.getElementById("ep-bio-input").value = bio;
  document.getElementById("ep-city-input").value = city;
  document.getElementById("ep-method-phone-val").textContent = phone;

  const emailValEl = document.getElementById("ep-method-email-val");
  const emailBtnEl = document.getElementById("ep-email-action-btn");
  if (extras.email) {
    emailValEl.textContent = extras.email;
    emailBtnEl.textContent = typeof getT === "function" ? getT("editConnectedBadge") : "✓";
  }

  const googleValEl = document.getElementById("ep-method-google-val");
  const googleBtnEl = document.getElementById("ep-google-action-btn");
  if (extras.googleEmail) {
    googleValEl.textContent = extras.googleEmail;
    googleBtnEl.textContent = typeof getT === "function" ? getT("editConnectedBadge") : "✓";
  }

  const avatarImg = document.getElementById("ep-avatar-img");
  const avatarLetter = document.getElementById("ep-avatar-letter");
  const savedAvatar = (tourist && tourist.avatar) || extras.avatar || "";
  if (savedAvatar) {
    avatarImg.src = savedAvatar;
    avatarImg.classList.remove("hidden");
    avatarLetter.classList.add("hidden");
  } else {
    avatarImg.classList.add("hidden");
    avatarLetter.classList.remove("hidden");
    avatarLetter.textContent = fullName ? fullName.trim().charAt(0).toUpperCase() : "K";
  }

  window.scrollTo({ top: 0, behavior: "instant" });
}

async function handleEditProfileAvatarUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const applyDataUrl = (dataUrl) => {
    const extras = JSON.parse(localStorage.getItem("kurd_cabin_profile_extras") || "{}");
    extras.avatar = dataUrl;
    localStorage.setItem("kurd_cabin_profile_extras", JSON.stringify(extras));

    if (typeof appState !== "undefined" && appState.currentTourist) {
      appState.currentTourist.avatar = dataUrl;
      localStorage.setItem("kurd_cabin_current_tourist", JSON.stringify(appState.currentTourist));
    }
    const avatarImg = document.getElementById("ep-avatar-img");
    const avatarLetter = document.getElementById("ep-avatar-letter");
    if (avatarImg && avatarLetter) {
      avatarImg.src = dataUrl;
      avatarImg.classList.remove("hidden");
      avatarLetter.classList.add("hidden");
    }
    renderProfileView();
  };

  if (typeof window.compressImageFile === "function") {
    const compressed = await window.compressImageFile(file, 480, 0.82);
    if (compressed) {
      applyDataUrl(compressed);
      return;
    }
  }
  const reader = new FileReader();
  reader.onload = () => applyDataUrl(reader.result);
  reader.readAsDataURL(file);
}

function promptLinkLoginMethod(method) {
  const lang = getActiveLang();
  const promptText = method === "email"
    ? (lang === "en" ? "Enter your email address to link:" : (lang === "ar" ? "أدخل بريدك الإلكتروني لربطه بالحساب:" : "ئیمەیڵەکەت بنووسە بۆ بەستنەوەی بە هەژمار:"))
    : (lang === "en" ? "Enter your Gmail / Google account:" : (lang === "ar" ? "أدخل حساب Gmail / Google الخاص بك:" : "ئیمەیڵی Googleـەکەت بنووسە:"));
  const val = window.prompt(promptText);
  if (!val || !val.includes("@")) return;

  const extras = JSON.parse(localStorage.getItem("kurd_cabin_profile_extras") || "{}");
  if (method === "email") extras.email = val.trim();
  else extras.googleEmail = val.trim();
  localStorage.setItem("kurd_cabin_profile_extras", JSON.stringify(extras));
  openEditProfileView();
  if (typeof showToast === "function") showToast(lang === "en" ? "Linked successfully ✅" : (lang === "ar" ? "تم الربط بنجاح ✅" : "بە سەرکەوتوویی بەسترایەوە ✅"));
}

function saveTripalEditProfile() {
  const username = document.getElementById("ep-username-input")?.value.trim() || "";
  const fullName = document.getElementById("ep-fullname-input")?.value.trim() || "";
  const bio = document.getElementById("ep-bio-input")?.value.trim() || "";
  const city = document.getElementById("ep-city-input")?.value || "سلێمانی";

  const extras = JSON.parse(localStorage.getItem("kurd_cabin_profile_extras") || "{}");
  extras.username = username;
  extras.fullName = fullName;
  extras.bio = bio;
  extras.city = city;
  localStorage.setItem("kurd_cabin_profile_extras", JSON.stringify(extras));

  if (typeof appState !== "undefined" && appState.currentTourist) {
    if (fullName) appState.currentTourist.name = fullName;
    appState.currentTourist.city = city;
    appState.currentTourist.username = username;
    appState.currentTourist.bio = bio;
    localStorage.setItem("kurd_cabin_current_tourist", JSON.stringify(appState.currentTourist));
    if (typeof updateTouristAuthUI === "function") updateTouristAuthUI();
  }

  renderProfileView();
  switchBottomTab("profile");
  if (typeof showToast === "function") {
    showToast(typeof getT === "function" ? getT("touristUpdatedToast") : "پاشەکەوت کرا ✅");
  }
}

function handleProfileAuthAction() {
  if (typeof appState !== "undefined" && appState.currentTourist && typeof logoutTourist === "function") {
    logoutTourist();
    renderProfileView();
  } else if (typeof openTouristAuthModal === "function") {
    openTouristAuthModal("login");
  }
}

function sharePlatformInvite() {
  const lang = getActiveLang();
  const msg = lang === "en"
    ? "Discover and book the best riverside cabins & resorts across Kurdistan with Kurd Cabin!"
    : (lang === "ar"
      ? "اكتشف واحجز أجمل الكبائن والمصايف في كوردستان عبر منصة كورد كابن!"
      : "باشترین کەپر و سەیرانگاکانی کوردستان لە ڕێگەی کورد کەپر حجز بکە!");
  if (navigator.share) {
    navigator.share({ title: "Kurd Cabin", text: msg, url: window.location.href }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(window.location.href).then(() => {
      if (typeof showToast === "function") {
        showToast(lang === "en" ? "Invite link copied — share it with friends! ✅" : (lang === "ar" ? "تم نسخ رابط الدعوة لمشاركته مع أصدقائك ✅" : "لینکی بانگێشتنامە کۆپی کرا بۆ هاوبەشکردن ✅"));
      }
    });
  }
}

// گۆڕینی ڕووخسار (System / Light / Dark Mode)
function initSavedThemeAppearance() {
  const saved = localStorage.getItem("kurd_cabin_appearance") || "system";
  applyThemeAppearanceMode(saved);

  if (window.matchMedia && !window.__themeMediaBound) {
    window.__themeMediaBound = true;
    window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
      const current = localStorage.getItem("kurd_cabin_appearance") || "system";
      if (current === "system") applyThemeAppearanceMode("system");
    });
  }
}

function applyThemeAppearanceMode(mode) {
  let useLight = false;
  if (mode === "light") useLight = true;
  else if (mode === "system" && window.matchMedia) {
    useLight = window.matchMedia("(prefers-color-scheme: light)").matches;
  }
  document.body.classList.toggle("light-theme", useLight);
  updateAppearanceLabel(mode);
  syncAppearanceModalChecks(mode);
}

function openAppearanceModal() {
  const current = localStorage.getItem("kurd_cabin_appearance") || "system";
  syncAppearanceModalChecks(current);
  document.getElementById("appearance-modal")?.classList.remove("hidden");
}

function setThemeAppearance(mode) {
  localStorage.setItem("kurd_cabin_appearance", mode);
  applyThemeAppearanceMode(mode);
  if (typeof closeModal === "function") closeModal("appearance-modal");
}

function syncAppearanceModalChecks(mode) {
  document.querySelectorAll("#appearance-modal .appearance-option-row").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-mode") === mode);
  });
}

function updateAppearanceLabel(mode) {
  const el = document.getElementById("pv-theme-value");
  if (!el) return;
  const key = mode === "light" ? "appearanceLight" : (mode === "dark" ? "appearanceDark" : "appearanceSystem");
  el.setAttribute("data-i18n", key);
  if (typeof getT === "function") el.textContent = getT(key);
}

// ==================== ١٠. پلانکردنی گەشت (FULL STRUCTURED TRIP PLANNER) ====================
function openTripPlannerModal() {
  const modal = document.getElementById("trip-planner-modal");
  if (modal) {
    modal.classList.remove("hidden");
    generateTripPlan();
  }
}

function generateTripPlan() {
  const resultsEl = document.getElementById("trip-planner-results");
  if (!resultsEl || typeof appState === "undefined") return;

  const lang = getActiveLang();
  const region = document.getElementById("planner-region")?.value || "گشت ناوچەکان";
  const guests = Number(document.getElementById("planner-guests")?.value || 4);
  const style = document.getElementById("planner-style")?.value || "family";
  const duration = Number(document.getElementById("planner-duration")?.value || 1);
  const budget = Number(document.getElementById("planner-budget")?.value || 60000);

  let matches = (appState.cabins || []).filter(c => {
    const matchRegion = region === "گشت ناوچەکان" || c.region === region;
    const matchCap = (c.capacity || 8) >= guests;
    const matchPrice = (c.price || 50000) <= budget;
    return matchRegion && matchCap && matchPrice;
  });

  if (matches.length === 0) matches = (appState.cabins || []).slice(0, 2);

  const mainCabin = (typeof getCabinTranslated === "function") ? getCabinTranslated(matches[0]) : matches[0];
  const regName = typeof getRegionTranslated === "function" ? getRegionTranslated(mainCabin.region) : mainCabin.region;
  const bookTxt = typeof getT === "function" ? getT("bookNow") : "حجزکردن";

  const styleActivity = lang === "en"
    ? (style === "adventure" ? "nature hiking and canyon photography" : style === "friends" ? "group swimming and riverside BBQ" : "relaxing family seating, wood-fire tea, and safe shallow water for kids")
    : lang === "ar"
      ? (style === "adventure" ? "جولة استكشافية في الطبيعة والتصوير الجبلي" : style === "friends" ? "شواء سمك وكباب وسباحة جماعية" : "جلسة عائلية هادئة مع شاي على الحطب ومكان آمن للأطفال")
      : (style === "adventure" ? "گەشتی شاخاوی و وێنەگرتن لە سروشتی ناوچەکە" : style === "friends" ? "مەلەوانی و برژاندنی ماسی و کەباب لەسەر مەنقەڵ" : "دانیشتنێکی ئارامی خێزانی و چای دارین لەسەر ئاو");

  const day2Html = duration === 2 ? (lang === "en" ? `
    <div class="plan-step-row"><span>🌅 Day 2 (09:00):</span> Enjoy traditional Kurdish breakfast, then explore a nearby <strong onclick="closeModal('trip-planner-modal'); openGemPlacesView()" style="color:#38bdf8;cursor:pointer;">Hidden Gem</strong> before heading home.</div>
  ` : lang === "ar" ? `
    <div class="plan-step-row"><span>🌅 اليوم الثاني (09:00):</span> فطور كوردي تقليدي ثم زيارة إحدى <strong onclick="closeModal('trip-planner-modal'); openGemPlacesView()" style="color:#38bdf8;cursor:pointer;">الأماكن المميزة (Gem Places)</strong> القريبة والعودة عصراً.</div>
  ` : `
    <div class="plan-step-row"><span>🌅 ڕۆژی دووەم (٠٩:٠٠):</span> نانی بەیانی کوردەواری و سەردانی یەکێک لە <strong onclick="closeModal('trip-planner-modal'); openGemPlacesView()" style="color:#38bdf8;cursor:pointer;">شوێنە نایابەکان (Gem Places)</strong>ـی نزیک، پاشان گەڕانەوە.</div>
  `) : "";

  const planTimelineHtml = lang === "en" ? `
    <div style="background: rgba(56,189,248,0.08); border: 1px solid rgba(56,189,248,0.28); border-radius: 16px; padding: 14px; margin-bottom: 14px;">
      <h4 style="color: #7dd3fc; font-size: 0.95rem; margin-bottom: 10px;">🗓️ Your ${duration === 2 ? "2-Day" : "1-Day"} Itinerary for ${regName}:</h4>
      <div style="display: flex; flex-direction: column; gap: 8px; font-size: 0.82rem; color: #e2e8f0; line-height: 1.6;">
        <div><span>🕗 08:30 AM:</span> Depart toward <strong>${regName}</strong> with a short scenic coffee stop on the way.</div>
        <div><span>🕛 11:00 AM:</span> Check in to <strong>${mainCabin.name}</strong> (${styleActivity}).</div>
        <div><span>🌇 05:30 PM:</span> Wood-fire tea & sunset photos before preparing to return.</div>
        ${day2Html}
        <div style="margin-top: 4px; padding-top: 8px; border-top: 1px dashed rgba(255,255,255,0.15); color: #34d399;">
          🎒 <strong>Packing List:</strong> ID card, kids' life vests, power bank, charcoal & light jacket.
        </div>
      </div>
    </div>
  ` : lang === "ar" ? `
    <div style="background: rgba(56,189,248,0.08); border: 1px solid rgba(56,189,248,0.28); border-radius: 16px; padding: 14px; margin-bottom: 14px;">
      <h4 style="color: #7dd3fc; font-size: 0.95rem; margin-bottom: 10px;">🗓️ برنامج رحلتك المتكامل إلى ${regName} (${duration === 2 ? "يومان" : "يوم واحد"}):</h4>
      <div style="display: flex; flex-direction: column; gap: 8px; font-size: 0.82rem; color: #e2e8f0; line-height: 1.6;">
        <div><span>🕗 08:30 صباحاً:</span> الانطلاق نحو <strong>${regName}</strong> والتوقف لاستراحة قصيرة وتناول القهوة في الطريق.</div>
        <div><span>🕛 11:00 صباحاً:</span> استلام كابينة <strong>${mainCabin.name}</strong> (${styleActivity}).</div>
        <div><span>🌇 05:30 مساءً:</span> شرب الشاي على الحطب ومشاهدة الغروب قبل التجهز للعودة.</div>
        ${day2Html}
        <div style="margin-top: 4px; padding-top: 8px; border-top: 1px dashed rgba(255,255,255,0.15); color: #34d399;">
          🎒 <strong>قائمة التحضير:</strong> بطاقة هوية، سترة نجاة للأطفال، شاحن متنقل، وفحم شواء.
        </div>
      </div>
    </div>
  ` : `
    <div style="background: rgba(56,189,248,0.08); border: 1px solid rgba(56,189,248,0.28); border-radius: 16px; padding: 14px; margin-bottom: 14px;">
      <h4 style="color: #7dd3fc; font-size: 0.95rem; margin-bottom: 10px;">🗓️ بەرنامەی ڕێکخراوی گەشتەکەت بۆ ${regName} (${duration === 2 ? "٢ ڕۆژ" : "١ ڕۆژ"}):</h4>
      <div style="display: flex; flex-direction: column; gap: 8px; font-size: 0.82rem; color: #e2e8f0; line-height: 1.6;">
        <div><span>🕗 ٠٨:٣٠ بەیانی:</span> بەڕێکەوتن بەرەو <strong>${regName}</strong> بە سەیارە و وەستانی کورت لە ڕێگا بۆ قاوە و دیمەنی سروشت.</div>
        <div><span>🕛 ١١:٠٠ نیوەڕۆ:</span> وەرگرتنی کەپری <strong>${mainCabin.name}</strong> (${styleActivity}).</div>
        <div><span>🌇 ٠٥:٣٠ ئێوارە:</span> چای سەر خەڵوز، وێنەگرتنی خۆرئاوابوون و ئامادەکاری بۆ گەڕانەوە.</div>
        ${day2Html}
        <div style="margin-top: 4px; padding-top: 8px; border-top: 1px dashed rgba(255,255,255,0.15); color: #34d399;">
          🎒 <strong>لیستی پێداویستی:</strong> هێلەکی مەلەوانی بۆ منداڵ، پاوەربانک، خەڵوز و جلوبەرگی زیادە.
        </div>
      </div>
    </div>
  `;

  resultsEl.innerHTML = `
    ${planTimelineHtml}
    <div style="display: flex; flex-direction: column; gap: 10px;">
      ${matches.slice(0, 3).map(rawC => {
        const c = (typeof getCabinTranslated === "function") ? getCabinTranslated(rawC) : rawC;
        const cReg = typeof getRegionTranslated === "function" ? getRegionTranslated(c.region) : c.region;
        return `
          <div style="display: flex; gap: 12px; align-items: center; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); border-radius: 14px; padding: 10px;">
            <img src="${c.image}" alt="${c.name}" style="width: 68px; height: 68px; border-radius: 10px; object-fit: cover;">
            <div style="flex: 1;">
              <strong style="display: block; color: #fff; font-size: 0.9rem;">${c.name}</strong>
              <span style="font-size: 0.78rem; color: #cbd5e1;">📍 ${cReg} • 👥 ${c.capacity} • 💵 ${Number(c.price).toLocaleString()} IQD</span>
            </div>
            <button type="button" class="btn-primary" style="padding: 8px 12px; font-size: 0.78rem;" onclick="closeModal('trip-planner-modal'); openBookingModal('${c.id}')">
              ${bookTxt}
            </button>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

// ==================== ١١. بەڕێوەبردنی تایبەتی خاوەن کەپرەکان لەلایەن بەڕێوەبەرەوە ====================
function copySecretOwnerPortalLink() {
  const link = window.location.origin + window.location.pathname + "#owner";
  if (navigator.clipboard) {
    navigator.clipboard.writeText(link).then(() => {
      if (typeof showToast === "function") {
        showToast("لینکی تایبەتی پۆرتالی خاوەن کەپر کۆپی کرا! دەتوانیت بۆ خاوەن کەپرەکانی بنێریت ✅");
      }
    });
  }
}

function openAdminOwnerPortalDirectly() {
  if (typeof openOwnerAuthModal === "function") openOwnerAuthModal("register");
}

function adminCreateOwnerProfile(event) {
  event.preventDefault();
  if (typeof appState === "undefined") return;

  const name = document.getElementById("admin-new-owner-name")?.value.trim();
  const phone = document.getElementById("admin-new-owner-phone")?.value.trim();
  const password = document.getElementById("admin-new-owner-pass")?.value.trim();
  const fibAccount = document.getElementById("admin-new-owner-fib")?.value.trim();
  if (!name || !phone || !password) return;

  const newOwner = {
    id: "owner-" + Date.now(),
    name,
    phone,
    password,
    region: "دووکان",
    fibAccount: fibAccount || "FIB-KURD-2026",
    fastPayAccount: phone,
    totalEarnings: 0,
    hostedGuestsCount: 0,
    rating: 5.0
  };

  appState.owners = appState.owners || [];
  appState.owners.push(newOwner);
  localStorage.setItem("kurd_cabin_registered_owners", JSON.stringify(appState.owners));
  if (window.KurdCabinAPI && window.KurdCabinAPI.isBackendAvailable) {
    window.KurdCabinAPI.ownerRegister(newOwner).catch(e => console.warn(e));
  }
  event.target.reset();
  if (typeof showToast === "function") {
    showToast(`پڕۆفایلی (${name}) بە سەرکەوتوویی دروستکرا! ژمارە: ${phone} ✅`);
  }
}

// ==================== ١١. شەفافیەتی کرێی خزمەتگوزاری لەگەڵ خاوەن کەپرەکان ====================
function syncOwnerTransparencyNotice() {
  if (typeof appState === "undefined" || !appState.studentSettings) return;
  const settings = appState.studentSettings;
  const lang = getActiveLang();
  const isPercent = settings.commissionType === "percent";
  const pct = Number(settings.commissionPercent) || 10;
  const fixed = Number(settings.commissionPerBooking) || 5000;

  const badgeEl = document.getElementById("owner-active-fee-badge");
  const descEl = document.getElementById("owner-active-fee-desc");
  const regSummaryEl = document.getElementById("owner-reg-fee-summary");

  if (lang === "en") {
    if (isPercent) {
      if (badgeEl) badgeEl.textContent = `${pct}% per booking`;
      if (descEl) descEl.textContent = `For each confirmed booking, only ${pct}% is collected as a confirmation deposit & service fee from the traveler — the rest goes directly to you.`;
      if (regSummaryEl) regSummaryEl.innerHTML = `Listing is 100% free. For each confirmed booking, only <strong>${pct}%</strong> is taken as a service fee; the remainder is yours directly.`;
    } else {
      if (badgeEl) badgeEl.textContent = `${fixed.toLocaleString()} IQD / booking`;
      if (descEl) descEl.textContent = `Only ${fixed.toLocaleString()} IQD is collected as a confirmation deposit from the traveler — you receive the entire remaining balance directly.`;
      if (regSummaryEl) regSummaryEl.innerHTML = `Listing is 100% free. For each confirmed booking, only <strong>${fixed.toLocaleString()} IQD</strong> is taken as a service fee; you keep the rest directly.`;
    }
  } else if (lang === "ar") {
    if (isPercent) {
      if (badgeEl) badgeEl.textContent = `نسبة ${pct}% لكل حجز`;
      if (descEl) descEl.textContent = `لكل حجز مؤكد يتم استقطاع نسبة ${pct}% فقط كعربون تأكيد ورسوم خدمة من السائح، ويصلك باقي المبلغ مباشرة.`;
      if (regSummaryEl) regSummaryEl.innerHTML = `التسجيل مجاني بالكامل. لكل حجز ناجح يتم أخذ نسبة <strong>${pct}%</strong> كرسوم خدمة من السائح، وباقي المبلغ يكون لك مباشرة.`;
    } else {
      if (badgeEl) badgeEl.textContent = `${fixed.toLocaleString()} د.ع لكل حجز`;
      if (descEl) descEl.textContent = `يتم أخذ مبلغ ${fixed.toLocaleString()} دينار فقط كعربون تأكيد من السائح، وباقي المبلغ تستلمه أنت مباشرة.`;
      if (regSummaryEl) regSummaryEl.innerHTML = `التسجيل مجاني بالكامل. لكل حجز ناجح يتم أخذ مبلغ <strong>${fixed.toLocaleString()} دينار</strong> فقط كرسوم خدمة من السائح، وباقي المبلغ لك مباشرة.`;
    }
  } else {
    if (isPercent) {
      if (badgeEl) badgeEl.textContent = `ڕێژەی ${pct}٪ بۆ هەر حجزێک`;
      if (descEl) descEl.textContent = `بۆ هەر حجزێکی سەرکەوتوو تەنها ڕێژەی ${pct}٪ وەک کرێی خزمەتگوزاری و دڵنیایی لە گەشتیار وەردەگیرێت و باقی پارەکە ڕاستەوخۆ خۆت وەریدەگریت.`;
      if (regSummaryEl) regSummaryEl.innerHTML = `تۆمارکردن بێبەرامبەرە. بۆ هەر حجزێکی سەرکەوتوو تەنها ڕێژەی <strong>${pct}٪</strong> وەک کرێی خزمەتگوزاری وەردەگیرێت و باقی پارەکە ڕاستەوخۆ بۆ خۆت دەبێت.`;
    } else {
      if (badgeEl) badgeEl.textContent = `${fixed.toLocaleString()} د.ع بۆ هەر حجزێک`;
      if (descEl) descEl.textContent = `تەنها بڕی ${fixed.toLocaleString()} دینار وەک پێشەکی دڵنیایی لە گەشتیار وەردەگیرێت، باقی پارەکە ڕاستەوخۆ خۆت وەریدەگریت.`;
      if (regSummaryEl) regSummaryEl.innerHTML = `تۆمارکردن بێبەرامبەرە. بۆ هەر حجزێکی سەرکەوتوو تەنها بڕی <strong>${fixed.toLocaleString()} دینار</strong> وەک کرێی خزمەتگوزاری لە گەشتیار وەردەگیرێت و باقی پارەکە ڕاستەوخۆ بۆ خۆت دەبێت.`;
    }
  }
}

function copyOwnerTransparencyPitch() {
  const settings = (typeof appState !== "undefined" && appState.studentSettings) ? appState.studentSettings : {};
  const lang = getActiveLang();
  const isPercent = settings.commissionType === "percent";

  let pitch = "";
  if (lang === "en") {
    const feeText = isPercent
      ? `${settings.commissionPercent || 10}% of the booking price`
      : `only ${(Number(settings.commissionPerBooking) || 5000).toLocaleString()} IQD`;
    pitch = `Hello, I'm the founder of Kurd Cabin, an online platform for booking cabins & resorts.\n` +
      `We commit to complete honesty and transparency:\n` +
      `1. Listing your cabins & photos is completely free (0 IQD/month).\n` +
      `2. If you receive no bookings, you pay nothing.\n` +
      `3. Only on confirmed bookings do we collect ${feeText} as a deposit & service fee; the remaining balance goes directly to you.\n` +
      `This deposit guarantees serious travelers and protects your time.`;
  } else if (lang === "ar") {
    const feeText = isPercent
      ? `نسبة ${settings.commissionPercent || 10}% من قيمة الحجز`
      : `مبلغ ${(Number(settings.commissionPerBooking) || 5000).toLocaleString()} دينار فقط`;
    pitch = `السلام عليكم، أنا مؤسس منصة (كورد كابن) لحجز الكبائن والمصايف أونلاين.\n` +
      `نحرص على الصدق والشفافية الكاملة معكم:\n` +
      `1. تسجيل كابيناتكم وإضافة الصور مجاني بالكامل (0 دينار).\n` +
      `2. إذا لم تصلكم حجوزات، لن تدفعوا أي مبلغ نهائياً.\n` +
      `3. فقط عند تأكيد حجز من قبل السائح، نأخذ ${feeText} كعربون تأكيد ورسوم خدمة، وباقي المبلغ يصلكم مباشرة.\n` +
      `هذا العربون يضمن جدية السائح ويحفظ وقتكم.`;
  } else {
    const feeText = isPercent
      ? `ڕێژەی ${settings.commissionPercent || 10}٪ لە نرخی حجزەکە`
      : `تەنها بڕی ${(Number(settings.commissionPerBooking) || 5000).toLocaleString()} دینار`;
    pitch = `سڵاو بەڕێز، من دامەزرێنەری پلاتفۆرمی (کورد کەپر)ـم بۆ حجزکردنی کەپر و شوێنە گەشتیارییەکان بە شێوەی ئۆنلاین.\n` +
      `ئێمە دەمانەوێت بە تەواوی ڕاستگۆ و شەفاف بین لەگەڵتان:\n` +
      `١. تۆمارکردنی کەپرەکانتان و دانانی وێنە و زانیاری بە تەواوی بێبەرامبەرە (٠ دینار).\n` +
      `٢. ئەگەر هیچ حجزێکتان بۆ نەیەت، هیچ بڕە پارەیەک نادەن.\n` +
      `٣. تەنها کاتێک گەشتیار کەپرێکتان حجز دەکات، ئێمە ${feeText} وەک پێشەکی دڵنیایی و کرێی خزمەتگوزاری وەردەگرین و باقی پارەکە ڕاستەوخۆ بۆ خۆتان دێت.\n` +
      `ئەم پێشەکییە وا دەکات گەشتیارەکان جدی بن و کاتتان بەفیڕۆ نەچێت.`;
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(pitch).then(() => {
      if (typeof showToast === "function") {
        showToast(lang === "ar" ? "تم نسخ رسالة الاتفاقية بنجاح! ✅" : "پەیامی ڕێککەوتننامە کۆپی کرا! دەتوانیت بۆ خاوەن کەپرەکانی بنێریت ✅");
      }
    });
  }
}
