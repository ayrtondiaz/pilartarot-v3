/* Country data and visitor country detection.
   Order of precedence (the manual override is applied in pricing.js):
   manual override -> cached detection -> timezone/language guess -> IP lookup (async, never blocks render). */
(function (PT) {
  "use strict";

  var OTHER_COUNTRY = "XX";

  // code, Spanish name, local currency code (only used for the approximate reference)
  var COUNTRIES = [
    { code: "AR", name: "Argentina", cur: "ARS" },
    { code: "BO", name: "Bolivia", cur: "BOB" },
    { code: "BR", name: "Brasil", cur: "BRL" },
    { code: "CA", name: "Canadá", cur: "CAD" },
    { code: "CL", name: "Chile", cur: "CLP" },
    { code: "CO", name: "Colombia", cur: "COP" },
    { code: "CR", name: "Costa Rica", cur: "CRC" },
    { code: "DO", name: "República Dominicana", cur: "DOP" },
    { code: "EC", name: "Ecuador", cur: "USD" },
    { code: "SV", name: "El Salvador", cur: "USD" },
    { code: "ES", name: "España", cur: "EUR" },
    { code: "US", name: "Estados Unidos", cur: "USD" },
    { code: "FR", name: "Francia", cur: "EUR" },
    { code: "GT", name: "Guatemala", cur: "GTQ" },
    { code: "HN", name: "Honduras", cur: "HNL" },
    { code: "IT", name: "Italia", cur: "EUR" },
    { code: "MX", name: "México", cur: "MXN" },
    { code: "NI", name: "Nicaragua", cur: "NIO" },
    { code: "PA", name: "Panamá", cur: "USD" },
    { code: "PY", name: "Paraguay", cur: "PYG" },
    { code: "PE", name: "Perú", cur: "PEN" },
    { code: "PT", name: "Portugal", cur: "EUR" },
    { code: "PR", name: "Puerto Rico", cur: "USD" },
    { code: "GB", name: "Reino Unido", cur: "GBP" },
    { code: "UY", name: "Uruguay", cur: "UYU" },
    { code: "VE", name: "Venezuela", cur: "VES" },
    { code: OTHER_COUNTRY, name: "Otro país", cur: "USD" }
  ];

  function getCountryInfo(code) {
    for (var i = 0; i < COUNTRIES.length; i++) if (COUNTRIES[i].code === code) return COUNTRIES[i];
    return COUNTRIES[COUNTRIES.length - 1];
  }
  function isKnownCountry(code) {
    return COUNTRIES.some(function (c) {
      return c.code === code;
    });
  }

  // tolerant normalizer: unknown ISO codes collapse into "Other country" (still priced in USD)
  function normalizeCountry(code) {
    var up = String(code || "")
      .trim()
      .toUpperCase();
    if (!/^[A-Z]{2}$/.test(up)) return "";
    return isKnownCountry(up) ? up : OTHER_COUNTRY;
  }

  var GEO_CACHE_KEY = "pilar_tarot_geo_v1";
  var GEO_CACHE_TTL = 24 * 60 * 60 * 1000;

  function readGeoCache() {
    var parsed = PT.util.store.getJSON(GEO_CACHE_KEY);
    var code = normalizeCountry(parsed && parsed.code);
    if (!code) return null;
    return { code: code, fresh: Date.now() - Number(parsed.ts || 0) < GEO_CACHE_TTL };
  }

  function writeGeoCache(code) {
    PT.util.store.setJSON(GEO_CACHE_KEY, { code: code, ts: Date.now() });
  }

  // timezone -> country (only the zones that matter for this audience)
  var TZ_COUNTRY = {
    "America/Montevideo": "UY",
    "America/Asuncion": "PY",
    "America/Santiago": "CL",
    "America/Punta_Arenas": "CL",
    "America/Bogota": "CO",
    "America/Lima": "PE",
    "America/Guayaquil": "EC",
    "America/La_Paz": "BO",
    "America/Caracas": "VE",
    "America/Costa_Rica": "CR",
    "America/Panama": "PA",
    "America/Guatemala": "GT",
    "America/Santo_Domingo": "DO",
    "America/El_Salvador": "SV",
    "America/Tegucigalpa": "HN",
    "America/Managua": "NI",
    "America/Puerto_Rico": "PR",
    "Europe/Madrid": "ES",
    "Atlantic/Canary": "ES",
    "Europe/Paris": "FR",
    "Europe/Rome": "IT",
    "Europe/Lisbon": "PT",
    "Europe/London": "GB"
  };
  var TZ_MEXICO = /^America\/(Mexico_City|Cancun|Merida|Monterrey|Chihuahua|Hermosillo|Mazatlan|Tijuana|Matamoros|Ojinaga|Bahia_Banderas|Ciudad_Juarez)$/;
  var TZ_BRAZIL = /^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Belem|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Rio_Branco|Maceio|Araguaina|Santarem|Noronha|Boa_Vista|Eirunepe)$/;
  var TZ_CANADA = /^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Montreal|Regina|St_Johns|Moncton|Glace_Bay|Whitehorse|Yellowknife|Iqaluit)$/;
  var TZ_US = /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana\/.*|Kentucky\/.*)|Pacific\/Honolulu|US\/.*)$/;

  function countryFromTimezone(tz) {
    if (!tz) return "";
    if (
      tz.indexOf("America/Argentina/") === 0 ||
      tz === "America/Buenos_Aires" ||
      tz === "America/Cordoba" ||
      tz === "America/Jujuy" ||
      tz === "America/Mendoza" ||
      tz === "America/Catamarca"
    ) {
      return "AR";
    }
    if (TZ_COUNTRY[tz]) return TZ_COUNTRY[tz];
    if (TZ_MEXICO.test(tz)) return "MX";
    if (TZ_BRAZIL.test(tz)) return "BR";
    if (TZ_CANADA.test(tz)) return "CA";
    if (TZ_US.test(tz)) return "US";
    return "";
  }

  function countryFromLocale(lang) {
    var match = /[-_]([A-Za-z]{2})\b/.exec(String(lang || ""));
    return match ? normalizeCountry(match[1]) : "";
  }

  // synchronous best local guess: never touches the network
  function guessCountryLocal() {
    var tz = "";
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (err) {
      tz = "";
    }
    var fromTz = countryFromTimezone(tz);
    if (fromTz) return fromTz;

    var langs = [];
    try {
      if (navigator.languages) langs = langs.concat(Array.prototype.slice.call(navigator.languages));
      if (navigator.language) langs.push(navigator.language);
    } catch (err) {
      /* ignore */
    }
    for (var i = 0; i < langs.length; i++) {
      var fromLang = countryFromLocale(langs[i]);
      if (fromLang && fromLang !== OTHER_COUNTRY) return fromLang;
    }
    return OTHER_COUNTRY;
  }

  function fetchJson(url, timeoutMs) {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller
      ? setTimeout(function () {
          controller.abort();
        }, timeoutMs)
      : null;
    return fetch(url, { signal: controller ? controller.signal : undefined, cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(
        function (data) {
          if (timer) clearTimeout(timer);
          return data;
        },
        function (err) {
          if (timer) clearTimeout(timer);
          throw err;
        }
      );
  }

  var IP_PROVIDERS = [
    {
      url: "https://ipapi.co/json/",
      pick: function (data) {
        return data && (data.country_code || data.country);
      }
    },
    {
      url: "https://get.geojs.io/v1/ip/country.json",
      pick: function (data) {
        return data && data.country;
      }
    }
  ];

  // IP geolocation with a per-provider timeout; resolves "" when every provider fails (never rejects)
  function fetchCountryByIp(timeoutMs) {
    timeoutMs = timeoutMs || 2500;
    var index = 0;
    function next() {
      if (index >= IP_PROVIDERS.length) return Promise.resolve("");
      var provider = IP_PROVIDERS[index++];
      return fetchJson(provider.url, timeoutMs).then(
        function (data) {
          var code = normalizeCountry(provider.pick(data));
          if (code) {
            writeGeoCache(code);
            return code;
          }
          return next();
        },
        function () {
          return next();
        }
      );
    }
    try {
      return next();
    } catch (err) {
      return Promise.resolve("");
    }
  }

  PT.geo = {
    OTHER_COUNTRY: OTHER_COUNTRY,
    COUNTRIES: COUNTRIES,
    getCountryInfo: getCountryInfo,
    isKnownCountry: isKnownCountry,
    normalizeCountry: normalizeCountry,
    readGeoCache: readGeoCache,
    countryFromTimezone: countryFromTimezone,
    countryFromLocale: countryFromLocale,
    guessCountryLocal: guessCountryLocal,
    fetchCountryByIp: fetchCountryByIp
  };
})((window.PT = window.PT || {}));
