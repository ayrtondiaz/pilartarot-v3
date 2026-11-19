/* Shared UI pieces: prices, add buttons, chrome (nav badges, region pill), sheets (dialogs). */
(function (PT) {
  "use strict";

  var U = PT.util;
  var esc = U.esc;
  var icon = PT.icon;
  var ui = (PT.ui = {});

  // ---- prices -------------------------------------------------------------------
  ui.activeCurrency = function () {
    return PT.store.getCurrency();
  };

  // "≈ MXN 650" for an item in the active currency ("" when not applicable)
  ui.approxFor = function (value, cur) {
    cur = cur || ui.activeCurrency();
    return cur === "ars" || !value ? "" : PT.pricing.localApprox(value);
  };

  // main price + optional approximate local value
  ui.priceHTML = function (item, cur) {
    cur = cur || ui.activeCurrency();
    var approx = ui.approxFor(item[cur], cur);
    return (
      '<span class="price">' +
      esc(PT.money(item[cur], cur)) +
      "</span>" +
      (approx
        ? '<span class="approx" title="Valor aproximado según tipo de cambio de referencia">' + esc(approx) + "</span>"
        : "")
    );
  };

  // secondary prices for the other payment routes available in the current country
  ui.altPrices = function (item, cur) {
    var methods = PT.pricing.getAvailableMethods();
    var out = [];
    if (methods.indexOf("arg") !== -1) out.push({ cur: "ars", label: "Cuenta Argentina (ARS)", value: PT.money(item.ars, "ars") });
    out.push({
      cur: "usd",
      label: methods.indexOf("prex") !== -1 ? "USD · Binance / Prex" : "USD · Binance",
      value: PT.money(item.usd, "usd")
    });
    out.push({ cur: "paypal", label: "PayPal (tarifa PayPal)", value: PT.money(item.paypal, "paypal") });
    return out;
  };

  ui.priceNote = function (cur) {
    var text;
    if (cur === "ars") text = "Precios en pesos argentinos (ARS).";
    else if (cur === "paypal") text = "Precios en USD con tarifa PayPal.";
    else text = "Precios en dólares (USD).";
    if (cur !== "ars" && PT.pricing.localApprox(1)) text += " La referencia en moneda local es aproximada.";
    return text;
  };

  ui.currencyNoteHTML = function (cur) {
    if (cur === "paypal") return "Mostrando importes en <b>USD con tarifa PayPal</b>";
    if (cur === "usd") {
      return (
        "Mostrando importes en <b>" +
        (PT.pricing.getAvailableMethods().indexOf("prex") !== -1 ? "USD (Dólares / Binance / Prex)" : "USD (Dólares / Binance)") +
        "</b>"
      );
    }
    return "Mostrando importes en <b>ARS (Pesos Argentinos)</b>";
  };

  // ---- analytics payloads ---------------------------------------------------------
  ui.itemPayload = function (item, qty) {
    var cur = ui.activeCurrency();
    return {
      currency: PT.analytics.gaCurrency(cur),
      value: item[cur] * (qty || 1),
      items: [
        {
          item_id: item.id,
          item_name: item.name,
          item_category: item.category,
          price: item[cur],
          quantity: qty || 1
        }
      ]
    };
  };

  // ---- add / remove buttons ---------------------------------------------------------
  ui.addBtn = function (id, variant) {
    var item = PT.byId[id];
    var inCart = PT.store.has(id);
    if (variant === "pill") {
      return (
        '<button type="button" class="btn ' +
        (inCart ? "ghost is-in" : "primary") +
        ' sm" data-act="toggle" data-variant="pill" data-id="' +
        esc(id) +
        '" aria-label="' +
        esc((inCart ? "Quitar " : "Agregar ") + item.name + (inCart ? " del carrito" : " al carrito")) +
        '">' +
        icon(inCart ? "check" : "plus", 18) +
        "<span>" +
        (inCart ? "En el carrito" : "Agregar") +
        "</span></button>"
      );
    }
    return (
      '<button type="button" class="qadd' +
      (inCart ? " is-in" : "") +
      '" data-act="toggle" data-variant="q" data-id="' +
      esc(id) +
      '" aria-label="' +
      esc((inCart ? "Quitar " : "Agregar ") + item.name + (inCart ? " del carrito" : " al carrito")) +
      '">' +
      icon(inCart ? "check" : "plus", 22) +
      "</button>"
    );
  };

  // refresh every add button already on screen without re-rendering the view
  ui.syncAddButtons = function () {
    U.qsa('[data-act="toggle"][data-id]').forEach(function (btn) {
      var html = ui.addBtn(btn.getAttribute("data-id"), btn.getAttribute("data-variant") === "pill" ? "pill" : "q");
      var tmp = document.createElement("div");
      tmp.innerHTML = html;
      var fresh = tmp.firstChild;
      btn.className = fresh.className;
      btn.setAttribute("aria-label", fresh.getAttribute("aria-label"));
      btn.innerHTML = fresh.innerHTML;
    });
  };

  // shared add/remove toggle (explore rows, carousel cards, related lists)
  ui.toggleInCart = function (id) {
    var item = PT.byId[id];
    if (!item) return;
    if (PT.store.has(id)) {
      PT.analytics.track("remove_from_cart", ui.itemPayload(item, PT.store.qtyOf(id)));
      PT.store.remove(id);
      U.toast("Quitado del carrito");
    } else {
      PT.store.add(id, 1);
      PT.analytics.track("add_to_cart", ui.itemPayload(item, 1));
      U.toast("Agregado al carrito", { actionLabel: "Ver carrito", href: "#/carrito" });
    }
  };

  // ---- chrome (nav badges, region pills, current tab) ----------------------------------
  ui.updateChrome = function () {
    var count = PT.store.unitCount();
    U.qsa("[data-cart-count]").forEach(function (el) {
      var before = el.textContent;
      el.textContent = String(count);
      el.classList.toggle("is-zero", count === 0);
      if (before !== String(count) && count > 0 && !U.prefersReducedMotion()) {
        el.classList.remove("bump");
        void el.offsetWidth;
        el.classList.add("bump");
      }
    });
    U.qsa("[data-cart-link]").forEach(function (el) {
      el.setAttribute("aria-label", "Carrito" + (count ? ", " + count + (count === 1 ? " servicio" : " servicios") : ", vacío"));
    });

    var code = PT.pricing.getCountry();
    var info = PT.geo.getCountryInfo(code);
    var cur = PT.pricing.getBaseCurrency(code) === "ars" ? "ARS" : "USD";
    var active = ui.activeCurrency();
    var activeLabel = active === "paypal" ? "PayPal" : active === "ars" ? "ARS" : "USD";
    U.qsa("[data-region-code]").forEach(function (el) {
      el.textContent = code === PT.geo.OTHER_COUNTRY ? "INT" : code;
    });
    U.qsa("[data-region-name]").forEach(function (el) {
      el.textContent = info.name;
    });
    U.qsa("[data-region-cur]").forEach(function (el) {
      el.textContent = activeLabel;
    });
    U.qsa("[data-act='open-region']").forEach(function (el) {
      el.setAttribute("aria-label", "País y moneda: " + info.name + ", precios en " + (active === "paypal" ? "USD con tarifa PayPal" : cur) + ". Cambiar");
    });
  };

  ui.setCurrentNav = function (name) {
    var map = { inicio: "inicio", explorar: "explorar", servicio: "explorar", carrito: "carrito", pilar: "pilar" };
    var current = map[name] || "inicio";
    U.qsa("[data-nav]").forEach(function (el) {
      var on = el.getAttribute("data-nav") === current;
      el.classList.toggle("is-active", on);
      if (on) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
  };

  // fill the static <span class="ico-slot" data-icon="..."> placeholders of index.html
  ui.hydrateIcons = function () {
    U.qsa(".ico-slot[data-icon]").forEach(function (el) {
      el.innerHTML = icon(el.getAttribute("data-icon"), parseInt(el.getAttribute("data-size"), 10) || 20);
    });
  };

  // ---- skeletons / images --------------------------------------------------------------
  ui.skeletonRows = function (n) {
    var out = "";
    for (var i = 0; i < n; i++) {
      out +=
        '<li class="row row-skel" aria-hidden="true"><div class="row-main"><span class="skel skel-line w60"></span><span class="skel skel-line w90"></span></div><span class="skel skel-pill"></span></li>';
    }
    return out;
  };

  // photo with a shimmer placeholder until the image has loaded
  ui.picture = function (base, alt, w, h, opts) {
    opts = opts || {};
    return (
      '<span class="photo skel" style="aspect-ratio:' +
      w +
      "/" +
      h +
      '"><picture><source type="image/webp" srcset="./img/' +
      base +
      '-mobile.webp 420w, ./img/' +
      base +
      '.webp 645w" sizes="' +
      esc(opts.sizes || "(max-width: 960px) 90vw, 480px") +
      '"><img src="./img/' +
      base +
      '.webp" alt="' +
      esc(alt) +
      '" width="' +
      w +
      '" height="' +
      h +
      '" decoding="async" ' +
      (opts.eager ? 'fetchpriority="high"' : 'loading="lazy"') +
      ' onload="this.parentNode.parentNode.classList.remove(\'skel\')" onerror="this.parentNode.parentNode.classList.remove(\'skel\')"></picture></span>'
    );
  };

  // ---- reviews ("Reseñas"): the whole section is empty (and so hidden) when no review is visible -------
  function reviewDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    if (!m) return "";
    try {
      return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString("es", { year: "numeric", month: "long", timeZone: "UTC" });
    } catch (err) {
      return m[1] + "-" + m[2];
    }
  }

  function reviewCard(r) {
    var svc = r.service && PT.byId[r.service] ? PT.byId[r.service].name : "";
    var date = reviewDate(r.date);
    var stars = "";
    for (var i = 1; i <= 5; i++) stars += i <= r.rating ? "★" : "☆";
    return (
      '<li class="review"><p class="review-stars" role="img" aria-label="' +
      r.rating +
      ' de 5 estrellas"><span aria-hidden="true">' +
      stars +
      "</span></p>" +
      '<blockquote class="review-text">' +
      esc(r.text) +
      "</blockquote>" +
      '<p class="review-by"><b>' +
      esc(r.name) +
      "</b>" +
      (svc ? '<span class="review-svc">' + esc(svc) + "</span>" : "") +
      (date ? '<span class="review-date">' + esc(date) + "</span>" : "") +
      "</p></li>"
    );
  }

  // max: how many to show (all when omitted)
  ui.reviewsHTML = function (max, id) {
    var list = PT.REVIEWS.slice(0, max || PT.REVIEWS.length);
    if (!list.length) return "";
    return (
      '<section class="block reviews" id="' +
      (id || "resenas") +
      '" tabindex="-1" aria-labelledby="revTitle">' +
      '<div class="block-head"><div><p class="eyebrow">Opiniones</p><h2 id="revTitle">Reseñas</h2></div></div>' +
      '<ul class="review-grid">' +
      list.map(reviewCard).join("") +
      "</ul></section>"
    );
  };

  // intro photo: a plain image from a relative path (sanitized in config.js)
  ui.introPhoto = function (cls) {
    return (
      '<img class="' +
      (cls || "intro-img") +
      '" src="./' +
      esc(PT.INTRO.photo) +
      '" alt="Pilar" width="120" height="120" decoding="async" loading="lazy">'
    );
  };

  // ---- region / currency controls -------------------------------------------------------
  ui.countrySelectHTML = function (id) {
    var current = PT.pricing.getCountry();
    var options = PT.geo.COUNTRIES.map(function (c) {
      return '<option value="' + esc(c.code) + '"' + (c.code === current ? " selected" : "") + ">" + esc(c.name) + "</option>";
    }).join("");
    return '<select id="' + id + '" class="select" data-change="country" data-fk="' + id + '">' + options + "</select>";
  };

  ui.currencyToggleHTML = function () {
    var currency = PT.store.getCurrency();
    var methods = PT.pricing.getAvailableMethods();
    var options = [];
    if (methods.indexOf("arg") !== -1) options.push({ cur: "ars", label: "ARS" });
    options.push({ cur: "usd", label: methods.indexOf("prex") !== -1 ? "USD / Binance / Prex" : "USD / Binance" });
    options.push({ cur: "paypal", label: "PayPal" });
    return (
      '<div class="seg seg-wrap" role="group" aria-label="Moneda y medio de pago">' +
      options
        .map(function (o) {
          var on = o.cur === currency;
          return (
            '<button type="button" class="seg-btn' +
            (on ? " is-on" : "") +
            '" data-act="set-currency" data-cur="' +
            o.cur +
            '" aria-pressed="' +
            on +
            '" data-fk="cur-' +
            o.cur +
            '">' +
            esc(o.label) +
            "</button>"
          );
        })
        .join("") +
      "</div>"
    );
  };

  ui.regionControlsHTML = function (selectId) {
    return (
      '<div class="field"><label for="' +
      selectId +
      '">País</label>' +
      ui.countrySelectHTML(selectId) +
      "</div>" +
      '<div class="field"><span class="label" id="curLabel-' +
      selectId +
      '">Moneda y medio de pago</span>' +
      ui.currencyToggleHTML() +
      "</div>" +
      '<p class="note" aria-live="polite">' +
      ui.currencyNoteHTML(PT.store.getCurrency()) +
      (PT.pricing.localApprox(1) ? ". La referencia en moneda local es aproximada." : ".") +
      "</p>"
    );
  };

  // ---- sheets ------------------------------------------------------------------------------
  var sheet = { open: false, opener: null, release: null, render: null, onClose: null };

  function appRoot() {
    return U.qs("#appRoot");
  }

  ui.openSheet = function (opts) {
    var root = U.qs("#sheetRoot");
    if (!root) return;
    if (sheet.open) ui.closeSheet(true);
    sheet.opener = document.activeElement;
    sheet.render = opts.render;
    sheet.onClose = opts.onClose || null;
    root.innerHTML =
      '<div class="sheet-backdrop" data-act="close-sheet"></div>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle" tabindex="-1">' +
      '<div class="sheet-grab" aria-hidden="true"></div>' +
      '<header class="sheet-head"><h2 id="sheetTitle">' +
      esc(opts.title) +
      '</h2><button type="button" class="icon-btn" data-act="close-sheet" aria-label="Cerrar">' +
      icon("x", 20) +
      '</button></header><div class="sheet-body" id="sheetBody"></div></div>';
    U.qs("#sheetBody").innerHTML = sheet.render();
    root.hidden = false;
    document.body.classList.add("sheet-open");
    var app = appRoot();
    if (app) app.setAttribute("inert", "");
    var dialog = U.qs(".sheet", root);
    sheet.release = U.trapFocus(dialog);
    sheet.open = true;
    var firstField = U.qs("select, input, button:not(.icon-btn)", U.qs("#sheetBody"));
    (firstField || dialog).focus();
  };

  ui.refreshSheet = function () {
    if (!sheet.open) return;
    var body = U.qs("#sheetBody");
    if (!body) return;
    var active = document.activeElement;
    var key = active && active.getAttribute ? active.getAttribute("data-fk") : null;
    body.innerHTML = sheet.render();
    if (key) {
      var again = U.qs('[data-fk="' + key + '"]', body);
      if (again) again.focus();
    }
  };

  ui.closeSheet = function (silent) {
    if (!sheet.open) return;
    var root = U.qs("#sheetRoot");
    if (sheet.release) sheet.release();
    root.hidden = true;
    root.innerHTML = "";
    document.body.classList.remove("sheet-open");
    var app = appRoot();
    if (app) app.removeAttribute("inert");
    sheet.open = false;
    var opener = sheet.opener;
    var onClose = sheet.onClose;
    sheet.opener = sheet.render = sheet.release = sheet.onClose = null;
    if (!silent) {
      if (opener && opener.focus && document.body.contains(opener)) opener.focus();
      if (onClose) onClose();
    }
  };

  ui.isSheetOpen = function () {
    return sheet.open;
  };

  ui.openRegionSheet = function () {
    ui.openSheet({
      title: "País y moneda",
      render: function () {
        return (
          '<p class="muted">Los precios se muestran según tu país. Argentina paga en pesos; el resto del mundo en dólares.</p>' +
          ui.regionControlsHTML("sheetCountry") +
          '<button type="button" class="btn primary full" data-act="close-sheet">Listo</button>'
        );
      }
    });
  };

  ui.openTermsSheet = function () {
    ui.openSheet({
      title: "Condiciones del servicio",
      render: function () {
        return (
          '<p class="eyebrow">Claridad y cuidado</p><div class="terms-list">' +
          PT.content.TERMS.map(function (t) {
            return "<section><h3>" + icon("sparkle", 16) + esc(t.title) + "</h3><p>" + esc(t.text) + "</p></section>";
          }).join("") +
          '</div><button type="button" class="btn primary full" data-act="accept-terms">Entendido, acepto las condiciones</button>'
        );
      }
    });
  };
})((window.PT = window.PT || {}));
