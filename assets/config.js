/* ==========================================================================
   VINCOFER TOOLS — CENTRAL CONFIGURATION
   To enable Google AdSense after approval:
   1. Set adsenseEnabled to true
   2. Paste your ca-pub-2862430799907163 ID
   3. Optionally add your ad slot IDs
   ========================================================================== */
window.VINCOFER_CONFIG = {
  brandName: "Vincofer Tools",
  domains: {
    en: "https://vincofer.com",
    pt: "https://vincofer.com.br"
  },
  gaMeasurementId: "G-ZYLP1S9KG7",
  adsenseEnabled: false,
  adsenseClientId: "ca-pub-2862430799907163",
  adSlots: {
    topBanner: "0000000001",
    bottomBanner: "0000000002"
  }
};

// Auto-inject Google AdSense only when enabled
(function initAds() {
  var cfg = window.VINCOFER_CONFIG;
  if (!cfg || !cfg.adsenseEnabled || !cfg.adsenseClientId || cfg.adsenseClientId.indexOf("XXXX") !== -1) {
    return;
  }
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + cfg.adsenseClientId;
  s.crossOrigin = "anonymous";
  document.head.appendChild(s);

  window.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".ad-slot-wrapper").forEach(function (wrap) {
      wrap.style.display = "flex";
      var slotId = wrap.getAttribute("data-slot") || cfg.adSlots.bottomBanner;
      var box = wrap.querySelector(".ad-slot-box");
      if (!box) return;
      var ins = document.createElement("ins");
      ins.className = "adsbygoogle";
      ins.style.display = "block";
      ins.style.width = "100%";
      ins.setAttribute("data-ad-client", cfg.adsenseClientId);
      ins.setAttribute("data-ad-slot", slotId);
      ins.setAttribute("data-ad-format", "auto");
      ins.setAttribute("data-full-width-responsive", "true");
      box.appendChild(ins);
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (e) {}
    });
  });
})();

// Centralized privacy-safe GA4 lifecycle tracker (never sends filenames or user content)
window.vfTrack = function (eventName, params) {
  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, params || {});
    }
  } catch (e) {}
};
