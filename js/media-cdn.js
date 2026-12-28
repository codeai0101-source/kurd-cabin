// ============================================================
// Kurd Cabin - Media & CDN Optimization Pipeline
// Auto WebP / Quality Optimization (Unsplash, Cloudinary, R2)
// + Graceful Fallback for Broken Images + Async Decoding
// ============================================================

(function () {
  const FALLBACK_SVG =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#0b1623"/>
            <stop offset="100%" stop-color="#134e4a"/>
          </linearGradient>
        </defs>
        <rect width="800" height="500" fill="url(#g)"/>
        <path d="M220 340 L340 200 L450 310 L530 230 L620 340 Z" fill="#0ea5e9" fill-opacity="0.28"/>
        <text x="400" y="390" text-anchor="middle" fill="#cbd5e1" font-family="sans-serif" font-size="28" font-weight="700">Kurd Cabin</text>
      </svg>`
    );

  function optimizeUrl(url, width = 900, quality = 80) {
    if (!url || typeof url !== "string") return FALLBACK_SVG;
    const raw = url.trim();
    if (raw.startsWith("data:") || raw.startsWith("blob:")) return raw;

    // 1. Cloudflare R2 / Custom Edge CDN rewrite for local /uploads/
    if (raw.startsWith("/uploads/") && typeof window !== "undefined" && window.KURDCABIN_CDN_BASE) {
      const base = String(window.KURDCABIN_CDN_BASE).replace(/\/+$/, "");
      return `${base}${raw}`;
    }

    // 2. Unsplash WebP & size optimization
    if (raw.includes("images.unsplash.com/")) {
      try {
        const u = new URL(raw);
        u.searchParams.set("auto", "format");
        u.searchParams.set("fit", "crop");
        u.searchParams.set("w", String(width));
        u.searchParams.set("q", String(quality));
        u.searchParams.set("fm", "webp");
        return u.toString();
      } catch (_) {
        return raw;
      }
    }

    // 3. Cloudinary automatic format/quality/width transform
    if (raw.includes("res.cloudinary.com/") && raw.includes("/upload/") && !raw.includes("/upload/f_auto")) {
      return raw.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`);
    }

    return raw;
  }

  function installImageResilience() {
    if (typeof document === "undefined") return;
    document.addEventListener(
      "error",
      (event) => {
        const el = event.target;
        if (!el || el.tagName !== "IMG") return;
        if (el.getAttribute("data-fallback-applied") === "1") return;
        el.setAttribute("data-fallback-applied", "1");
        el.src = FALLBACK_SVG;
      },
      true
    );
  }

  if (typeof window !== "undefined") {
    window.KurdCabinMedia = {
      FALLBACK_SVG,
      optimizeUrl,
      installImageResilience
    };
    installImageResilience();
  }
})();
