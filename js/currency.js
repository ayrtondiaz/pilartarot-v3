/* Money formatting and the approximate local-currency reference (open.er-api.com, cached 12h, silent on failure). */
(function (PT) {
  "use strict";

  var RATES_KEY = "pilar_tarot_rates_v1";
  var RATES_TTL = 12 * 60 * 60 * 1000;
  var RATES_URL = "https://open.er-api.com/v6/latest/USD";

  var arsFormatter = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

  // "ars" -> Argentine pesos; "usd" and "paypal" are both US dollars (paypal carries its own price column)
  function money(value, cur) {
    var num = Number(value) || 0;
    if (!cur || cur === "ars") return arsFormatter.format(num);
    var hasCents = Math.abs(num - Math.round(num)) > 0.001;
    var text = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: hasCents ? 2 : 0,
      maximumFractionDigits: 2
    }).format(num);
    return "US$ " + text;
  }

  var rates = null;

  function readRatesCache() {
    var parsed = PT.util.store.getJSON(RATES_KEY);
    if (parsed && parsed.rates && typeof parsed.rates === "object") {
      return { rates: parsed.rates, fresh: Date.now() - Number(parsed.ts || 0) < RATES_TTL };
    }
    return null;
  }

  // Resolves true when usable rates are available (cache or network). Never rejects.
  function loadRates() {
    var cached = readRatesCache();
    if (cached) {
      rates = cached.rates;
      if (cached.fresh) return Promise.resolve(true);
    }
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller
      ? setTimeout(function () {
          controller.abort();
        }, 4000)
      : null;
    return fetch(RATES_URL, { signal: controller ? controller.signal : undefined })
      .then(function (res) {
        if (timer) clearTimeout(timer);
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || data.result !== "success" || !data.rates) throw new Error("bad payload");
        rates = data.rates;
        PT.util.store.setJSON(RATES_KEY, { rates: rates, ts: Date.now() });
        return true;
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        return Boolean(rates);
      });
  }

  function hasRates() {
    return Boolean(rates);
  }

  // "≈ MXN 650" style label for a USD amount, or "" when unavailable/unneeded
  function approxLocal(usdValue, currencyCode) {
    if (!rates || !currencyCode || currencyCode === "USD") return "";
    var rate = Number(rates[currencyCode]);
    var usd = Number(usdValue) || 0;
    if (!rate || usd <= 0) return "";
    var converted = usd * rate;
    try {
      var text = new Intl.NumberFormat("es", {
        style: "currency",
        currency: currencyCode,
        currencyDisplay: "code",
        minimumFractionDigits: 0,
        maximumFractionDigits: converted >= 100 ? 0 : 1
      }).format(converted);
      return "≈ " + text;
    } catch (err) {
      return "";
    }
  }

  PT.currency = { money: money, loadRates: loadRates, hasRates: hasRates, approxLocal: approxLocal };
  PT.money = money;
})((window.PT = window.PT || {}));
