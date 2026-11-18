/* Explore view: instant search + segmented filter over a compact, grouped list. */
(function (PT) {
  "use strict";

  var U = PT.util;
  var esc = U.esc;
  var icon = PT.icon;
  var C = PT.content;

  // state that survives re-renders and tab switches (query and sort); intent and segment come from the URL
  var state = { seg: "todo", q: "", sort: "featured", intent: null };
  var lastRoute = null;
  var resizeBound = false;

  function intentById(id) {
    for (var i = 0; i < C.INTENTS.length; i++) if (C.INTENTS[i].id === id) return C.INTENTS[i];
    return null;
  }

  function queryTokens() {
    return U.normalizeText(state.q.trim()).split(/\s+/).filter(Boolean);
  }

  // items matching search + intent (before the segment filter, so segment counts stay meaningful)
  function baseMatches() {
    var tokens = queryTokens();
    var intent = intentById(state.intent);
    return PT.CATALOG.filter(function (x) {
      if (intent && intent.cats.indexOf(x.category) === -1) return false;
      if (!tokens.length) return true;
      var hay = U.normalizeText(x.name + " " + x.description + " " + x.category);
      return tokens.every(function (t) {
        return hay.indexOf(t) !== -1;
      });
    });
  }

  function rowHTML(item, showCat) {
    var cur = PT.ui.activeCurrency();
    return (
      '<li class="row">' +
      '<a class="row-main" href="#/servicio/' +
      encodeURIComponent(item.id) +
      '">' +
      '<span class="row-name">' +
      esc(item.name) +
      "</span>" +
      '<span class="row-desc">' +
      esc(item.description) +
      "</span>" +
      (showCat ? '<span class="row-cat">' + esc(item.category) + "</span>" : "") +
      "</a>" +
      '<div class="row-price price-stack">' +
      PT.ui.priceHTML(item, cur) +
      "</div>" +
      PT.ui.addBtn(item.id, "q") +
      "</li>"
    );
  }

  function sortItems(list) {
    var cur = PT.ui.activeCurrency();
    var copy = list.slice();
    if (state.sort === "price-asc") copy.sort(function (a, b) { return (Number(a[cur]) || 0) - (Number(b[cur]) || 0); });
    else if (state.sort === "price-desc") copy.sort(function (a, b) { return (Number(b[cur]) || 0) - (Number(a[cur]) || 0); });
    return copy;
  }

  function listHTML(items) {
    if (!items.length) {
      return (
        '<div class="empty">' +
        '<span class="empty-ico">' +
        icon("search", 28) +
        "</span>" +
        "<h2>No se encontraron servicios</h2>" +
        "<p>No hay lecturas ni rituales que coincidan con " +
        (state.q.trim() ? "<b>&quot;" + esc(state.q.trim()) + "&quot;</b> " : "tu selección ") +
        "en este filtro.</p>" +
        '<button type="button" class="btn primary" data-act="reset-explore">Restablecer búsqueda y filtros</button>' +
        '<a class="btn ghost" href="' +
        esc(U.waUrl(C.WA_TEXT.help)) +
        '" target="_blank" rel="noopener noreferrer">' +
        icon("whatsapp", 18) +
        "Consultar a Pilar</a></div>"
      );
    }

    // price sorts flatten the list (one global order); the default keeps the catalog grouped by category
    if (state.sort !== "featured") {
      return (
        '<section class="group"><h2 class="group-head">Ordenados por precio <span>' +
        items.length +
        '</span></h2><ul class="rows">' +
        sortItems(items).map(function (x) { return rowHTML(x, true); }).join("") +
        "</ul></section>"
      );
    }

    var order = [];
    var byCat = {};
    items.forEach(function (x) {
      if (!byCat[x.category]) {
        byCat[x.category] = [];
        order.push(x.category);
      }
      byCat[x.category].push(x);
    });
    return order
      .map(function (cat, i) {
        return (
          '<section class="group" aria-labelledby="g' +
          i +
          '"><h2 class="group-head" id="g' +
          i +
          '">' +
          (cat === "Combos" ? icon("sparkle", 16) : "") +
          esc(cat) +
          " <span>" +
          byCat[cat].length +
          '</span></h2><ul class="rows">' +
          byCat[cat].map(function (x) { return rowHTML(x, false); }).join("") +
          "</ul></section>"
        );
      })
      .join("");
  }

  function segHTML(counts) {
    return C.SEGMENTS.map(function (s) {
      var on = s.id === state.seg;
      return (
        '<button type="button" class="seg-btn' +
        (on ? " is-on" : "") +
        '" data-act="seg" data-seg="' +
        s.id +
        '" aria-pressed="' +
        on +
        '" data-fk="seg-' +
        s.id +
        '">' +
        esc(s.label) +
        ' <span class="seg-n">' +
        counts[s.id] +
        "</span></button>"
      );
    }).join("");
  }

  function chipsHTML() {
    var intent = intentById(state.intent);
    if (!intent) return "";
    return (
      '<span class="chip">' +
      icon(intent.icon, 16) +
      "<span>" +
      esc(intent.title) +
      '</span><button type="button" class="chip-x" data-act="clear-intent" aria-label="Quitar filtro ' +
      esc(intent.title) +
      '">' +
      icon("x", 14) +
      "</button></span>"
    );
  }

  // keep the URL in sync with intent/segment without adding history entries
  function syncUrl() {
    var parts = [];
    if (state.intent) parts.push("i=" + encodeURIComponent(state.intent));
    if (state.seg !== "todo") parts.push("seg=" + state.seg);
    var hash = "#/explorar" + (parts.length ? "?" + parts.join("&") : "");
    try {
      if (location.hash !== hash) history.replaceState(history.state, "", hash);
      if (PT.router) PT.router.replaced(hash);
    } catch (err) {
      /* file:// or sandboxed frames may refuse replaceState; the state still works in memory */
    }
  }

  function measureSticky() {
    var tool = U.qs("#xtool");
    if (!tool) return;
    document.documentElement.style.setProperty("--xtool-h", tool.offsetHeight + "px");
  }

  // re-render only the dynamic parts so the search input keeps focus while typing
  function refresh() {
    var list = U.qs("#xlist");
    if (!list) return;
    var base = baseMatches();
    var counts = {};
    C.SEGMENTS.forEach(function (s) {
      counts[s.id] = base.filter(function (x) { return C.segmentMatches(s.id, x); }).length;
    });
    var shown = base.filter(function (x) { return C.segmentMatches(state.seg, x); });

    U.qs("#xseg").innerHTML = segHTML(counts);
    U.qs("#xchips").innerHTML = chipsHTML();
    U.qs("#xnote").textContent = PT.ui.priceNote(PT.ui.activeCurrency());
    var countEl = U.qs("#xcount");
    countEl.textContent = shown.length + (shown.length === 1 ? " servicio" : " servicios") + " de " + PT.CATALOG.length;
    list.innerHTML = listHTML(shown);
    U.qs("#xclear").hidden = !state.q;
    var sortSel = U.qs("#xsort");
    if (sortSel) sortSel.value = state.sort;
    measureSticky();
  }

  function render(route) {
    // intent and segment are driven by the URL when the route is entered
    state.intent = intentById(route.query.i) ? route.query.i : null;
    state.seg = C.SEGMENTS.some(function (s) { return s.id === route.query.seg; }) ? route.query.seg : "todo";
    lastRoute = route.raw;

    return (
      '<header class="view-head"><div><p class="eyebrow">Catálogo</p><h1>Explorar</h1></div>' +
      "</header>" +
      '<div class="xtool" id="xtool">' +
      '<div class="searchbox">' +
      icon("search", 20) +
      '<input id="xq" type="search" data-input="q" value="' +
      esc(state.q) +
      '" placeholder="Buscar: retorno, vincular, trabajo, amor..." aria-label="Buscar servicios" autocomplete="off">' +
      '<button type="button" class="icon-btn sm" id="xclear" data-act="clear-q" aria-label="Borrar búsqueda" hidden>' +
      icon("x", 18) +
      "</button></div>" +
      '<div class="seg seg-scroll" id="xseg" role="group" aria-label="Tipo de servicio"></div>' +
      "</div>" +
      '<div class="xmeta"><div class="xmeta-l"><span id="xcount" aria-live="polite"></span><div id="xchips"></div></div>' +
      '<label class="sort"><span>Ordenar</span><select id="xsort" class="select sm" data-change="sort" aria-label="Ordenar servicios">' +
      '<option value="featured">Por categoría</option>' +
      '<option value="price-asc">Precio: menor a mayor</option>' +
      '<option value="price-desc">Precio: mayor a menor</option></select></label></div>' +
      '<p class="note" id="xnote"></p>' +
      '<div id="xlist" class="xlist"><ul class="rows">' +
      PT.ui.skeletonRows(6) +
      "</ul></div>"
    );
  }

  function mount() {
    refresh();
    var tool = U.qs("#xtool");
    if (tool && typeof ResizeObserver === "function") {
      new ResizeObserver(measureSticky).observe(tool);
    }
    if (!resizeBound) {
      resizeBound = true;
      window.addEventListener("resize", measureSticky);
    }
  }

  function setSeg(seg) {
    state.seg = seg;
    syncUrl();
    refresh();
  }

  PT.views.explorar = {
    title: "Explorar",
    render: render,
    mount: mount,
    refresh: refresh,
    onInput: function (value) {
      state.q = value;
      refresh();
    },
    rowHTML: rowHTML,
    setSeg: setSeg,
    setSort: function (value) {
      state.sort = value;
      refresh();
    },
    clearIntent: function () {
      state.intent = null;
      syncUrl();
      refresh();
    },
    clearQuery: function () {
      state.q = "";
      var input = U.qs("#xq");
      if (input) {
        input.value = "";
        input.focus();
      }
      refresh();
    },
    reset: function () {
      state.q = "";
      state.seg = "todo";
      state.sort = "featured";
      state.intent = null;
      var input = U.qs("#xq");
      if (input) input.value = "";
      syncUrl();
      refresh();
    },
    // used by the home search box
    setQuery: function (value) {
      state.q = value || "";
    },
    getState: function () {
      return state;
    },
    lastRoute: function () {
      return lastRoute;
    }
  };
})((window.PT = window.PT || {}));
