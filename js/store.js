/* Application state: cart (with quantities), selected payment method, checkout draft and last order.
   The payment method is the single source of truth: the price column (ars / usd / paypal) derives from it. */
(function (PT) {
  "use strict";

  var U = PT.util;
  var pricing = PT.pricing;

  var CART_KEY = "pilar_tarot_cart_v3";
  var PAY_KEY = "pilar_tarot_pay_v2";
  var PAY_EXPLICIT_KEY = "pilar_tarot_pay_explicit_v3";
  var ORDER_KEY = "pilar_tarot_last_order_v1";
  var DRAFT_KEY = "pilar_tarot_draft_v3";
  var MAX_QTY = 9;

  var lines = []; // [{ id, qty }] in insertion order
  var selectedPay = pricing.getDefaultPay();
  // true once the visitor picked a method or currency; until then the method simply follows the country
  var payExplicit = false;
  var lastOrder = null;
  var draft = { name: "", wa: "", ig: "", mail: "", notes: "", terms: false };
  var listeners = [];

  function emit(reason) {
    listeners.slice().forEach(function (fn) {
      try {
        fn(reason);
      } catch (err) {
        if (window.console) console.error("[Pilar Tarot] store listener failed:", err);
      }
    });
  }

  function subscribe(fn) {
    listeners.push(fn);
  }

  function clampQty(n) {
    n = Math.floor(Number(n) || 1);
    return Math.max(1, Math.min(MAX_QTY, n));
  }

  function findLine(id) {
    for (var i = 0; i < lines.length; i++) if (lines[i].id === id) return lines[i];
    return null;
  }

  // ---- persistence ----------------------------------------------------------
  function save() {
    U.store.setJSON(CART_KEY, lines);
    U.store.set(PAY_KEY, selectedPay);
    U.store.set(PAY_EXPLICIT_KEY, payExplicit ? "1" : "0");
  }

  function load() {
    var savedPay = U.store.get(PAY_KEY);
    payExplicit = U.store.get(PAY_EXPLICIT_KEY) === "1";
    if (savedPay && payExplicit) setPay(savedPay, true);
    syncPaymentWithCountry(true);

    var saved = U.store.getJSON(CART_KEY);
    if (Array.isArray(saved)) {
      saved.forEach(function (entry) {
        var id = entry && typeof entry === "object" ? entry.id : entry;
        if (PT.byId[id] && !findLine(id)) lines.push({ id: id, qty: clampQty(entry && entry.qty) });
      });
    }

    var order = U.store.getJSON(ORDER_KEY, "session");
    if (order && order.orderId) lastOrder = order;

    var savedDraft = U.store.getJSON(DRAFT_KEY, "session");
    if (savedDraft && typeof savedDraft === "object") {
      ["name", "wa", "ig", "mail", "notes"].forEach(function (k) {
        if (typeof savedDraft[k] === "string") draft[k] = savedDraft[k];
      });
    }
  }

  // ---- cart -----------------------------------------------------------------
  function items() {
    return lines.map(function (l) {
      return { item: PT.byId[l.id], qty: l.qty };
    });
  }
  function lineCount() {
    return lines.length;
  }
  function unitCount() {
    return lines.reduce(function (s, l) {
      return s + l.qty;
    }, 0);
  }
  function has(id) {
    return !!findLine(id);
  }
  function qtyOf(id) {
    var l = findLine(id);
    return l ? l.qty : 0;
  }

  function add(id, qty) {
    if (!PT.byId[id]) return;
    setLastOrder(null);
    var l = findLine(id);
    if (l) l.qty = clampQty(l.qty + (qty || 1));
    else lines.push({ id: id, qty: clampQty(qty || 1) });
    save();
    emit("cart");
  }
  function setQty(id, qty) {
    var l = findLine(id);
    if (!l) return;
    l.qty = clampQty(qty);
    save();
    emit("cart");
  }
  function remove(id) {
    lines = lines.filter(function (l) {
      return l.id !== id;
    });
    save();
    emit("cart");
  }
  function clear() {
    lines = [];
    save();
    emit("cart");
  }
  function snapshot() {
    return lines.map(function (l) {
      return { id: l.id, qty: l.qty };
    });
  }
  function restore(snap) {
    lines = snap.map(function (l) {
      return { id: l.id, qty: clampQty(l.qty) };
    });
    save();
    emit("cart");
  }

  // ---- payment / currency ---------------------------------------------------
  function getCurrency() {
    return pricing.payToCurrency(selectedPay);
  }
  function getSelectedPay() {
    return selectedPay;
  }
  function setPay(val, silent) {
    if (pricing.getAvailableMethods().indexOf(val) === -1) return;
    selectedPay = val;
    if (!silent) {
      payExplicit = true;
      save();
      emit("pay");
    }
  }

  // switch by price column (used by the currency toggle)
  function setCurrency(val) {
    payExplicit = true;
    var methods = pricing.getAvailableMethods();
    if (val === "ars") {
      if (methods.indexOf("arg") !== -1) selectedPay = "arg";
    } else if (val === "paypal") {
      selectedPay = "paypal";
    } else if (val === "usd") {
      if (selectedPay !== "binance" && selectedPay !== "prex") {
        selectedPay = methods.indexOf("prex") !== -1 ? "prex" : "binance";
      }
    }
    save();
    emit("pay");
  }

  function resetPaymentToDefault() {
    selectedPay = pricing.getDefaultPay();
  }

  // after a country change: keep the chosen method when still valid, otherwise use the country default
  function syncPaymentWithCountry(silent) {
    if (!payExplicit || pricing.getAvailableMethods().indexOf(selectedPay) === -1) {
      selectedPay = pricing.getDefaultPay();
      if (!silent) save();
    }
  }

  // ---- totals ---------------------------------------------------------------
  // 10% off every reading when the cart holds 3 or more readings (quantities count as readings)
  function calc(cur) {
    var col = ["ars", "usd", "paypal"].indexOf(cur) !== -1 ? cur : getCurrency();
    var subtotal = 0;
    var readSum = 0;
    var readCount = 0;
    lines.forEach(function (l) {
      var item = PT.byId[l.id];
      var lineTotal = (Number(item[col]) || 0) * l.qty;
      subtotal += lineTotal;
      if (U.isReading(item)) {
        readSum += lineTotal;
        readCount += l.qty;
      }
    });
    var disc = readCount >= 3 ? readSum * 0.1 : 0;
    return { subtotal: subtotal, disc: disc, total: subtotal - disc, readCount: readCount };
  }

  // ---- last order -------------------------------------------------------------
  function getLastOrder() {
    return lastOrder;
  }
  function setLastOrder(order) {
    lastOrder = order || null;
    if (order) U.store.setJSON(ORDER_KEY, order, "session");
    else U.store.remove(ORDER_KEY, "session");
  }

  function generateOrderId() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var code = "";
    for (var i = 0; i < 4; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    return "PT-" + code;
  }

  // ---- checkout draft (kept in sessionStorage so a reload on step 3 does not lose the data) -----------
  function getDraft() {
    return draft;
  }
  function patchDraft(patch) {
    Object.keys(patch).forEach(function (k) {
      draft[k] = patch[k];
    });
    U.store.setJSON(
      DRAFT_KEY,
      { name: draft.name, wa: draft.wa, ig: draft.ig, mail: draft.mail, notes: draft.notes },
      "session"
    );
  }
  function resetDraftExtras() {
    patchDraft({ notes: "", terms: false });
  }

  PT.store = {
    MAX_QTY: MAX_QTY,
    subscribe: subscribe,
    load: load,
    items: items,
    lineCount: lineCount,
    unitCount: unitCount,
    has: has,
    qtyOf: qtyOf,
    add: add,
    setQty: setQty,
    remove: remove,
    clear: clear,
    snapshot: snapshot,
    restore: restore,
    getCurrency: getCurrency,
    getSelectedPay: getSelectedPay,
    setPay: setPay,
    setCurrency: setCurrency,
    resetPaymentToDefault: resetPaymentToDefault,
    syncPaymentWithCountry: syncPaymentWithCountry,
    calc: calc,
    getLastOrder: getLastOrder,
    setLastOrder: setLastOrder,
    generateOrderId: generateOrderId,
    getDraft: getDraft,
    patchDraft: patchDraft,
    resetDraftExtras: resetDraftExtras
  };
})((window.PT = window.PT || {}));
