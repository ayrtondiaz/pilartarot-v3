/* Home view: intent-driven entry point. */
(function (PT) {
  "use strict";

  var U = PT.util;
  var esc = U.esc;
  var icon = PT.icon;
  var C = PT.content;

  function countFor(cats) {
    return PT.CATALOG.filter(function (x) {
      return cats.indexOf(x.category) !== -1;
    }).length;
  }

  function tileHTML(intent) {
    var n = countFor(intent.cats);
    return (
      '<li><a class="tile" style="--tint:' +
      intent.tint +
      '" href="#/explorar?i=' +
      intent.id +
      '" data-intent="' +
      intent.id +
      '">' +
      '<span class="tile-ico">' +
      icon(intent.icon, 24) +
      "</span>" +
      '<span class="tile-title">' +
      esc(intent.title) +
      "</span>" +
      '<span class="tile-hint">' +
      esc(intent.hint) +
      "</span>" +
      '<span class="tile-foot"><span>' +
      n +
      (n === 1 ? " servicio" : " servicios") +
      "</span>" +
      icon("arrowRight", 18) +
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

  function render() {
    var featured = C.FEATURED_IDS.map(function (id) {
      return PT.byId[id];
    }).filter(Boolean);

    return (
      '<section class="hero-block">' +
      '<p class="kicker">' +
      esc(C.HERO.kicker) +
      "</p>" +
      '<h1 class="display">¿Qué necesitás hoy?</h1>' +
      '<p class="lead">' +
      esc(C.HERO.copy) +
      "</p>" +
      '<form class="searchbox searchbox-hero" role="search" data-submit="home-search">' +
      icon("search", 20) +
      '<input id="homeSearch" type="search" name="q" placeholder="Buscar: retorno, vincular, trabajo, amor..." aria-label="Buscar servicios" autocomplete="off">' +
      '<button type="submit" class="btn primary sm">Buscar</button></form>' +
      "</section>" +
      '<section class="block" aria-labelledby="tilesTitle">' +
      '<div class="block-head"><h2 id="tilesTitle">Elegí por intención</h2>' +
      '<a class="link-arrow" href="#/explorar">Ver los ' +
      PT.CATALOG.length +
      " servicios " +
      icon("arrowRight", 16) +
      "</a></div>" +
      '<ul class="tiles">' +
      C.INTENTS.map(tileHTML).join("") +
      "</ul></section>" +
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
      "</ol></section>" +
      '<section class="block" aria-labelledby="featTitle">' +
      '<div class="block-head"><h2 id="featTitle">Combos más elegidos</h2>' +
      '<div class="carousel-ctl"><button type="button" class="icon-btn" data-act="carousel" data-dir="-1" aria-label="Combos anteriores">' +
      icon("chevronLeft", 20) +
      '</button><button type="button" class="icon-btn" data-act="carousel" data-dir="1" aria-label="Combos siguientes">' +
      icon("chevronRight", 20) +
      "</button></div></div>" +
      '<ul class="carousel" id="featCarousel" tabindex="0" aria-label="Combos más elegidos">' +
      featured.map(featuredCard).join("") +
      '</ul><a class="link-arrow" href="#/explorar?seg=combos">Ver todos los combos ' +
      icon("arrowRight", 16) +
      "</a></section>" +
      '<section class="block pilar-intro" aria-labelledby="pilarTitle">' +
      '<div class="pilar-photo">' +
      PT.ui.picture("hero-foto", "Pilar Tarot", 540, 535, { sizes: "(max-width: 960px) 80vw, 360px" }) +
      "</div>" +
      '<div class="pilar-copy"><p class="eyebrow">' +
      esc(C.HERO.kicker) +
      '</p><h2 id="pilarTitle">' +
      esc(C.HERO.name) +
      '</h2><p class="muted">' +
      esc(C.HERO.copy) +
      '</p><div class="btn-row">' +
      '<a class="btn primary" href="#/pilar">Conocer a Pilar</a>' +
      '<a class="btn ghost" href="' +
      esc(U.waUrl(C.WA_TEXT.help)) +
      '" target="_blank" rel="noopener noreferrer">' +
      icon("whatsapp", 18) +
      "¿Necesitas ayuda?</a></div></div></section>"
    );
  }

  PT.views = PT.views || {};
  PT.views.inicio = { title: "Inicio", render: render };
})((window.PT = window.PT || {}));
