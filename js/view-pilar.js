/* Pilar view: about, loyalty program, agenda, conditions and contact. */
(function (PT) {
  "use strict";

  var U = PT.util;
  var esc = U.esc;
  var icon = PT.icon;
  var C = PT.content;

  var SECTIONS = [
    { id: "sobre", label: "Sobre Pilar" },
    { id: "resenas", label: "Reseñas" },
    { id: "agenda", label: "Agenda" },
    { id: "circulo", label: "Círculo Pilar" },
    { id: "condiciones", label: "Condiciones" },
    { id: "contacto", label: "Contacto" }
  ];

  function sections() {
    return SECTIONS.filter(function (s) {
      return s.id !== "resenas" || PT.REVIEWS.length > 0;
    });
  }

  function render() {
    var L = C.LOYALTY;
    var I = PT.INTRO;
    var A = C.AGENDA;
    var K = C.CONTACT;
    return (
      '<header class="view-head"><div><p class="eyebrow">' +
      esc(C.HERO.kicker) +
      "</p><h1>Pilar</h1></div></header>" +
      '<nav class="jump" aria-label="Secciones de esta pantalla"><div class="seg seg-scroll">' +
      sections()
        .map(function (s) {
        return '<button type="button" class="seg-btn" data-act="jump" data-target="sec-' + s.id + '">' + esc(s.label) + "</button>";
        })
        .join("") +
      "</div></nav>" +
      '<section class="block about" id="sec-sobre" tabindex="-1" aria-labelledby="aboutTitle">' +
      '<div class="pilar-photo">' +
      PT.ui.introPhoto("about-img") +
      "</div>" +
      '<div class="pilar-copy"><h2 id="aboutTitle">' +
      esc(I.title) +
      "</h2>" +
      I.text
        .map(function (t, i) {
          return '<p class="' + (i === 0 ? "lead" : "muted") + '">' + esc(t) + "</p>";
        })
        .join("") +
      '<div class="btn-row"><a class="btn primary" href="#/explorar">Ver servicios</a>' +
      '<a class="btn ghost" href="' +
      esc(U.waUrl(C.WA_TEXT.help)) +
      '" target="_blank" rel="noopener noreferrer">' +
      icon("whatsapp", 18) +
      "Escribir a Pilar</a></div></div></section>" +
      PT.ui.reviewsHTML(0, "sec-resenas") +
      // agenda
      '<section class="block" id="sec-agenda" tabindex="-1" aria-labelledby="agendaTitle">' +
      '<p class="eyebrow">Agenda</p><h2 id="agendaTitle">' +
      esc(A.title) +
      '</h2><p class="muted">' +
      esc(A.copy) +
      "</p>" +
      '<div class="two-col"><div class="panel"><h3>' +
      esc(A.questionTitle) +
      "</h3><p>" +
      esc(A.question) +
      '</p><button type="button" class="btn primary full" data-act="calendar">' +
      icon("calendar", 18) +
      esc(A.button) +
      '</button><p class="note">' +
      esc(A.notice) +
      "</p></div>" +
      '<div class="panel"><h3>' +
      esc(A.deadlinesTitle) +
      '</h3><div class="policy-mini"><h4>' +
      esc(C.DELIVERY.reading.title) +
      "</h4><p>" +
      esc(C.DELIVERY.reading.text) +
      '</p></div><div class="policy-mini"><h4>' +
      esc(C.DELIVERY.ritual.title) +
      "</h4><p>" +
      esc(C.DELIVERY.ritual.text) +
      "</p></div></div></div></section>" +
      // loyalty
      '<section class="block" id="sec-circulo" tabindex="-1" aria-labelledby="loyTitle">' +
      '<p class="eyebrow">' +
      esc(L.eyebrow) +
      '</p><h2 id="loyTitle">' +
      esc(L.title) +
      '</h2><p class="lead-sm">' +
      esc(L.headline) +
      '</p><p class="muted">' +
      esc(L.copy) +
      "</p>" +
      '<div class="two-col"><div class="panel"><p><b>' +
      esc(L.rule1) +
      "</b><br><b>" +
      esc(L.rule2) +
      '</b></p><p class="muted">' +
      esc(L.levelsNote) +
      '</p><ul class="levels">' +
      L.levels
        .map(function (l) {
          return "<li>" + esc(l) + "</li>";
        })
        .join("") +
      '</ul><p class="muted">' +
      esc(L.account) +
      '</p><a class="btn ghost full" href="' +
      esc(U.waUrl(C.WA_TEXT.points)) +
      '" target="_blank" rel="noopener noreferrer">' +
      icon("whatsapp", 18) +
      "Consultar mis puntos</a></div>" +
      '<ul class="rewards">' +
      L.rewards
        .map(function (r) {
          return "<li><b>" + esc(r.pts) + "</b><span>" + esc(r.text) + "</span></li>";
        })
        .join("") +
      "</ul></div></section>" +
      // conditions
      '<section class="block" id="sec-condiciones" tabindex="-1" aria-labelledby="polTitle">' +
      '<p class="eyebrow">Antes de reservar</p><h2 id="polTitle">Claridad y cuidado.</h2>' +
      '<p class="muted">Al realizar el pago se entiende que has leído, comprendido y aceptado las condiciones del servicio.</p>' +
      '<div class="accordion">' +
      C.POLICIES.map(function (p) {
        return "<details><summary><span>" + esc(p.title) + "</span>" + icon("chevronDown", 18) + "</summary><p>" + esc(p.text) + "</p></details>";
      }).join("") +
      "</div></section>" +
      // contact
      '<section class="block contact" id="sec-contacto" tabindex="-1" aria-labelledby="contactTitle">' +
      '<div class="contact-copy"><p class="eyebrow">' +
      esc(K.eyebrow) +
      '</p><h2 id="contactTitle">' +
      esc(K.title) +
      '</h2><p class="muted">' +
      esc(K.copy) +
      '</p><a class="btn primary" href="' +
      esc(U.waUrl(C.WA_TEXT.help)) +
      '" target="_blank" rel="noopener noreferrer">' +
      icon("whatsapp", 18) +
      esc(K.button) +
      '</a><ul class="socials">' +
      K.socials
        .map(function (s) {
          return '<li><a href="' + esc(s.href) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + icon("external", 14) + "</a></li>";
        })
        .join("") +
      '</ul><p class="note">' +
      esc(K.phoneNote) +
      "</p></div>" +
      '<div class="contact-photo">' +
      PT.ui.picture("contacto-foto", "Pilar Tarot", 480, 420, { sizes: "(max-width: 960px) 90vw, 440px" }) +
      "</div></section>"
    );
  }

  PT.acts.jump = function (el) {
    var target = U.qs("#" + el.getAttribute("data-target"));
    if (!target) return;
    target.scrollIntoView({ behavior: U.prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    target.focus({ preventScroll: true });
  };

  PT.acts.calendar = function () {
    PT.analytics.track("calendar_booking", { destination: PT.CONFIG.googleBookingUrl });
    if (PT.CONFIG.googleBookingUrl) {
      window.open(PT.CONFIG.googleBookingUrl, "_blank", "noopener,noreferrer");
    } else {
      U.toast("Enlace de agenda no disponible. Contáctanos por WhatsApp.");
    }
  };

  PT.views.pilar = { title: "Pilar", render: render };
})((window.PT = window.PT || {}));
