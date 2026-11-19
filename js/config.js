/* Business config: contact details and payment data, plus the catalog normalized from js/data.js.
   Payment data is copied verbatim from v2. Exposed on the PT namespace; classic script, no modules. */
(function (PT) {
  "use strict";


  PT.CONFIG = Object.freeze({
    whatsappNumber: "5493872215174",
    googleBookingUrl: "https://calendar.app.google/eL74gUeY69L24Z8V6"
  });

  // Editable content (services, reviews, intro) lives in js/data.js as window.PT_DATA, written by the
  // content panel. It is plain JSON on purpose; this file only normalizes it and keeps CONFIG/PAYMENT.
  var DATA = window.PT_DATA || {};
  if (!window.PT_DATA && window.console) console.error("[Pilar Tarot] js/data.js did not load");

  function num(v) {
    var n = Number(v);
    return isFinite(n) && n >= 0 ? n : 0;
  }

  PT.CATALOG = Object.freeze(
    (Array.isArray(DATA.services) ? DATA.services : [])
      .filter(function (x) {
        return x && typeof x.id === "string" && x.id && typeof x.name === "string";
      })
      .map(function (x) {
        return Object.freeze({
          id: x.id,
          category: String(x.category || "Otros"),
          kind: String(x.kind || "ritual"),
          name: x.name,
          ars: num(x.ars),
          usd: num(x.usd),
          paypal: num(x.paypal),
          description: String(x.description || "")
        });
      })
  );

  // reviews and intro, normalized so the views can trust their shape
  PT.REVIEWS = Object.freeze(
    (Array.isArray(DATA.reviews) ? DATA.reviews : [])
      .filter(function (r) {
        return r && r.visible === true && typeof r.name === "string" && typeof r.text === "string" && r.name.trim() && r.text.trim();
      })
      .map(function (r) {
        var rating = Math.round(Number(r.rating));
        return Object.freeze({
          id: String(r.id || ""),
          name: r.name.trim(),
          text: r.text.trim(),
          rating: rating >= 1 && rating <= 5 ? rating : 5,
          service: typeof r.service === "string" ? r.service : "",
          date: typeof r.date === "string" ? r.date : ""
        });
      })
      .sort(function (a, b) {
        return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
      })
  );

  var intro = DATA.intro || {};
  PT.INTRO = Object.freeze({
    title: typeof intro.title === "string" && intro.title.trim() ? intro.title.trim() : "Pilar Tarot",
    text: Array.isArray(intro.text)
      ? intro.text.filter(function (t) {
          return typeof t === "string" && t.trim();
        })
      : [],
    // only a relative image path is accepted
    photo: typeof intro.photo === "string" && /^[A-Za-z0-9_-][A-Za-z0-9_./-]*$/.test(intro.photo) && intro.photo.indexOf("..") === -1 ? intro.photo : "img/hero-foto.webp"
  });

  PT.PAYMENT = Object.freeze({
    arg: Object.freeze({
      title: "Cuenta Argentina",
      rows: Object.freeze([
        Object.freeze({ label: "CBU", value: "4530000800013191590698" }),
        Object.freeze({ label: "Alias", value: "pilita.v" })
      ]),
      holder: "Pilar Agostina Vega"
    }),
    paypal: Object.freeze({
      title: "PayPal",
      desc: "Abona el total PayPal mostrado en el carrito.",
      link: Object.freeze({ href: "https://www.paypal.me/pilarcitav", text: "Abrir PayPal" })
    }),
    prex: Object.freeze({
      title: "PREX",
      desc: "Disponible para Uruguay, Paraguay, Canadá, México, Brasil y Chile.",
      rows: Object.freeze([
        Object.freeze({ label: "Cuenta Prex", value: "31419492" }),
        Object.freeze({ label: "CVU Pesos", value: "0000013000032314194926" }),
        Object.freeze({ label: "Alias", value: "PILITA.PREX" })
      ])
    }),
    binance: Object.freeze({
      title: "Binance",
      rows: Object.freeze([Object.freeze({ label: "Binance ID", value: "1188562405" })]),
      desc: "Usa el total USD / USDT mostrado en el carrito."
    })
  });


  // lookup by id
  PT.byId = Object.create(null);
  PT.CATALOG.forEach(function (item) {
    PT.byId[item.id] = item;
  });
})((window.PT = window.PT || {}));
