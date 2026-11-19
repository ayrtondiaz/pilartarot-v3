/* App bootstrap and global event delegation. Every step is isolated so one failure never blanks the page. */
(function (PT) {
  "use strict";

  var U = PT.util;
  var lastCountry = null;

  function step(label, fn) {
    try {
      fn();
    } catch (err) {
      if (window.console) console.error("[Pilar Tarot] error in " + label + ":", err);
    }
  }

  // re-render the current screen and any open sheet after a pricing or payment change
  function rerender() {
    PT.ui.updateChrome();
    PT.ui.refreshSheet();
    PT.router.rerender();
  }

  function onPricingChange(reason) {
    if (reason === "country") PT.store.syncPaymentWithCountry();
    rerender();
    var country = PT.pricing.getCountry();
    if (reason === "country" && lastCountry && country !== lastCountry) {
      U.toast("Precios actualizados para " + PT.geo.getCountryInfo(country).name);
    }
    lastCountry = country;
  }

  function onStoreChange(reason) {
    PT.ui.updateChrome();
    PT.ui.syncAddButtons();
    if (reason === "pay") rerender();
  }

  // ---- built-in actions --------------------------------------------------------------------------
  var acts = PT.acts;

  acts.toggle = function (el) {
    PT.ui.toggleInCart(el.getAttribute("data-id"));
  };
  acts.back = function (el) {
    PT.router.back(el.getAttribute("data-fallback") || "#/explorar");
  };
  acts["open-region"] = function () {
    PT.ui.openRegionSheet();
  };
  acts["close-sheet"] = function () {
    PT.ui.closeSheet();
  };
  acts["set-currency"] = function (el) {
    PT.store.setCurrency(el.getAttribute("data-cur"));
  };
  acts.door = function (el) {
    PT.views.explorar.setDoor(el.getAttribute("data-door"));
  };
  acts.cat = function (el) {
    PT.views.explorar.setCat(el.getAttribute("data-cat"));
  };
  acts["clear-q"] = function () {
    PT.views.explorar.clearQuery();
  };
  acts["clear-intent"] = function () {
    PT.views.explorar.clearIntent();
  };
  acts["reset-explore"] = function () {
    PT.views.explorar.reset();
  };
  acts.carousel = function (el) {
    var list = U.qs("#featCarousel");
    if (!list) return;
    var dir = parseInt(el.getAttribute("data-dir"), 10) || 1;
    list.scrollBy({ left: dir * Math.max(240, list.clientWidth * 0.8), behavior: U.prefersReducedMotion() ? "auto" : "smooth" });
  };
  acts["detail-add"] = function (el) {
    PT.views.servicio.addToCart(el.getAttribute("data-id"));
  };
  acts.dqty = function (el) {
    PT.views.servicio.changeQty(parseInt(el.getAttribute("data-d"), 10) || 0);
  };
  acts["wa-single"] = function (el) {
    var item = PT.byId[el.getAttribute("data-id")];
    if (item) PT.analytics.track("whatsapp_checkout_click", PT.ui.itemPayload(item, 1));
  };
  acts.skip = function () {
    var main = U.qs("#view");
    if (main) {
      main.setAttribute("tabindex", "-1");
      main.focus();
    }
  };

  PT.onChange.country = function (el) {
    PT.pricing.setCountry(el.value, true);
  };
  PT.onChange.sort = function (el) {
    PT.views.explorar.setSort(el.value);
  };
  PT.onInput.q = function (el) {
    PT.views.explorar.onInput(el.value);
  };
  PT.onSubmit["home-search"] = function (form) {
    var input = U.qs("input[name='q']", form);
    PT.views.explorar.setQuery(input ? input.value : "");
    PT.router.go("#/explorar");
  };

  function bindEvents() {
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;

      var actEl = t.closest("[data-act]");
      if (actEl) {
        var fn = PT.acts[actEl.getAttribute("data-act")];
        if (fn) {
          var href = actEl.tagName === "A" ? actEl.getAttribute("href") || "" : "";
          if (href.charAt(0) === "#" && href.indexOf("#/") !== 0) e.preventDefault();
          fn(actEl, e);
          return;
        }
      }

      // in-app route links: use the router so history indexes and scroll restore stay correct
      var link = t.closest('a[href^="#/"]');
      if (link && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && !link.getAttribute("target")) {
        e.preventDefault();
        PT.router.go(link.getAttribute("href"));
      }
    });

    document.addEventListener("change", function (e) {
      var el = e.target.closest && e.target.closest("[data-change]");
      if (!el) {
        return;
      }
      var fn = PT.onChange[el.getAttribute("data-change")];
      if (fn) fn(el, e);
    });

    document.addEventListener("input", function (e) {
      var t = e.target;
      if (!t || !t.getAttribute) return;
      var name = t.getAttribute("data-input");
      if (name && PT.onInput[name]) {
        PT.onInput[name](t, e);
        return;
      }
      if (t.hasAttribute("data-draft")) PT.onInput.draft(t, e);
    });

    document.addEventListener("focusout", function (e) {
      var t = e.target;
      if (t && t.hasAttribute && t.hasAttribute("data-draft") && PT.validateDraftField) PT.validateDraftField(t);
    });

    document.addEventListener("submit", function (e) {
      var form = e.target;
      var name = form && form.getAttribute && form.getAttribute("data-submit");
      if (!name) return;
      e.preventDefault();
      if (PT.onSubmit[name]) PT.onSubmit[name](form, e);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && PT.ui.isSheetOpen()) {
        e.preventDefault();
        PT.ui.closeSheet();
      }
    });
  }

  function boot() {
    step("analytics", PT.analytics.init);
    // render right away with the best local guess; IP detection and exchange rates refine it later
    step("pricing", function () {
      PT.pricing.initPricing();
      PT.store.resetPaymentToDefault();
      lastCountry = PT.pricing.getCountry();
      PT.pricing.subscribe(onPricingChange);
    });
    step("saved state", PT.store.load);
    step("store listener", function () {
      PT.store.subscribe(onStoreChange);
    });
    step("events", bindEvents);
    step("icons", PT.ui.hydrateIcons);
    step("chrome", PT.ui.updateChrome);
    step("router", PT.router.start);
    window.__ptLoaded = PT.CATALOG.length > 0;
  }

  PT.app = { boot: boot, rerender: rerender };

  boot();
})((window.PT = window.PT || {}));
