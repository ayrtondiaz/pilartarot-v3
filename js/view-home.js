/* Home view: two doors (Lecturas / Hechizos), one compact intent row, combos, a short intro and reviews. */
(function (PT) {
  "use strict";

  var U = PT.util;
  var esc = U.esc;
  var icon = PT.icon;
  var C = PT.content;

  function doorCount(id) {
    return PT.CATALOG.filter(function (x) {
      return C.doorOf(x) === id;
    }).length;
  }

  function doorHTML(d) {
    var n = doorCount(d.id);
    return (
      '<li><a class="door" style="--tint:' +
      d.tint +
      '" href="#/explorar?d=' +
      d.id +
      '" data-door-link="' +
      d.id +
      '">' +
      '<span class="door-ico">' +
      icon(d.icon, 26) +
      "</span>" +
      '<span class="door-title">' +
      esc(d.label) +
      "</span>" +
      '<span class="door-hint">' +
      esc(d.hint) +
      "</span>" +
      '<span class="door-foot"><span>' +
      n +
      (n === 1 ? " servicio" : " servicios") +
      "</span>" +
      icon("arrowRight", 18) +
      "</span></a></li>"
    );
  }

  // one compact pill per intent: the old 12 big tiles, reduced to a single scrollable row
  function pillHTML(intent) {
    return (
      '<li><a class="pill" href="#/explorar?i=' +
      intent.id +
      '" data-intent="' +
      intent.id +
      '">' +
      icon(intent.icon, 16) +
      "<span>" +
      esc(intent.title) +
      "</span></a></li>"
    );
  }

  function featuredCard(item) {
    return (
      '<li class="fcard">' +
      '<a class="fcard-main" href="#/servicio/' +
      encodeURIComponent(item.id) +
      '"><span class="tag tag-warm">' +
      icon("sparkle", 14) +
      "Combo</span>" +
      '<span class="fcard-name">' +
      esc(item.name) +
      "</span>" +
      '<span class="fcard-desc">' +
      esc(item.description) +
      "</span></a>" +
      '<div class="fcard-foot"><div class="price-stack">' +
      PT.ui.priceHTML(item) +
      "</div>" +
      PT.ui.addBtn(item.id, "q") +
      "</div></li>"
    );
  }

  // curated combos first, then every other combo, so combos added later also appear
  function comboList() {
    var seen = {};
    var out = [];
    C.FEATURED_IDS.forEach(function (id) {
      var item = PT.byId[id];
      if (item && item.category === "Combos" && !seen[id]) {
        seen[id] = true;
        out.push(item);
      }
    });
    PT.CATALOG.forEach(function (x) {
      if (x.category === "Combos" && !seen[x.id]) {
        seen[x.id] = true;
        out.push(x);
      }
    });
    return out.slice(0, 12);
  }

  function combosHTML() {
    var combos = comboList();
    if (!combos.length) return "";
    return (
      '<section class="block block-tight combos" aria-labelledby="featTitle">' +
      '<div class="block-head"><div><p class="eyebrow">Para vínculos</p><h2 id="featTitle">Combos</h2></div>' +
      '<div class="head-tools"><a class="link-arrow" href="#/explorar?d=hechizos&amp;c=Combos">Ver todos ' +
      icon("arrowRight", 16) +
      '</a><div class="carousel-ctl"><button type="button" class="icon-btn" data-act="carousel" data-dir="-1" aria-label="Combos anteriores">' +
      icon("chevronLeft", 20) +
      '</button><button type="button" class="icon-btn" data-act="carousel" data-dir="1" aria-label="Combos siguientes">' +
      icon("chevronRight", 20) +
      "</button></div></div></div>" +
      '<ul class="carousel" id="featCarousel" tabindex="0" aria-label="Combos">' +
      combos.map(featuredCard).join("") +
      "</ul></section>"
    );
  }

  function introHTML() {
    var I = PT.INTRO;
    return (
      '<section class="block intro-card" aria-labelledby="introTitle">' +
      PT.ui.introPhoto("intro-img") +
      '<div class="intro-copy"><p class="eyebrow">' +
      esc(C.HERO.kicker) +
      '</p><h2 id="introTitle">' +
      esc(I.title) +
      "</h2>" +
      I.text
        .map(function (t) {
          return "<p>" + esc(t) + "</p>";
        })
        .join("") +
      '<a class="link-arrow" href="#/pilar">Conocé más ' +
      icon("arrowRight", 16) +
      "</a></div></section>"
    );
  }

  function render() {
    return (
      '<section class="hero-block">' +
      '<h1 class="display">¿Qué necesitás hoy?</h1>' +
      '<ul class="doors">' +
      C.DOORS.map(doorHTML).join("") +
      "</ul>" +
      '<form class="searchbox" role="search" data-submit="home-search">' +
      icon("search", 20) +
      '<input id="homeSearch" type="search" name="q" placeholder="Buscar: retorno, vincular, trabajo, amor..." aria-label="Buscar servicios" autocomplete="off">' +
      '<button type="submit" class="btn primary sm">Buscar</button></form>' +
      '<div class="intent-row"><p class="intent-label" id="intentLabel">¿Buscás algo puntual?</p>' +
      '<ul class="pills" aria-labelledby="intentLabel">' +
      C.INTENTS.map(pillHTML).join("") +
      "</ul></div>" +
      "</section>" +
      combosHTML() +
      introHTML() +
      PT.ui.reviewsHTML(6) +
      '<section class="block how" aria-labelledby="howTitle">' +
      '<p class="eyebrow">Reserva sencilla</p>' +
      '<h2 id="howTitle">' +
      esc(C.HOW.title) +
      "</h2>" +
      '<p class="muted">' +
      esc(C.HOW.copy) +
      "</p>" +
      '<ol class="steps3">' +
      C.HOW.steps
        .map(function (s, i) {
          return '<li><span class="step-n">' + (i + 1) + "</span><h3>" + esc(s.title) + "</h3><p>" + esc(s.text) + "</p></li>";
        })
        .join("") +
      "</ol></section>"
    );
  }

  PT.views = PT.views || {};
  PT.views.inicio = { title: "Inicio", render: render };
})((window.PT = window.PT || {}));
