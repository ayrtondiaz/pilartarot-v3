/* Explore view: instant search, two doors (Lecturas / Hechizos), subcategory chips and a grouped list. */
(function (PT) {
  "use strict";

  var U = PT.util;
  var esc = U.esc;
  var icon = PT.icon;
  var C = PT.content;

  // state that survives re-renders and tab switches (query and sort); door, category and intent come from the URL
  var state = { door: "todo", cat: null, q: "", sort: "featured", intent: null };
  var lastRoute = null;
  var resizeBound = false;

  function intentById(id) {
    for (var i = 0; i < C.INTENTS.length; i++) if (C.INTENTS[i].id === id) return C.INTENTS[i];
    return null;
  }

  function queryTokens() {
    return U.normalizeText(state.q.trim()).split(/\s+/).filter(Boolean);
  }

  // items matching search + intent (+ the chosen subcategory when withCat); the door is applied by the caller so
  // the door counts stay meaningful
  function baseMatches(withCat) {
    var tokens = queryTokens();
    var intent = intentById(state.intent);
    return PT.CATALOG.filter(function (x) {
      if (intent && intent.cats.indexOf(x.category) === -1) return false;
      if (withCat && state.cat && x.category !== state.cat) return false;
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
        "<p>No hay lecturas ni hechizos que coincidan con " +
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

    // price sorts flatten the list (one global order); the default keeps the catalog grouped by door and category
    if (state.sort !== "featured") {
      return (
        '<section class="group"><h2 class="group-head">Ordenados por precio <span>' +
        items.length +
        '</span></h2><ul class="rows">' +
        sortItems(items).map(function (x) { return rowHTML(x, true); }).join("") +
        "</ul></section>"
      );
    }

    // groups are door + category: doors in their fixed order, categories in catalog order
    var order = [];
    var groups = {};
    C.DOORS.forEach(function (d) {
      items.forEach(function (x) {
        if (C.doorOf(x) !== d.id) return;
        var key = d.id + "|" + x.category;
        if (!groups[key]) {
          groups[key] = { door: d, cat: x.category, items: [] };
          order.push(key);
        }
        groups[key].items.push(x);
      });
    });
    return order
      .map(function (key, i) {
        var g = groups[key];
        return (
          '<section class="group" aria-labelledby="g' +
          i +
          '"><h2 class="group-head" id="g' +
          i +
          '">' +
          (g.cat === "Combos" ? icon("sparkle", 16) : "") +
          (state.door === "todo" ? '<span class="group-door">' + esc(g.door.label) + " &middot;</span> " : "") +
          esc(g.cat) +
          " <span>" +
          g.items.length +
          '</span></h2><ul class="rows">' +
          g.items.map(function (x) { return rowHTML(x, false); }).join("") +
          "</ul></section>"
        );
      })
      .join("");
  }

  function doorBtnHTML(id, label, n) {
    var on = id === state.door;
    return (
      '<button type="button" class="seg-btn' +
      (on ? " is-on" : "") +
      '" data-act="door" data-door="' +
      id +
      '" aria-pressed="' +
      on +
      '" data-fk="door-' +
      id +
      '">' +
      esc(label) +
      ' <span class="seg-n">' +
      n +
      "</span></button>"
    );
  }

  function segHTML(counts) {
    return (
      doorBtnHTML("todo", "Todo", counts.todo) +
      C.DOORS.map(function (d) {
        return doorBtnHTML(d.id, d.label, counts[d.id]);
      }).join("")
    );
  }

  // subcategory chips of the chosen door ("" while showing everything)
  function subHTML(base) {
    if (state.door === "todo") return "";
    var cats = C.categoriesOf(state.door, base);
    var total = cats.reduce(function (n, c) { return n + c.count; }, 0);
    function chip(name, label, n) {
      var on = (state.cat || "") === name;
      return (
        '<button type="button" class="pill' +
        (on ? " is-on" : "") +
        '" data-act="cat" data-cat="' +
        esc(name) +
        '" aria-pressed="' +
        on +
        '" data-fk="cat-' +
        esc(name) +
        '">' +
        esc(label) +
        ' <span class="pill-n">' +
        n +
        "</span></button>"
      );
    }
    return (
      chip("", "Todas", total) +
      cats
        .map(function (c) {
          return chip(c.name, c.name, c.count);
        })
        .join("")
    );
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

  // keep the URL in sync with intent/door/category without adding history entries
  function syncUrl() {
    var parts = [];
    if (state.intent) parts.push("i=" + encodeURIComponent(state.intent));
    if (state.door !== "todo") parts.push("d=" + state.door);
    if (state.cat) parts.push("c=" + encodeURIComponent(state.cat));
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
    var base = baseMatches(false);
    var counts = { todo: base.length };
    C.DOORS.forEach(function (d) {
      counts[d.id] = base.filter(function (x) { return C.doorOf(x) === d.id; }).length;
    });
    var shown = baseMatches(true).filter(function (x) { return state.door === "todo" || C.doorOf(x) === state.door; });

    U.qs("#xseg").innerHTML = segHTML(counts);
    var sub = U.qs("#xsub");
    sub.innerHTML = subHTML(base);
    sub.hidden = state.door === "todo";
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
    // intent, door and category are driven by the URL when the route is entered
    state.intent = intentById(route.query.i) ? route.query.i : null;
    var door = route.query.d;
    var cat = route.query.c || null;
    // older links: ?seg=lecturas | rituales | combos
    if (!door && route.query.seg) {
      if (route.query.seg === "lecturas") door = "lecturas";
      else if (route.query.seg === "rituales") door = "hechizos";
      else if (route.query.seg === "combos") {
        door = "hechizos";
        cat = "Combos";
      }
    }
    state.door = C.doorById(door) ? door : "todo";
    state.cat =
      state.door !== "todo" && cat && C.categoriesOf(state.door).some(function (c) { return c.name === cat; }) ? cat : null;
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
      '<div class="seg seg-scroll" id="xseg" role="group" aria-label="Lecturas o hechizos"></div>' +
      "</div>" +
      '<div class="pills pills-sub" id="xsub" role="group" aria-label="Subcategorías" hidden></div>' +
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

  function setDoor(door) {
    state.door = C.doorById(door) ? door : "todo";
    state.cat = null;
    syncUrl();
    refresh();
  }

  function setCat(cat) {
    state.cat = cat || null;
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
    setDoor: setDoor,
    setCat: setCat,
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
      state.door = "todo";
      state.cat = null;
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
