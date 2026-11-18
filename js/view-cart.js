/* Cart and checkout: a four step flow (Resumen, Tus datos, Pago, Confirmar) that ends in a WhatsApp message. */
(function (PT) {
  "use strict";

  var U = PT.util;
  var esc = U.esc;
  var icon = PT.icon;
  var C = PT.content;
  var money = PT.money;

  var TOTAL_STEPS = 4;

  // ---- messages (same fields and layout as v2) ---------------------------------------
  function lineLabel(x) {
    return x.name + (x.qty > 1 ? " x" + x.qty : "");
  }

  function buildCartMessage() {
    var cur = PT.store.getCurrency();
    var c = PT.store.calc(cur);
    var lines = ["Hola Pilar ✨ Quisiera consultar por los siguientes servicios de mi carrito:", ""];
    PT.store.items().forEach(function (e) {
      lines.push("• " + lineLabel({ name: e.item.name, qty: e.qty }) + " (" + money(e.item[cur] * e.qty, cur) + ")");
    });
    lines.push("");
    lines.push("Total de referencia: " + money(c.total, cur));
    lines.push("¿Cómo podemos coordinar la fecha y medio de pago? ¡Muchas gracias!");
    return lines.join("\n");
  }

  function composeOrderMessage(order) {
    var cur = order.currency;
    return [
      "Hola Pilar ✨ Acabo de realizar mi pedido desde la web.",
      "🔖 *N° de Pedido:* #" + order.orderId,
      "",
      "👤 *Nombre:* " + order.name,
      "📱 *WhatsApp:* " + order.wa,
      order.ig ? "📷 *Instagram:* " + order.ig : null,
      order.mail ? "✉️ *Correo:* " + order.mail : null,
      "",
      "🛒 *Servicios:*"
    ]
      .concat(
        order.items.map(function (x) {
          return "• " + lineLabel(x) + " — " + money(x[cur] * x.qty, cur);
        })
      )
      .concat([
        order.calc.disc ? "🏷️ Promo 3+ lecturas: -" + money(order.calc.disc, cur) : null,
        "💰 *Total:* " + money(order.calc.total, cur) + " (" + order.payTitle + ")",
        order.notes ? "📝 *Notas:* " + order.notes : null,
        "",
        "Adjunto a continuación el comprobante de transferencia ✨"
      ])
      .filter(Boolean)
      .join("\n");
  }

  function composeSummaryText(order) {
    var cur = order.currency;
    return [
      "PILAR TAROT ✦ Pedido #" + order.orderId,
      "Fecha: " + order.date,
      "Cliente: " + order.name + " (WhatsApp: " + order.wa + ")",
      order.ig ? "Instagram: " + order.ig : null,
      order.mail ? "Correo: " + order.mail : null,
      "",
      "Servicios:"
    ]
      .concat(
        order.items.map(function (x) {
          return "• " + lineLabel(x) + " — " + money(x[cur] * x.qty, cur);
        })
      )
      .concat([
        order.calc.disc ? "Descuento 10% OFF: -" + money(order.calc.disc, cur) : null,
        "Total: " + money(order.calc.total, cur) + " (" + order.payTitle + ")",
        order.notes ? "Notas: " + order.notes : null,
        "",
        C.CONTACT.phoneNote
      ])
      .filter(Boolean)
      .join("\n");
  }

  // ---- validation (same rules as v2) -----------------------------------------------------
  var FIELD_IDS = { name: "f-name", wa: "f-wa", mail: "f-mail" };

  function fieldError(key, value) {
    var val = String(value || "").trim();
    if (key === "name") {
      if (!val) return "Por favor ingresa tu nombre y apellido";
      if (val.length < 3) return "El nombre debe tener al menos 3 letras";
    } else if (key === "wa") {
      if (!val) return "Por favor ingresa tu número de WhatsApp";
      if (val.replace(/\D/g, "").length < 8) return "Ingresa un número válido con código de área";
    } else if (key === "mail") {
      if (val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return "Ingresa un correo electrónico válido";
    }
    return "";
  }

  function showFieldError(key, message) {
    var input = U.qs("#" + FIELD_IDS[key]);
    if (!input) return;
    var wrap = input.closest(".field");
    var errEl = U.qs("#" + FIELD_IDS[key] + "-err");
    if (wrap) wrap.classList.toggle("has-error", !!message);
    if (errEl) errEl.textContent = message || "";
    if (message) {
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", errEl ? errEl.id : "");
    } else {
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
    }
  }

  function dataIsValid() {
    var d = PT.store.getDraft();
    return !fieldError("name", d.name) && !fieldError("wa", d.wa) && !fieldError("mail", d.mail);
  }

  function validateDataStep() {
    var d = PT.store.getDraft();
    var firstBad = null;
    ["name", "wa", "mail"].forEach(function (key) {
      var msg = fieldError(key, d[key]);
      showFieldError(key, msg);
      if (msg && !firstBad) firstBad = key;
    });
    if (firstBad) {
      var el = U.qs("#" + FIELD_IDS[firstBad]);
      if (el) el.focus();
      return false;
    }
    return true;
  }

  // ---- navigation ---------------------------------------------------------------------------
  function stepHash(n) {
    return n <= 1 ? "#/carrito" : "#/carrito?paso=" + n;
  }
  function goStep(n) {
    PT.router.go(stepHash(n));
  }

  function currentStep(route) {
    var n = parseInt(route.query.paso, 10);
    if (!(n >= 1 && n <= TOTAL_STEPS)) n = 1;
    return n;
  }

  // ---- HTML pieces ----------------------------------------------------------------------------
  function promoText(c, cur) {
    if (c.readCount === 0) return "Elige 3 o más lecturas de tarot y obtén <b>10% OFF</b> automático.";
    if (c.readCount === 1) return "Te faltan <b>2 lecturas</b> para activar el <b>10% OFF</b> en tus consultas.";
    if (c.readCount === 2) return "¡Casi! Te falta solo <b>1 lectura</b> para activar el <b>10% OFF</b>.";
    return "¡Genial! Tienes aplicado el <b>10% OFF</b> en tus " + c.readCount + " lecturas (-" + esc(money(c.disc, cur)) + ").";
  }

  function totalsHTML(c, cur, cls) {
    var approx = cur === "ars" ? "" : PT.pricing.localApprox(c.total);
    var points = U.calcPoints(c.total, cur);
    return (
      '<div class="totals ' +
      (cls || "") +
      '">' +
      '<div class="trow"><span>Subtotal</span><b>' +
      esc(money(c.subtotal, cur)) +
      "</b></div>" +
      (c.disc ? '<div class="trow disc"><span>Descuento</span><b>-' + esc(money(c.disc, cur)) + "</b></div>" : "") +
      '<div class="trow total"><span>Total a abonar</span><b>' +
      esc(money(c.total, cur)) +
      "</b></div>" +
      (approx ? '<p class="approx-line">' + esc(approx) + " · valor aproximado según tipo de cambio de referencia</p>" : "") +
      '<p class="points">' +
      icon("moon", 16) +
      "<span>Acumulas <b>+" +
      points +
      " puntos</b> para tu Círculo Pilar</span></p></div>"
    );
  }

  function progressHTML(step) {
    return (
      '<nav aria-label="Progreso del pedido"><ol class="progress">' +
      C.STEPS.map(function (label, i) {
        var n = i + 1;
        var state = n < step ? "is-done" : n === step ? "is-current" : "";
        var inner =
          '<span class="pn">' + (n < step ? icon("check", 14) : n) + '</span><span class="pl">' + esc(label) + "</span>";
        return (
          '<li class="' +
          state +
          '"' +
          (n === step ? ' aria-current="step"' : "") +
          ">" +
          (n < step ? '<a href="' + stepHash(n) + '" aria-label="Volver al paso ' + n + ": " + esc(label) + '">' + inner + "</a>" : inner) +
          "</li>"
        );
      }).join("") +
      "</ol></nav>"
    );
  }

  function emptyHTML() {
    return (
      '<header class="view-head"><div><p class="eyebrow">Tu pedido</p><h1>Carrito</h1></div></header>' +
      '<div class="empty"><span class="empty-ico">' +
      icon("bag", 30) +
      "</span><h2>Aún no has elegido servicios</h2>" +
      "<p>Para continuar con tu reserva y pago, primero selecciona una o más consultas o lecturas desde el catálogo.</p>" +
      '<a class="btn primary" href="#/explorar">Explorar catálogo de servicios</a>' +
      '<a class="btn ghost" href="' +
      esc(U.waUrl(C.WA_TEXT.browse)) +
      '" target="_blank" rel="noopener noreferrer">' +
      icon("whatsapp", 18) +
      "Consultar por WhatsApp</a></div>"
    );
  }

  // step 1: review
  function stepSummary(items, c, cur) {
    return (
      '<h2 class="step-title">1. Resumen</h2>' +
      '<p class="currency-indicator">' +
      icon("globe", 16) +
      "<span>" +
      PT.ui.currencyNoteHTML(cur) +
      '</span><button type="button" class="link-btn" data-act="open-region">Cambiar</button></p>' +
      '<ul class="clines">' +
      items
        .map(function (e) {
          var it = e.item;
          var lineTotal = it[cur] * e.qty;
          var approx = cur === "ars" ? "" : PT.pricing.localApprox(lineTotal);
          return (
            '<li class="cline"><div class="cline-main"><a class="cline-name" href="#/servicio/' +
            encodeURIComponent(it.id) +
            '">' +
            esc(it.name) +
            '</a><span class="cline-cat">' +
            esc(it.category) +
            "</span></div>" +
            '<div class="stepper sm" role="group" aria-label="Cantidad de ' +
            esc(it.name) +
            '"><button type="button" data-act="line-qty" data-id="' +
            esc(it.id) +
            '" data-d="-1" aria-label="Menos cantidad de ' +
            esc(it.name) +
            '" data-fk="lq-' +
            esc(it.id) +
            '-m"' +
            (e.qty <= 1 ? " disabled" : "") +
            ">" +
            icon("minus", 16) +
            "</button><output>" +
            e.qty +
            '</output><button type="button" data-act="line-qty" data-id="' +
            esc(it.id) +
            '" data-d="1" aria-label="Más cantidad de ' +
            esc(it.name) +
            '" data-fk="lq-' +
            esc(it.id) +
            '-p"' +
            (e.qty >= PT.store.MAX_QTY ? " disabled" : "") +
            ">" +
            icon("plus", 16) +
            "</button></div>" +
            '<div class="cline-price price-stack"><span class="price">' +
            esc(money(lineTotal, cur)) +
            "</span>" +
            (approx ? '<span class="approx">' + esc(approx) + "</span>" : "") +
            "</div>" +
            '<button type="button" class="icon-btn" data-act="line-remove" data-id="' +
            esc(it.id) +
            '" aria-label="Eliminar ' +
            esc(it.name) +
            ' del carrito">' +
            icon("trash", 18) +
            "</button></li>"
          );
        })
        .join("") +
      "</ul>" +
      '<p class="promo-note">' +
      icon("sparkle", 16) +
      "<span>" +
      promoText(c, cur) +
      "</span></p>" +
      totalsHTML(c, cur, "only-mobile") +
      '<div class="step-links"><a class="btn ghost sm" href="#/explorar">' +
      icon("plus", 16) +
      'Agregar más servicios</a><a class="btn ghost sm" data-act="wa-cart" href="' +
      esc(U.waUrl(buildCartMessage())) +
      '" target="_blank" rel="noopener noreferrer">' +
      icon("whatsapp", 16) +
      'Coordinar por WhatsApp</a><button type="button" class="btn ghost sm" data-act="clear-cart">' +
      icon("trash", 16) +
      "Vaciar carrito</button></div>"
    );
  }

  // step 2: contact data
  function stepData() {
    var d = PT.store.getDraft();
    function field(key, label, attrs, extra) {
      var id = FIELD_IDS[key] || "f-" + key;
      return (
        '<div class="field"><label for="' +
        id +
        '">' +
        label +
        '</label><input id="' +
        id +
        '" name="' +
        key +
        '" data-draft="' +
        key +
        '" value="' +
        esc(d[key]) +
        '" ' +
        attrs +
        ">" +
        '<span class="field-error" id="' +
        id +
        '-err" role="alert"></span></div>'
      );
    }
    return (
      '<h2 class="step-title">2. Tus datos de contacto</h2>' +
      '<p class="muted">Completa tus datos para preparar tu lectura y personalizar la atención.</p>' +
      '<div class="formgrid">' +
      field("name", "Nombre completo *", 'placeholder="Nombre y apellido" autocomplete="name" required') +
      field("wa", "WhatsApp *", 'type="tel" inputmode="tel" placeholder="+54..." autocomplete="tel" required') +
      field("ig", "Instagram (opcional)", 'placeholder="@usuario" autocomplete="off"') +
      field("mail", "Correo (opcional)", 'type="email" placeholder="correo@ejemplo.com" autocomplete="email"') +
      '<div class="field full"><label for="f-notes">Datos para el trabajo / observaciones</label>' +
      '<textarea id="f-notes" name="notes" data-draft="notes" rows="4" placeholder="Puedes añadir aquí información útil o preguntas puntuales. Los datos completos de las personas involucradas se solicitan después del pago cuando corresponda.">' +
      esc(d.notes) +
      "</textarea></div></div>"
    );
  }

  function payBodyHTML(key, cur) {
    var data = PT.PAYMENT[key];
    var c = PT.store.calc(PT.pricing.payToCurrency(key));
    var pcur = PT.pricing.payToCurrency(key);
    var html = '<div class="pay-line"><span>Total a abonar</span><b>' + esc(money(c.total, pcur)) + "</b></div>";
    if (data.desc) html += '<p class="muted">' + esc(data.desc) + "</p>";
    (data.rows || []).forEach(function (r) {
      html +=
        '<div class="copyrow"><span>' +
        esc(r.label) +
        ': <b>' +
        esc(r.value) +
        '</b></span><button type="button" class="copy-btn" data-act="copy" data-value="' +
        esc(r.value) +
        '" aria-label="Copiar ' +
        esc(r.label) +
        '">' +
        icon("copy", 16) +
        "<span>Copiar</span></button></div>";
    });
    if (data.holder) html += '<p class="pay-holder">Titular: <b>' + esc(data.holder) + "</b></p>";
    if (data.link) {
      html +=
        '<a class="btn ghost full" href="' +
        esc(data.link.href) +
        '" target="_blank" rel="noopener noreferrer">' +
        icon("external", 16) +
        esc(data.link.text) +
        "</a>";
    }
    return html;
  }

  var PAY_SUB = {
    arg: "ARS · CBU / Alias",
    paypal: "USD · tarifa PayPal del catálogo",
    prex: "Uruguay, Paraguay, Canadá, México, Brasil y Chile",
    binance: "USD / USDT"
  };

  function stepPay(cur) {
    var selected = PT.store.getSelectedPay();
    var methods = PT.pricing.getAvailableMethods();
    return (
      '<h2 class="step-title">3. Forma de pago y cuentas</h2>' +
      '<div class="panel"><p class="label">País y moneda</p>' +
      PT.ui.regionControlsHTML("payCountry") +
      "</div>" +
      '<div class="proof"><span class="proof-ico">' +
      icon("sparkle", 20) +
      "</span><div><strong>Importante para confirmar tu reserva:</strong>" +
      "<p>En lo posible, por favor <b>adjunta tu comprobante de transferencia apenas envíes tu pedido por WhatsApp</b>. Así Pilar podrá verificar el pago al instante e iniciar tu lectura o ritual sin demoras.</p></div></div>" +
      '<div class="pays" role="radiogroup" aria-label="Medio de pago">' +
      methods
        .map(function (key) {
          var on = key === selected;
          var pcur = PT.pricing.payToCurrency(key);
          var total = PT.store.calc(pcur).total;
          return (
            '<div class="pay' +
            (on ? " is-on" : "") +
            '"><label class="pay-head"><input type="radio" class="sr-radio" name="pay" value="' +
            key +
            '" data-change="pay" data-fk="pay-' +
            key +
            '"' +
            (on ? " checked" : "") +
            '><span class="pay-dot" aria-hidden="true"></span><span class="pay-text"><b>' +
            esc(PT.PAYMENT[key].title) +
            "</b><small>" +
            esc(PAY_SUB[key]) +
            '</small></span><span class="pay-amount">' +
            esc(money(total, pcur)) +
            "</span></label>" +
            (on ? '<div class="pay-body">' + payBodyHTML(key, cur) + "</div>" : "") +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  // step 4: confirm
  function stepConfirm(items, c, cur) {
    var d = PT.store.getDraft();
    var pay = PT.PAYMENT[PT.store.getSelectedPay()] || PT.PAYMENT.arg;
    function row(label, value) {
      return value ? '<div class="kv"><dt>' + label + "</dt><dd>" + esc(value) + "</dd></div>" : "";
    }
    return (
      '<h2 class="step-title">4. Confirmá y enviá tu pedido</h2>' +
      '<section class="recap"><div class="recap-head"><h3>Tus datos</h3><a class="link-btn" href="' +
      stepHash(2) +
      '">Editar</a></div><dl>' +
      row("Nombre", d.name) +
      row("WhatsApp", d.wa) +
      row("Instagram", d.ig) +
      row("Correo", d.mail) +
      row("Observaciones", d.notes) +
      "</dl></section>" +
      '<section class="recap"><div class="recap-head"><h3>Método de pago</h3><a class="link-btn" href="' +
      stepHash(3) +
      '">Cambiar</a></div><p><b>' +
      esc(pay.title) +
      "</b> · " +
      esc(PT.ui.priceNote(cur)) +
      "</p></section>" +
      '<section class="recap"><div class="recap-head"><h3>Servicios</h3><a class="link-btn" href="' +
      stepHash(1) +
      '">Editar</a></div><ul class="recap-items">' +
      items
        .map(function (e) {
          return "<li><span>" + esc(lineLabel({ name: e.item.name, qty: e.qty })) + "</span><b>" + esc(money(e.item[cur] * e.qty, cur)) + "</b></li>";
        })
        .join("") +
      "</ul></section>" +
      totalsHTML(c, cur, "") +
      '<label class="terms' +
      (d.terms ? "" : "") +
      '" id="termsLabel"><input id="f-terms" type="checkbox" data-draft="terms"' +
      (d.terms ? " checked" : "") +
      ' required><span>Confirmo que leí y acepto las <button type="button" class="link-btn" data-act="open-terms">condiciones del servicio</button> (responsabilidad espiritual y no reembolso).</span></label>' +
      '<p class="field-error" id="termsError" role="alert"></p>'
    );
  }

  function asideHTML(items, c, cur) {
    return (
      '<aside class="cart-aside" aria-label="Resumen del pedido"><div class="aside-head"><div><p class="eyebrow">Tu selección</p><h2>Resumen</h2></div><span class="badge-count">' +
      PT.store.unitCount() +
      " servicios</span></div><ul class=\"aside-items\">" +
      items
        .map(function (e) {
          return "<li><span>" + esc(lineLabel({ name: e.item.name, qty: e.qty })) + "</span><b>" + esc(money(e.item[cur] * e.qty, cur)) + "</b></li>";
        })
        .join("") +
      "</ul>" +
      totalsHTML(c, cur, "") +
      "</aside>"
    );
  }

  // ---- success ------------------------------------------------------------------------------------
  function successHTML(order) {
    var cur = order.currency;
    var points = U.calcPoints(order.calc.total, cur);
    function row(label, value) {
      return value ? '<div class="kv"><dt>' + label + "</dt><dd>" + esc(value) + "</dd></div>" : "";
    }
    return (
      '<header class="view-head"><div><p class="eyebrow">Pedido enviado</p><h1>¡Gracias por tu pedido!</h1></div></header>' +
      '<div class="success">' +
      '<span class="success-badge">' +
      icon("sparkle", 16) +
      "Pedido generado</span>" +
      '<p class="lead">Tu pedido <b>#' +
      esc(order.orderId) +
      "</b> fue preparado con éxito para coordinar con Pilar.</p>" +
      '<ol class="success-steps">' +
      '<li><span class="step-n">1</span><div><strong>Envía tu mensaje por WhatsApp</strong><p>Se preparó la conversación oficial con el detalle completo. Si tu navegador bloqueó la ventana, puedes pulsar en "Reabrir WhatsApp" abajo. Recuerda adjuntar tu comprobante de transferencia.</p></div></li>' +
      '<li><span class="step-n">2</span><div><strong>Confirmación y seguimiento</strong><p>Pilar verificará tu comprobante y confirmará el inicio de tu lectura o ritual y la fecha agendada.</p></div></li></ol>' +
      '<div class="btn-row">' +
      '<a class="btn primary" id="reopenWa" href="' +
      esc(U.waUrl(composeOrderMessage(order))) +
      '" target="_blank" rel="noopener noreferrer">' +
      icon("whatsapp", 18) +
      "Reabrir WhatsApp</a>" +
      '<button type="button" class="btn ghost" data-act="copy-summary">' +
      icon("copy", 18) +
      "Copiar resumen del pedido</button>" +
      '<button type="button" class="btn ghost" data-act="new-order">Realizar otro pedido</button></div>' +
      '<section class="recap order-box"><div class="recap-head"><h3>Resumen de pedido</h3><span class="tag">#' +
      esc(order.orderId) +
      '</span></div><p class="muted">' +
      esc(order.date) +
      "</p><dl>" +
      row("Cliente", order.name) +
      row("WhatsApp", order.wa) +
      row("Instagram", order.ig) +
      row("Correo", order.mail) +
      row("Observaciones", order.notes) +
      row("Método de pago", order.payTitle) +
      '</dl><ul class="recap-items">' +
      order.items
        .map(function (x) {
          return "<li><span>" + esc(lineLabel(x)) + "</span><b>" + esc(money(x[cur] * x.qty, cur)) + "</b></li>";
        })
        .join("") +
      (order.calc.disc
        ? '<li class="disc"><span>Promo 3+ lecturas (10% OFF)</span><b>-' + esc(money(order.calc.disc, cur)) + "</b></li>"
        : "") +
      '</ul><div class="trow total"><span>Total a Abonar</span><b>' +
      esc(money(order.calc.total, cur)) +
      '</b></div><p class="points">' +
      icon("moon", 16) +
      "<span>Recompensa Círculo Pilar: <b>+" +
      points +
      " pts Círculo Pilar</b></span></p></section></div>"
    );
  }

  // ---- main render --------------------------------------------------------------------------------
  function render(route) {
    var items = PT.store.items();
    var order = PT.store.getLastOrder();
    if (!items.length) return order ? successHTML(order) : emptyHTML();

    var step = currentStep(route);
    // deep links to later steps need valid contact data; otherwise send the visitor back to step 2
    if (step >= 3 && !dataIsValid()) {
      step = 2;
      PT.router.replace(stepHash(2));
    }

    var cur = PT.store.getCurrency();
    var c = PT.store.calc(cur);
    var body;
    if (step === 1) body = stepSummary(items, c, cur);
    else if (step === 2) body = stepData();
    else if (step === 3) body = stepPay(cur);
    else body = stepConfirm(items, c, cur);

    var nextLabel = ["Continuar a tus datos", "Continuar al pago", "Continuar a la confirmación", "Confirmar y enviar pedido por WhatsApp"][step - 1];
    var back =
      step === 1
        ? '<a class="btn ghost" href="#/explorar">' + icon("arrowLeft", 18) + '<span class="hide-sm">Seguir explorando</span></a>'
        : '<button type="button" class="btn ghost" data-act="step-prev" data-step="' +
          step +
          '">' +
          icon("arrowLeft", 18) +
          '<span class="hide-sm">Atrás</span></button>';

    return (
      '<header class="view-head"><div><p class="eyebrow">Paso ' +
      step +
      " de " +
      TOTAL_STEPS +
      '</p><h1>Carrito</h1></div>' +
      "</header>" +
      progressHTML(step) +
      '<div class="cart-grid"><form id="stepForm" class="step" data-submit="step" data-step="' +
      step +
      '" novalidate>' +
      body +
      '<div class="actionbar"><div class="actionbar-in">' +
      back +
      '<div class="actionbar-total"><span class="label">Total</span><b>' +
      esc(money(c.total, cur)) +
      '</b></div><button type="submit" class="btn primary lg' +
      (step === TOTAL_STEPS ? " wa" : "") +
      '" data-fk="step-next">' +
      (step === TOTAL_STEPS ? icon("whatsapp", 20) : "") +
      '<span class="next-label">' +
      nextLabel +
      "</span>" +
      (step === TOTAL_STEPS ? "" : icon("arrowRight", 18)) +
      "</button></div></div></form>" +
      asideHTML(items, c, cur) +
      "</div>"
    );
  }

  // ---- actions --------------------------------------------------------------------------------------
  function submitOrder() {
    var items = PT.store.items();
    if (!items.length) {
      U.toast("Agrega al menos un servicio al carrito");
      return;
    }
    if (!dataIsValid()) {
      U.toast("Por favor completa los campos obligatorios");
      goStep(2);
      return;
    }
    var d = PT.store.getDraft();
    if (!d.terms) {
      var label = U.qs("#termsLabel");
      var err = U.qs("#termsError");
      if (label) label.classList.add("has-error");
      if (err) err.textContent = "Por favor acepta las condiciones del servicio para continuar";
      var box = U.qs("#f-terms");
      if (box) {
        box.setAttribute("aria-invalid", "true");
        box.setAttribute("aria-describedby", "termsError");
        box.focus();
      }
      U.toast("Por favor completa los campos obligatorios");
      return;
    }

    var currency = PT.store.getCurrency();
    var payKey = PT.store.getSelectedPay();
    var payInfo = PT.PAYMENT[payKey] || PT.PAYMENT.arg;
    var c = PT.store.calc(currency);
    var orderId = PT.store.generateOrderId();
    var order = {
      orderId: orderId,
      date: new Date().toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }),
      name: d.name.trim(),
      wa: d.wa.trim(),
      ig: d.ig.trim(),
      mail: d.mail.trim(),
      notes: d.notes.trim(),
      items: items.map(function (e) {
        return { id: e.item.id, name: e.item.name, category: e.item.category, ars: e.item.ars, usd: e.item.usd, paypal: e.item.paypal, qty: e.qty };
      }),
      calc: c,
      currency: currency,
      payType: payKey,
      payTitle: payInfo.title
    };

    PT.store.setLastOrder(order);
    // empty the cart so the same order cannot be sent twice
    PT.store.clear();

    var waUrl = U.waUrl(composeOrderMessage(order));
    try {
      window.open(waUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      /* the success screen offers a "Reabrir WhatsApp" link */
    }

    PT.analytics.track("purchase", {
      transaction_id: orderId,
      value: c.total,
      currency: PT.analytics.gaCurrency(currency),
      payment_type: payInfo.title,
      items: order.items.map(function (x) {
        return { item_id: x.id, item_name: x.name, item_category: x.category, price: x[currency], quantity: x.qty };
      })
    });

    PT.router.go("#/carrito", { force: true });
  }

  PT.onSubmit.step = function (form) {
    var step = parseInt(form.getAttribute("data-step"), 10) || 1;
    if (step === 1) {
      var cur = PT.store.getCurrency();
      PT.analytics.track("begin_checkout", {
        currency: PT.analytics.gaCurrency(cur),
        value: PT.store.calc(cur).total,
        items: PT.store.items().map(function (e) {
          return { item_id: e.item.id, item_name: e.item.name, item_category: e.item.category, price: e.item[cur], quantity: e.qty };
        })
      });
      goStep(2);
    } else if (step === 2) {
      if (!validateDataStep()) {
        U.toast("Completa los datos obligatorios para continuar");
        return;
      }
      goStep(3);
    } else if (step === 3) {
      goStep(4);
    } else {
      submitOrder();
    }
  };

  PT.acts["step-prev"] = function (el) {
    var step = parseInt(el.getAttribute("data-step"), 10) || 2;
    goStep(Math.max(1, step - 1));
  };

  PT.acts["line-qty"] = function (el) {
    var id = el.getAttribute("data-id");
    PT.store.setQty(id, PT.store.qtyOf(id) + parseInt(el.getAttribute("data-d"), 10));
    PT.app.rerender();
  };

  PT.acts["line-remove"] = function (el) {
    var id = el.getAttribute("data-id");
    var item = PT.byId[id];
    if (item) PT.analytics.track("remove_from_cart", PT.ui.itemPayload(item, PT.store.qtyOf(id)));
    PT.store.remove(id);
    PT.app.rerender();
  };

  PT.acts["clear-cart"] = function () {
    if (!PT.store.lineCount()) {
      U.toast("Tu carrito ya está vacío");
      return;
    }
    var backup = PT.store.snapshot();
    PT.store.clear();
    PT.app.rerender();
    U.toast("Carrito vaciado", {
      actionLabel: "Deshacer",
      duration: 5000,
      onAction: function () {
        PT.store.restore(backup);
        PT.app.rerender();
        U.toast("Carrito restaurado");
      }
    });
  };

  PT.acts["wa-cart"] = function () {
    var cur = PT.store.getCurrency();
    PT.analytics.track("whatsapp_checkout_click", {
      currency: PT.analytics.gaCurrency(cur),
      value: PT.store.calc(cur).total,
      items: PT.store.items().map(function (e) {
        return { item_id: e.item.id, item_name: e.item.name, item_category: e.item.category, price: e.item[cur], quantity: e.qty };
      })
    });
  };

  PT.acts.copy = function (el) {
    var value = el.getAttribute("data-value");
    U.copyToClipboard(value).then(function (ok) {
      if (!ok) {
        U.toast("No se pudo copiar. Copialo manualmente.");
        return;
      }
      U.toast("Copiado al portapapeles");
      var label = U.qs("span", el);
      if (label) {
        var old = label.textContent;
        label.textContent = "Copiado";
        el.classList.add("is-done");
        setTimeout(function () {
          label.textContent = old;
          el.classList.remove("is-done");
        }, 1500);
      }
    });
  };

  PT.acts["open-terms"] = function () {
    PT.ui.openTermsSheet();
  };

  PT.acts["accept-terms"] = function () {
    PT.store.patchDraft({ terms: true });
    PT.ui.closeSheet();
    var box = U.qs("#f-terms");
    if (box) {
      box.checked = true;
      box.removeAttribute("aria-invalid");
      box.removeAttribute("aria-describedby");
    }
    var label = U.qs("#termsLabel");
    if (label) label.classList.remove("has-error");
    var err = U.qs("#termsError");
    if (err) err.textContent = "";
  };

  PT.acts["copy-summary"] = function () {
    var order = PT.store.getLastOrder();
    if (!order) return;
    U.copyToClipboard(composeSummaryText(order)).then(function (ok) {
      U.toast(ok ? "Resumen copiado al portapapeles" : "No se pudo copiar el resumen");
    });
  };

  PT.acts["new-order"] = function () {
    PT.store.setLastOrder(null);
    PT.store.clear();
    PT.store.resetDraftExtras();
    PT.router.go("#/explorar");
  };

  PT.onChange.pay = function (el) {
    PT.store.setPay(el.value); // the store notifies and the app re-renders
  };

  // draft inputs: store while typing, clear or refresh errors as the visitor fixes them
  PT.onInput.draft = function (el) {
    var key = el.getAttribute("data-draft");
    if (el.type === "checkbox") {
      PT.store.patchDraft({ terms: el.checked });
      if (el.checked) {
        var label = U.qs("#termsLabel");
        var err = U.qs("#termsError");
        if (label) label.classList.remove("has-error");
        if (err) err.textContent = "";
        el.removeAttribute("aria-invalid");
        el.removeAttribute("aria-describedby");
      }
      return;
    }
    var patch = {};
    patch[key] = el.value;
    PT.store.patchDraft(patch);
    if (FIELD_IDS[key] && el.closest(".field").classList.contains("has-error")) showFieldError(key, fieldError(key, el.value));
  };

  PT.validateDraftField = function (el) {
    var key = el.getAttribute("data-draft");
    if (FIELD_IDS[key]) showFieldError(key, fieldError(key, el.value));
  };

  PT.views.carrito = {
    title: function () {
      var order = PT.store.getLastOrder();
      if (!PT.store.lineCount() && order) return "Pedido enviado";
      return "Carrito";
    },
    render: render,
    composeOrderMessage: composeOrderMessage,
    composeSummaryText: composeSummaryText,
    buildCartMessage: buildCartMessage
  };
})((window.PT = window.PT || {}));
