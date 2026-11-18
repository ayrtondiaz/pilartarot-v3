/* Country-aware pricing: active country, payment rules and change notifications. */
(function (PT) {
  "use strict";

  var geo = PT.geo;
  var OVERRIDE_KEY = "pilar_tarot_country_v1";

  // PREX only operates in these countries
  var PREX_COUNTRIES = ["UY", "PY", "CA", "MX", "BR", "CL"];

  // display order of payment methods; availability depends on the country
  var PAY_ORDER = ["arg", "prex", "binance", "paypal"];

  var country = geo.OTHER_COUNTRY;
  var source = "local"; // "manual" | "cache" | "ip" | "local"
  var listeners = [];

  function notify(reason) {
    listeners.slice().forEach(function (fn) {
      try {
        fn(reason);
      } catch (err) {
        if (window.console) console.error("[Pilar Tarot] pricing listener failed:", err);
      }
    });
  }

  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (l) {
        return l !== fn;
      });
    };
  }

  function getCountry() {
    return country;
  }
  function getCountrySource() {
    return source;
  }
  function getLocalCurrencyCode() {
    return geo.getCountryInfo(country).cur;
  }

  // "ars" for Argentina, "usd" for everyone else
  function getBaseCurrency(code) {
    return (code || country) === "AR" ? "ars" : "usd";
  }

  function getAvailableMethods(code) {
    code = code || country;
    return PAY_ORDER.filter(function (pay) {
      if (pay === "arg") return code === "AR";
      if (pay === "prex") return PREX_COUNTRIES.indexOf(code) !== -1;
      return true; // binance and paypal work everywhere
    });
  }

  function getDefaultPay(code) {
    return getAvailableMethods(code)[0];
  }

  // the price column used by each payment method
  function payToCurrency(pay) {
    if (pay === "arg") return "ars";
    if (pay === "paypal") return "paypal";
    return "usd"; // binance, prex
  }

  // approximate local-currency reference for a USD amount ("" when not applicable or rates unavailable)
  function localApprox(usdValue) {
    if (country === "AR") return "";
    return PT.currency.approxLocal(usdValue, getLocalCurrencyCode());
  }

  function readOverride() {
    return geo.normalizeCountry(PT.util.store.get(OVERRIDE_KEY));
  }

  function writeOverride(code) {
    PT.util.store.set(OVERRIDE_KEY, code);
  }

  function refreshRates() {
    if (country === "AR" || getLocalCurrencyCode() === "USD") return;
    PT.currency.loadRates().then(function (ok) {
      if (ok) notify("rates");
    });
  }

  // manual = picked in the selector (persisted and never overridden by detection)
  function setCountry(code, manual) {
    manual = manual !== false;
    var next = geo.normalizeCountry(code);
    if (!next) return;
    if (manual) {
      writeOverride(next);
      source = "manual";
    }
    if (next === country && !manual) return;
    var changed = next !== country;
    country = next;
    if (changed || manual) {
      notify("country");
      refreshRates();
    }
  }

  // Returns the country to render with right now (synchronous). IP detection continues in the background.
  function initPricing() {
    var override = readOverride();
    var cached = geo.readGeoCache();

    if (override) {
      country = override;
      source = "manual";
    } else if (cached) {
      country = cached.code;
      source = "cache";
    } else {
      country = geo.guessCountryLocal();
      source = "local";
    }

    refreshRates();

    if (!override && !(cached && cached.fresh)) {
      geo.fetchCountryByIp(2500).then(function (code) {
        if (!code || readOverride()) return; // failed, or the user chose manually meanwhile
        if (source === "manual") return;
        source = "ip";
        if (code !== country) {
          country = code;
          notify("country");
          refreshRates();
        }
      });
    }

    return country;
  }

  PT.pricing = {
    PREX_COUNTRIES: PREX_COUNTRIES,
    subscribe: subscribe,
    getCountry: getCountry,
    getCountrySource: getCountrySource,
    getLocalCurrencyCode: getLocalCurrencyCode,
    getBaseCurrency: getBaseCurrency,
    getAvailableMethods: getAvailableMethods,
    getDefaultPay: getDefaultPay,
    payToCurrency: payToCurrency,
    localApprox: localApprox,
    setCountry: setCountry,
    initPricing: initPricing
  };
})((window.PT = window.PT || {}));
