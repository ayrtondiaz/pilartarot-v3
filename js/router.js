/* Hash router: #/inicio, #/explorar, #/servicio/<id>, #/carrito, #/pilar.
   Navigation uses history.pushState with an index, so the browser back button is reliable and scroll positions
   can be restored. Works over file:// because only the fragment changes. */
(function (PT) {
  "use strict";

  var U = PT.util;

  var DEFAULT_ROUTE = "inicio";
  // v2 anchors still found in old links
  var LEGACY = {
    catalogo: "explorar",
    checkout: "carrito",
    circulo: "pilar",
    agendar: "pilar",
    politicas: "pilar",
    contacto: "pilar"
  };

  var idx = 0;
  var renderedHash = null;
  var scrolls = {};
  var currentRoute = null;
  var started = false;

  function safeDecode(s) {
    try {
      return decodeURIComponent(s);
    } catch (err) {
      return s;
    }
  }

  function parseQuery(str) {
    var out = {};
    String(str || "")
      .split("&")
      .forEach(function (pair) {
        if (!pair) return;
        var i = pair.indexOf("=");
        var k = safeDecode(i < 0 ? pair : pair.slice(0, i));
        out[k] = i < 0 ? "" : safeDecode(pair.slice(i + 1).replace(/\+/g, " "));
      });
    return out;
  }

  function currentHash() {
    return window.location.hash || "";
  }

  function parse(hash) {
    var raw = String(hash == null ? currentHash() : hash).replace(/^#\/?/, "");
    var q = raw.indexOf("?");
    var path = q < 0 ? raw : raw.slice(0, q);
    var parts = path
      .split("/")
      .filter(Boolean)
      .map(safeDecode);
    var name = parts[0] || DEFAULT_ROUTE;
    if (LEGACY[name]) name = LEGACY[name];
    return { name: name, id: parts[1] || "", query: parseQuery(q < 0 ? "" : raw.slice(q + 1)), raw: raw };
  }

  function normalize(hash) {
    hash = String(hash || "");
    return hash.charAt(0) === "#" ? hash : "#" + hash;
  }

  function saveScroll() {
    if (renderedHash !== null) scrolls[renderedHash] = window.pageYOffset || 0;
  }

  function titleFor(view, route) {
    var t = typeof view.title === "function" ? view.title(route) : view.title;
    return t || "Pilar Tarot";
  }

  function paint(route, opts) {
    var view = PT.views[route.name];
    var el = U.qs("#view");
    if (!view || !el) return false;
    var html;
    try {
      html = view.render(route);
    } catch (err) {
      if (window.console) console.error("[Pilar Tarot] view failed:", err);
      html =
        '<div class="empty"><h1 class="h2">Algo salió mal</h1><p>No pudimos mostrar esta pantalla.</p><a class="btn primary" href="#/inicio">Ir al inicio</a></div>';
      view = { mount: null };
    }
    el.innerHTML = html;
    el.classList.remove("view-enter");
    if (opts && opts.animate && !U.prefersReducedMotion()) {
      void el.offsetWidth;
      el.classList.add("view-enter");
    }
    try {
      if (view.mount) view.mount(el, route);
    } catch (err) {
      if (window.console) console.error("[Pilar Tarot] view mount failed:", err);
    }
    return view;
  }

  // full navigation render: chrome state, title, focus, scroll
  function render(opts) {
    opts = opts || {};
    var route = parse();
    if (!PT.views[route.name]) {
      route = parse("#/" + DEFAULT_ROUTE);
      try {
        history.replaceState({ i: idx }, "", "#/" + DEFAULT_ROUTE);
      } catch (err) {
        /* ignore */
      }
    }
    route.fresh = !opts.back;
    PT.ui.closeSheet(true);
    document.body.setAttribute("data-route", route.name);
    var step = parseInt(route.query.paso, 10);
    if (route.name === "carrito" && step >= 1 && step <= 4) document.body.setAttribute("data-step", String(step));
    else document.body.removeAttribute("data-step");

    var view = paint(route, { animate: true });
    renderedHash = currentHash();
    currentRoute = route;

    // a view may adjust the URL while rendering (checkout deep links); keep body attributes in sync
    var fixed = parse();
    if (fixed.name === "carrito") {
      var fs = parseInt(fixed.query.paso, 10);
      if (fs >= 1 && fs <= 4) document.body.setAttribute("data-step", String(fs));
      else document.body.removeAttribute("data-step");
    }

    var title = titleFor(PT.views[route.name], route);
    document.title = title + " · Pilar Tarot";
    PT.ui.setCurrentNav(route.name);
    PT.ui.updateChrome();

    if (opts.back && scrolls[renderedHash] != null) window.scrollTo(0, scrolls[renderedHash]);
    else window.scrollTo(0, 0);

    if (started) {
      var main = U.qs("#view");
      var heading = main && (U.qs("h1", main) || main);
      if (heading) {
        if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
        try {
          heading.focus({ preventScroll: true });
        } catch (err) {
          heading.focus();
        }
      }
      U.announce(title);
    }
    return view;
  }

  function onNavigate(e) {
    saveScroll();
    var state = e && e.state;
    var newIdx = state && typeof state.i === "number" ? state.i : 0;
    var back = newIdx < idx;
    idx = newIdx;
    if (currentHash() === renderedHash && e && e.type === "hashchange") return;
    render({ back: back });
  }

  function go(hash, opts) {
    hash = normalize(hash);
    if (hash === currentHash()) {
      if (opts && opts.force) render({});
      return;
    }
    saveScroll();
    try {
      idx += 1;
      history.pushState({ i: idx }, "", hash);
    } catch (err) {
      idx -= 1;
      window.location.hash = hash; // hashchange will render
      return;
    }
    render({});
  }

  // change the URL without a new history entry (and without rendering)
  function replace(hash) {
    hash = normalize(hash);
    try {
      history.replaceState({ i: idx }, "", hash);
    } catch (err) {
      /* ignore */
    }
    renderedHash = currentHash();
  }

  function back(fallback) {
    if (idx > 0) history.back();
    else go(fallback || "#/explorar");
  }

  // re-render the current screen after data changed (prices, cart), keeping scroll and focus
  function rerender() {
    var route = parse();
    var view = PT.views[route.name];
    if (!view) return;
    if (route.name === "explorar" && view.refresh) {
      view.refresh();
      return;
    }
    var y = window.pageYOffset;
    var active = document.activeElement;
    var key = active && active.getAttribute ? active.getAttribute("data-fk") : null;
    route.fresh = false;
    paint(route, { animate: false });
    renderedHash = currentHash();
    currentRoute = route;
    document.title = titleFor(view, route) + " · Pilar Tarot";
    PT.ui.updateChrome();
    window.scrollTo(0, y);
    if (key) {
      var again = U.qs('#view [data-fk="' + key + '"]');
      if (again && !again.disabled) again.focus({ preventScroll: true });
    }
  }

  function start() {
    try {
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      var state = history.state;
      idx = state && typeof state.i === "number" ? state.i : 0;
      history.replaceState({ i: idx }, "");
    } catch (err) {
      /* ignore */
    }
    window.addEventListener("popstate", onNavigate);
    window.addEventListener("hashchange", onNavigate);
    render({});
    started = true;
  }

  PT.router = {
    start: start,
    go: go,
    replace: replace,
    replaced: function () {
      renderedHash = currentHash();
    },
    back: back,
    rerender: rerender,
    parse: parse,
    current: function () {
      return currentRoute;
    }
  };
})((window.PT = window.PT || {}));
