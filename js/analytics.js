/* Google Analytics (gtag) bootstrap and a safe event helper. */
(function (PT) {
  "use strict";

  var GA_MEASUREMENT_ID = "G-JPFNJ2QECF";

  function init() {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", GA_MEASUREMENT_ID);

    function loadScript() {
      if (document.getElementById("gtagScript")) return;
      var script = document.createElement("script");
      script.id = "gtagScript";
      script.async = true;
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_MEASUREMENT_ID;
      document.head.appendChild(script);
    }

    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(loadScript, { timeout: 3500 });
    } else {
      window.addEventListener("load", function () {
        setTimeout(loadScript, 1000);
      });
    }
  }

  function track(name, params) {
    try {
      if (typeof window.gtag === "function") window.gtag("event", name, params || {});
    } catch (err) {
      /* analytics must never break the app */
    }
  }

  // GA currency code for a price column
  function gaCurrency(cur) {
    return cur === "paypal" ? "USD" : String(cur).toUpperCase();
  }

  PT.analytics = { init: init, track: track, gaCurrency: gaCurrency, MEASUREMENT_ID: GA_MEASUREMENT_ID };
})((window.PT = window.PT || {}));
