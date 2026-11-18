/* Service detail view (full screen on mobile, two columns on desktop). */
(function (PT) {
  "use strict";

  var U = PT.util;
  var esc = U.esc;
  var icon = PT.icon;
  var C = PT.content;

  var qty = 1;
  var currentId = null;

  function related(item) {
    var same = PT.CATALOG.filter(function (x) {
      return x.category === item.category && x.id !== item.id;
    });
    // closest prices first, so the list feels like real alternatives
    var cur = PT.ui.activeCurrency();
    same.sort(function (a, b) {
      return Math.abs(a[cur] - item[cur]) - Math.abs(b[cur] - item[cur]);
    });
    return same.slice(0, 4);
  }

  function waLinkMessage(item) {
    var cur = PT.ui.activeCurrency();
    var name = "*" + item.name + "*";
    var price = qty > 1 ? " x" + qty + " (" + PT.money(item[cur] * qty, cur) + ")" : " (" + PT.money(item[cur], cur) + ")";
    return "Hola Pilar ✨ Quisiera consultar por " + name + price + ".\n¿Cómo podemos coordinar la fecha y medio de pago? ¡Muchas gracias!";
  }

  function subtotalHTML(item) {
    var cur = PT.ui.activeCurrency();
    var total = item[cur] * qty;
    var approx = PT.ui.approxFor(total, cur);
    return "<b>" + esc(PT.money(total, cur)) + "</b>" + (approx ? ' <span class="approx">' + esc(approx) + "</span>" : "");
  }

  function infoCards(item) {
    var delivery = item.kind === "ritual" || item.kind === "healing" ? C.DELIVERY.ritual : C.DELIVERY.reading;
    var html =
      '<div class="info-card">' +
      icon("clock", 20) +
      "<div><h3>Plazo estimado · " +
      esc(delivery.title) +
      "</h3><p>" +
      esc(delivery.text) +
      "</p></div></div>";
    if (item.kind === "ritual" || item.kind === "healing") {
      var follow = C.POLICIES[5];
      html += '<div class="info-card">' + icon("moon", 20) + "<div><h3>" + esc(follow.title) + "</h3><p>" + esc(follow.text) + "</p></div></div>";
    }
    return html;
  }

  function notFound() {
    return (
      '<div class="empty"><span class="empty-ico">' +
      icon("search", 28) +
      '</span><h1 class="h2">No encontramos ese servicio</h1><p>Puede que el enlace esté desactualizado. Explorá el catálogo completo para encontrarlo.</p>' +
      '<a class="btn primary" href="#/explorar">Explorar servicios</a></div>'
    );
  }

  function render(route) {
    var item = PT.byId[route.id];
    if (!item) return notFound();
    if (route.fresh || currentId !== item.id) {
      qty = 1;
      currentId = item.id;
    }
    var cur = PT.ui.activeCurrency();
    var inCartQty = PT.store.qtyOf(item.id);
    var intent = null;
    C.INTENTS.forEach(function (i) {
      if (!intent && i.cats.indexOf(item.category) !== -1) intent = i;
    });
    var rel = related(item);

    var altList = PT.ui
      .altPrices(item, cur)
      .map(function (p) {
        return '<li class="' + (p.cur === cur ? "is-active" : "") + '"><span>' + esc(p.label) + "</span><b>" + esc(p.value) + "</b></li>";
      })
      .join("");

    var paypalNote =
      cur === "paypal"
        ? "Estás viendo el precio con tarifa PayPal."
        : "Si abonás con PayPal, el valor es <b>" + esc(PT.money(item.paypal, "paypal")) + "</b> (incluye la tarifa PayPal).";

    return (
      '<article class="detail">' +
      '<div class="detail-bar"><button type="button" class="btn ghost sm" data-act="back" data-fallback="#/explorar">' +
      icon("arrowLeft", 18) +
      "Volver</button>" +
      "</div>" +
      '<header class="detail-head"><p class="eyebrow"><a href="#/explorar' +
      (intent ? "?i=" + intent.id : "") +
      '">' +
      esc(item.category) +
      "</a> · " +
      esc(C.KIND_LABEL[item.kind] || "Servicio") +
      "</p><h1>" +
      esc(item.name) +
      "</h1></header>" +
      '<div class="detail-grid">' +
      '<div class="detail-main"><p class="detail-desc">' +
      esc(item.description) +
      "</p>" +
      infoCards(item) +
      "</div>" +
      '<aside class="buy-card" aria-label="Precio y reserva">' +
      '<p class="label">Precio</p>' +
      '<div class="buy-price price-stack big">' +
      PT.ui.priceHTML(item, cur) +
      "</div>" +
      '<ul class="alt-prices">' +
      altList +
      "</ul>" +
      '<p class="note">' +
      paypalNote +
      "</p>" +
      '<div class="buy-row"><span class="label" id="qtyLabel">Cantidad</span>' +
      '<div class="stepper" role="group" aria-labelledby="qtyLabel">' +
      '<button type="button" data-act="dqty" data-d="-1" aria-label="Menos cantidad" data-fk="dq-m"' +
      (qty <= 1 ? " disabled" : "") +
      ">" +
      icon("minus", 18) +
      '</button><output id="dqty" aria-live="polite">' +
      qty +
      '</output><button type="button" data-act="dqty" data-d="1" aria-label="Más cantidad" data-fk="dq-p"' +
      (qty >= PT.store.MAX_QTY ? " disabled" : "") +
      ">" +
      icon("plus", 18) +
      "</button></div></div>" +
      '<p class="buy-sub"><span>Subtotal</span><span id="dsub">' +
      subtotalHTML(item) +
      "</span></p>" +
      (inCartQty
        ? '<p class="in-cart-note">' + icon("check", 16) + "Ya tenés " + inCartQty + " en el carrito. <a href=\"#/carrito\">Ver carrito</a></p>"
        : "") +
      '<button type="button" class="btn primary full lg" data-act="detail-add" data-id="' +
      esc(item.id) +
      '" data-fk="detail-add">' +
      icon("plus", 20) +
      "Agregar al carrito</button>" +
      '<a class="btn ghost full" data-act="wa-single" data-id="' +
      esc(item.id) +
      '" href="' +
      esc(U.waUrl(waLinkMessage(item))) +
      '" target="_blank" rel="noopener noreferrer">' +
      icon("whatsapp", 18) +
      "Consultar por WhatsApp</a>" +
      "</aside></div>" +
      (rel.length
        ? '<section class="block" aria-labelledby="relTitle"><div class="block-head"><h2 id="relTitle">También en ' +
          esc(item.category) +
          '</h2></div><ul class="rows">' +
          rel
            .map(function (x) {
              return PT.views.explorar.rowHTML(x, false);
            })
            .join("") +
          "</ul></section>"
        : "") +
      '<div class="buybar"><div class="buybar-price"><span class="label">Total</span><span id="dsub2">' +
      subtotalHTML(item) +
      '</span></div><button type="button" class="btn primary lg" data-act="detail-add" data-id="' +
      esc(item.id) +
      '">' +
      icon("plus", 20) +
      "Agregar</button></div>" +
      "</article>"
    );
  }

  function changeQty(delta) {
    var item = PT.byId[currentId];
    if (!item) return;
    qty = Math.max(1, Math.min(PT.store.MAX_QTY, qty + delta));
    U.qs("#dqty").textContent = String(qty);
    U.qs("#dsub").innerHTML = subtotalHTML(item);
    U.qs("#dsub2").innerHTML = subtotalHTML(item);
    var minus = U.qs('[data-act="dqty"][data-d="-1"]');
    var plus = U.qs('[data-act="dqty"][data-d="1"]');
    if (minus) minus.disabled = qty <= 1;
    if (plus) plus.disabled = qty >= PT.store.MAX_QTY;
    var wa = U.qs('[data-act="wa-single"]');
    if (wa) wa.setAttribute("href", U.waUrl(waLinkMessage(item)));
  }

  function addToCart(id) {
    var item = PT.byId[id];
    if (!item) return;
    var n = qty;
    PT.store.add(id, n);
    PT.analytics.track("add_to_cart", PT.ui.itemPayload(item, n));
    U.toast(n > 1 ? n + " agregados al carrito" : "Agregado al carrito", { actionLabel: "Ver carrito", href: "#/carrito" });
    qty = 1;
    PT.app.rerender();
  }

  PT.views.servicio = {
    title: function (route) {
      var item = PT.byId[route.id];
      return item ? item.name : "Servicio";
    },
    render: render,
    changeQty: changeQty,
    addToCart: addToCart
  };
})((window.PT = window.PT || {}));
