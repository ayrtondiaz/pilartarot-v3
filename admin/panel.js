/* Content panel for the public site data (js/data.js). Talks only to api.github.com; the token never leaves
   the browser except in the Authorization header of those requests and is never logged.
   All user content is rendered with textContent (no innerHTML anywhere). */
(function () {
  "use strict";

  // ---- constants (change here if the repository moves) -------------------------------------------
  var CONFIG = { owner: "ayrtondiaz", repo: "pilartarot-v3", branch: "main", path: "js/data.js" };
  var API = "https://api.github.com";
  var TOKEN_KEY = "pt-content-token";
  var KINDS = [
    { id: "reading", label: "Lectura", door: "Lecturas" },
    { id: "question", label: "Pregunta", door: "Lecturas" },
    { id: "ritual", label: "Ritual", door: "Hechizos" },
    { id: "healing", label: "Sanación", door: "Hechizos" }
  ];
  var PRICES = [["ars", "ARS"], ["usd", "USD"], ["paypal", "PayPal"]];
  var PHOTO_RE = /^[A-Za-z0-9_-][A-Za-z0-9_.\/-]*$/;

  // ---- state ---------------------------------------------------------------------------------------
  var S = { token: null, base: null, work: null, sha: null, tab: "servicios", q: "", open: {}, published: false, loadError: "" };

  // ---- tiny DOM helper -------------------------------------------------------------------------------
  function h(tag, attrs) {
    var el = document.createElement(tag);
    var late = null;
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (k === "value") late = v;
      else if (k === "checked" || k === "disabled" || k === "hidden" || k === "selected") el[k] = true;
      else el.setAttribute(k, v === true ? "" : v);
    });
    (function add(list) {
      list.forEach(function (c) {
        if (c == null || c === false) return;
        if (Array.isArray(c)) add(c);
        else el.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
      });
    })(Array.prototype.slice.call(arguments, 2));
    if (late !== null) el.value = late;
    return el;
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function oneLine(s) { return String(s).replace(/\s+/g, " ").trim(); }

  var toastTimer = null;
  function toast(msg) {
    var el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 3200);
  }

  // ---- storage (token) ----------------------------------------------------------------------------------
  function readToken() {
    try { return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || null; } catch (e) { return null; }
  }
  function saveToken(token, remember) {
    wipeToken();
    try { (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token); } catch (e) { /* storage blocked: stays in memory */ }
  }
  function wipeToken() {
    try { sessionStorage.removeItem(TOKEN_KEY); } catch (e) { /* ignore */ }
    try { localStorage.removeItem(TOKEN_KEY); } catch (e) { /* ignore */ }
  }

  // ---- data file helpers --------------------------------------------------------------------------------
  function b64encode(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function b64decode(b64) {
    var bin = atob(String(b64).replace(/\s/g, ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8").decode(bytes);
  }
  function parseDataFile(text) {
    var body = String(text).replace(/^﻿/, "").replace(/^\s*window\.PT_DATA\s*=\s*/, "").replace(/;\s*$/, "");
    var d = JSON.parse(body);
    if (!d || typeof d !== "object" || !Array.isArray(d.services)) throw { kind: "format" };
    if (!Array.isArray(d.reviews)) d.reviews = [];
    if (!d.intro || typeof d.intro !== "object") d.intro = { title: "", text: [], photo: "img/hero-foto.webp" };
    if (!Array.isArray(d.intro.text)) d.intro.text = [];
    return d;
  }
  // same layout as the generator: top level pretty, one array item per line (small, readable commits)
  function serialize(d) {
    function lines(arr) {
      return arr.length ? "[\n" + arr.map(function (x) { return "    " + JSON.stringify(x); }).join(",\n") + "\n  ]" : "[]";
    }
    var intro = JSON.stringify(d.intro, null, 2).split("\n").join("\n  ");
    return (
      "window.PT_DATA = {\n  \"version\": " + JSON.stringify(d.version) + ",\n  \"updatedAt\": " + JSON.stringify(d.updatedAt) +
      ",\n  \"services\": " + lines(d.services) + ",\n  \"reviews\": " + lines(d.reviews) + ",\n  \"intro\": " + intro + "\n};\n"
    );
  }
  function slugify(name) {
    var s = String(name).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return s || "servicio";
  }
  function uniqueId(base, list) {
    var used = {};
    list.forEach(function (x) { used[x.id] = true; });
    if (!used[base]) return base;
    var n = 2;
    while (used[base + "-" + n]) n++;
    return base + "-" + n;
  }
  function isPrice(v) { return v !== "" && v !== null && isFinite(Number(v)) && Number(v) >= 0; }
  function byId(list) {
    var m = {};
    list.forEach(function (x) { m[x.id] = x; });
    return m;
  }
  function kindLabel(id) {
    for (var i = 0; i < KINDS.length; i++) if (KINDS[i].id === id) return KINDS[i].label;
    return id;
  }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function validateData(d) {
    var errs = [];
    var ids = {};
    d.services.forEach(function (s, i) {
      var tag = "Servicio " + (i + 1) + (s.name ? ' "' + s.name + '"' : "");
      if (!s.id || ids[s.id]) errs.push(tag + ": identificador repetido o vacío.");
      ids[s.id] = true;
      if (!String(s.name || "").trim()) errs.push(tag + ": falta el nombre.");
      if (!String(s.category || "").trim()) errs.push(tag + ": falta la categoría.");
      if (!KINDS.some(function (k) { return k.id === s.kind; })) errs.push(tag + ": tipo no válido.");
      PRICES.forEach(function (p) { if (!isPrice(s[p[0]])) errs.push(tag + ": precio " + p[1] + " no válido."); });
    });
    var rids = {};
    d.reviews.forEach(function (r, i) {
      var tag = "Reseña " + (i + 1);
      if (!r.id || rids[r.id]) errs.push(tag + ": identificador repetido o vacío.");
      rids[r.id] = true;
      if (!String(r.name || "").trim()) errs.push(tag + ": falta el nombre.");
      if (!String(r.text || "").trim()) errs.push(tag + ": falta el texto.");
      if (!(r.rating >= 1 && r.rating <= 5 && Math.floor(r.rating) === r.rating)) errs.push(tag + ": las estrellas deben ser de 1 a 5.");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date || "")) errs.push(tag + ": fecha no válida.");
    });
    var intro = d.intro;
    if (!String(intro.title || "").trim()) errs.push("Presentación: falta el título.");
    if (!intro.text.some(function (t) { return String(t).trim(); })) errs.push("Presentación: escribe al menos un párrafo.");
    if (!PHOTO_RE.test(intro.photo || "") || String(intro.photo).indexOf("..") !== -1) errs.push("Presentación: la ruta de la foto no es válida.");
    return errs;
  }

  // ---- diff (staged changes) ----------------------------------------------------------------------------------
  function changedFields(b, s) {
    var out = [];
    PRICES.forEach(function (p) { if (b[p[0]] !== s[p[0]]) out.push({ price: true, text: p[1] + " " + b[p[0]] + " → " + s[p[0]] }); });
    if (b.name !== s.name) out.push({ text: "nombre (antes: " + oneLine(b.name) + ")" });
    if (b.category !== s.category) out.push({ text: "categoría (" + oneLine(b.category) + " → " + oneLine(s.category) + ")" });
    if (b.kind !== s.kind) out.push({ text: "tipo (" + kindLabel(b.kind) + " → " + kindLabel(s.kind) + ")" });
    if (b.description !== s.description) out.push({ text: "descripción" });
    return out;
  }
  function reviewChanged(b, r) {
    return ["name", "text", "rating", "service", "date", "visible"].some(function (k) { return b[k] !== r[k]; });
  }
  function computeDiff() {
    var items = [];
    if (!S.base || !S.work) return items;
    var bs = byId(S.base.services);
    var ws = byId(S.work.services);
    S.work.services.forEach(function (s) {
      var b = bs[s.id];
      if (!b) { items.push({ kind: "svc", type: "add", text: "Nuevo servicio: " + oneLine(s.name) + " (" + oneLine(s.category) + ")" }); return; }
      var f = changedFields(b, s);
      if (f.length) items.push({ kind: "svc", type: "mod", priceOnly: f.every(function (x) { return x.price; }), text: "Servicio modificado: " + oneLine(s.name) + " — " + f.map(function (x) { return x.text; }).join(", ") });
    });
    S.base.services.forEach(function (b) { if (!ws[b.id]) items.push({ kind: "svc", type: "del", text: "Servicio eliminado: " + oneLine(b.name) }); });
    var br = byId(S.base.reviews);
    var wr = byId(S.work.reviews);
    S.work.reviews.forEach(function (r) {
      if (!br[r.id]) items.push({ kind: "rev", text: "Nueva reseña de " + oneLine(r.name) });
      else if (reviewChanged(br[r.id], r)) items.push({ kind: "rev", text: "Reseña modificada: " + oneLine(r.name) });
    });
    S.base.reviews.forEach(function (r) { if (!wr[r.id]) items.push({ kind: "rev", text: "Reseña eliminada: " + oneLine(r.name) }); });
    if (JSON.stringify(S.base.intro) !== JSON.stringify(S.work.intro)) items.push({ kind: "intro", text: "Presentación modificada" });
    return items;
  }
  function commitMessage(items) {
    var what;
    if (items.every(function (i) { return i.kind === "svc" && i.priceOnly; })) what = "prices";
    else {
      var kinds = {};
      items.forEach(function (i) { kinds[i.kind] = true; });
      var parts = [];
      if (kinds.svc) parts.push("services");
      if (kinds.rev) parts.push("reviews");
      if (kinds.intro) parts.push("intro");
      what = parts.join(" and ");
    }
    var body = items.slice(0, 40).map(function (i) { return "- " + i.text; });
    if (items.length > 40) body.push("- … y " + (items.length - 40) + " más");
    return "chore(data): update " + what + " from admin\n\n" + body.join("\n");
  }

  // ---- GitHub API ---------------------------------------------------------------------------------------------------
  function contentsPath() {
    return "/repos/" + CONFIG.owner + "/" + CONFIG.repo + "/contents/" + CONFIG.path;
  }
  async function gh(method, path, body) {
    var res;
    var headers = { Accept: "application/vnd.github+json", Authorization: "Bearer " + S.token };
    if (body) headers["Content-Type"] = "application/json";
    try {
      res = await fetch(API + path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" });
    } catch (e) {
      throw { kind: "network" };
    }
    var json = null;
    try { json = await res.json(); } catch (e) { /* empty body */ }
    if (!res.ok) throw { kind: "http", status: res.status, message: json && json.message };
    return json;
  }
  function errText(e) {
    if (e && e.kind === "network") return "No se pudo conectar con GitHub. Revisa tu conexión e inténtalo de nuevo.";
    if (e && e.kind === "format") return "El archivo de datos no tiene el formato esperado.";
    if (e && e.kind === "perm") return "El token no tiene permiso de escritura en este repositorio. Debe tener Contents: lectura y escritura.";
    if (e && e.kind === "http") {
      if (e.status === 401) return "El token no es válido o venció. Crea uno nuevo siguiendo los pasos de ayuda.";
      if (e.status === 403) return "El token no tiene permiso para este repositorio (necesita Contents: lectura y escritura) o GitHub limitó las solicitudes. Revisa los permisos del token.";
      if (e.status === 404) return "No se encontró el repositorio o el archivo. Revisa que el token tenga acceso a " + CONFIG.owner + "/" + CONFIG.repo + ".";
      return "GitHub respondió con un error (código " + e.status + ").";
    }
    return "Ocurrió un error inesperado.";
  }
  async function loadRemote() {
    var file = await gh("GET", contentsPath() + "?ref=" + encodeURIComponent(CONFIG.branch));
    if (!file || typeof file.content !== "string" || !file.sha) throw { kind: "format" };
    var data;
    try { data = parseDataFile(b64decode(file.content)); } catch (e) { throw { kind: "format" }; }
    S.base = data;
    S.work = clone(data);
    S.sha = file.sha;
    S.published = false;
  }

  // ---- modal ---------------------------------------------------------------------------------------------------------------
  var modalState = null;
  function openModal(content, onClose) {
    closeModal(true);
    var root = $("#modalRoot");
    var box = h("div", { class: "modal", role: "dialog", "aria-modal": "true", tabindex: "-1" }, content);
    root.appendChild(h("div", { class: "overlay" }, box));
    $("#app").inert = true;
    modalState = { onClose: onClose || null, opener: document.activeElement };
    var first = box.querySelector("input:not([type=hidden]), select, textarea, button");
    (first || box).focus();
    return box;
  }
  function closeModal(silent) {
    var root = $("#modalRoot");
    if (!modalState) { clear(root); return; }
    var st = modalState;
    modalState = null;
    clear(root);
    $("#app").inert = false;
    if (st.opener && st.opener.focus && document.contains(st.opener)) st.opener.focus();
    if (!silent && st.onClose) st.onClose();
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modalState) { e.preventDefault(); closeModal(); }
  });
  function confirmDialog(message, okLabel) {
    return new Promise(function (resolve) {
      var done = false;
      function finish(v) { if (done) return; done = true; closeModal(true); resolve(v); }
      openModal([
        h("h2", { text: "Confirmar" }),
        h("p", { text: message }),
        h("div", { class: "modal-actions" }, [
          h("button", { type: "button", class: "btn", text: "Cancelar", onclick: function () { finish(false); } }),
          h("button", { type: "button", class: "btn danger", "data-role": "confirm", text: okLabel || "Aceptar", onclick: function () { finish(true); } })
        ])
      ], function () { finish(false); });
    });
  }

  // ---- login ---------------------------------------------------------------------------------------------------------------------
  function renderLogin(message) {
    var app = $("#app");
    clear(app);
    var errBox = h("p", { class: "err", role: "alert", id: "loginErr", text: message || "" });
    var input = h("input", { type: "password", id: "token", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-describedby": "loginErr", placeholder: "github_pat_…" });
    var remember = h("input", { type: "checkbox", id: "remember" });
    var submit = h("button", { type: "submit", class: "btn primary full", text: "Ingresar" });
    var form = h("form", { onsubmit: async function (e) {
      e.preventDefault();
      var token = input.value.trim();
      errBox.textContent = "";
      if (!token) { errBox.textContent = "Pega tu token de acceso."; input.focus(); return; }
      submit.disabled = true;
      submit.textContent = "Verificando…";
      try {
        S.token = token;
        var repo = await gh("GET", "/repos/" + CONFIG.owner + "/" + CONFIG.repo);
        if (repo && repo.permissions && repo.permissions.push === false) throw { kind: "perm" };
        await loadRemote();
        saveToken(token, remember.checked);
        input.value = "";
        render();
      } catch (err) {
        S.token = null;
        errBox.textContent = errText(err);
        submit.disabled = false;
        submit.textContent = "Ingresar";
      }
    } }, [
      h("div", { class: "field" }, [h("label", { for: "token", text: "Token de acceso de GitHub" }), input, errBox]),
      h("label", { class: "check" }, [remember, h("span", { text: "Recordar en este dispositivo" })]),
      submit
    ]);
    var help = h("details", { class: "help" }, [
      h("summary", { text: "¿Cómo creo el token?" }),
      h("ol", {}, [
        h("li", {}, ["Entra a ", h("a", { href: "https://github.com/settings/personal-access-tokens/new", target: "_blank", rel: "noopener noreferrer", text: "github.com/settings/personal-access-tokens/new" }), " con la cuenta dueña del sitio."]),
        h("li", { text: "Nombre: «Pilar Tarot contenido». Elige un vencimiento (por ejemplo, 1 año)." }),
        h("li", { text: "En «Repository access» elige «Only select repositories» y marca solo " + CONFIG.repo + "." }),
        h("li", { text: "En «Repository permissions» busca «Contents» y cámbialo a «Read and write»." }),
        h("li", { text: "Pulsa «Generate token», copia el texto que empieza con github_pat_ y pégalo aquí arriba. GitHub lo muestra una sola vez." })
      ]),
      h("p", { class: "hint", text: "El token se guarda solo en este dispositivo y únicamente se envía a GitHub. Si marcas «Recordar», no tendrás que pegarlo cada vez." })
    ]);
    app.appendChild(h("main", { class: "login" }, [
      h("h1", { text: "Panel de contenido" }),
      h("p", { class: "hint", text: "Edita precios, servicios, reseñas y la presentación de la web." }),
      h("div", { class: "card" }, form),
      help
    ]));
    input.focus();
  }

  // ---- main screen -------------------------------------------------------------------------------------------------------------------
  function render() {
    var app = $("#app");
    clear(app);
    if (!S.token) return renderLogin();
    if (!S.work) {
      app.appendChild(h("main", { class: "login" }, [h("p", { text: S.loadError || "Cargando datos…", role: "status" })]));
      return;
    }
    var state = h("span", { class: "state", id: "state", role: "status" });
    var publishBtn = h("button", { type: "button", class: "btn primary sm", id: "publishBtn", text: "Publicar cambios", onclick: openPublish });
    var tabs = h("div", { class: "tabs", role: "tablist" }, [["servicios", "Servicios"], ["resenas", "Reseñas"], ["intro", "Presentación"]].map(function (t) {
      return h("button", { type: "button", class: "tab", role: "tab", "data-tab": t[0], "aria-selected": String(S.tab === t[0]), text: t[1], onclick: function () { S.tab = t[0]; render(); } });
    }));
    app.appendChild(h("main", { class: "wrap" }, [
      h("div", { class: "top" }, [
        h("h1", { text: "Panel de contenido" }),
        h("div", { class: "top-tools" }, [
          h("button", { type: "button", class: "btn sm", text: "Recargar", onclick: onReload }),
          h("button", { type: "button", class: "btn sm", id: "logoutBtn", text: "Salir", onclick: onLogout })
        ])
      ]),
      h("div", { class: "changebar" }, [state, h("div", { class: "top-tools" }, [
        h("button", { type: "button", class: "btn sm", id: "backupBtn", text: "Descargar respaldo", onclick: downloadBackup }),
        publishBtn
      ])]),
      tabs,
      h("div", { id: "panel" })
    ]));
    if (S.tab === "servicios") renderServices();
    else if (S.tab === "resenas") renderReviews();
    else renderIntro();
    updateChangebar();
  }

  function updateChangebar() {
    var state = $("#state");
    if (!state) return;
    var n = computeDiff().length;
    state.className = "state" + (n ? " dirty" : S.published ? " ok" : "");
    state.textContent = n ? n + (n === 1 ? " cambio sin guardar" : " cambios sin guardar") : S.published ? "Publicado. La web se actualiza en 1–2 minutos." : "Sin cambios";
    $("#publishBtn").disabled = n === 0;
  }
  function touch() {
    S.published = false;
    updateChangebar();
  }
  function dirty() { return computeDiff().length > 0; }

  async function onReload() {
    if (dirty() && !(await confirmDialog("Hay cambios sin guardar. Si recargas, se pierden.", "Recargar y descartar"))) return;
    try { await loadRemote(); render(); toast("Datos recargados."); } catch (e) { toast(errText(e)); }
  }
  async function onLogout() {
    if (dirty() && !(await confirmDialog("Hay cambios sin guardar. Si sales, se pierden.", "Salir igual"))) return;
    wipeToken();
    S.token = null; S.base = null; S.work = null; S.sha = null; S.published = false;
    render();
  }
  function downloadBackup() {
    var text = serialize(S.work);
    var url = URL.createObjectURL(new Blob([text], { type: "text/javascript;charset=utf-8" }));
    var a = h("a", { href: url, download: "data-respaldo-" + todayISO() + ".js" });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  window.addEventListener("beforeunload", function (e) {
    if (S.work && dirty()) { e.preventDefault(); e.returnValue = ""; }
  });

  // ---- services tab ------------------------------------------------------------------------------------------------------------------------
  function norm(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }

  function renderServices() {
    var panel = $("#panel");
    var search = h("input", { type: "search", id: "svcSearch", class: "grow", placeholder: "Buscar servicio o categoría…", "aria-label": "Buscar servicio", value: S.q, oninput: function (e) { S.q = e.target.value; renderServiceList(); } });
    panel.appendChild(h("div", { class: "toolbar" }, h("div", { class: "toolbar-row" }, [
      search,
      h("button", { type: "button", class: "btn primary sm", id: "newSvc", text: "Nuevo servicio", onclick: function () { openServiceForm(null, null); } })
    ])));
    panel.appendChild(h("div", { id: "svcList" }));
    renderServiceList();
  }

  function renderServiceList() {
    var list = $("#svcList");
    clear(list);
    var tokens = norm(S.q).split(/\s+/).filter(Boolean);
    var order = [];
    var groups = {};
    S.work.services.forEach(function (s) {
      var hay = norm(s.name + " " + s.category + " " + s.description);
      if (!tokens.every(function (t) { return hay.indexOf(t) !== -1; })) return;
      if (!groups[s.category]) { groups[s.category] = []; order.push(s.category); }
      groups[s.category].push(s);
    });
    if (!order.length) { list.appendChild(h("p", { class: "empty", text: "No hay servicios que coincidan." })); return; }
    order.forEach(function (cat) {
      var det = h("details", { class: "cat", "data-cat": cat, open: !!tokens.length || !!S.open[cat] }, [
        h("summary", {}, [h("span", { text: cat }), h("span", { class: "n", text: String(groups[cat].length) })])
      ]);
      det.addEventListener("toggle", function () { S.open[cat] = det.open; });
      groups[cat].forEach(function (s) { det.appendChild(serviceRow(s)); });
      list.appendChild(det);
    });
  }

  function serviceRow(s) {
    var row = h("div", { class: "svc", "data-svc": s.id });
    function mark() {
      var b = byId(S.base.services)[s.id];
      row.classList.toggle("is-new", !b);
      row.classList.toggle("is-changed", !!b && changedFields(b, s).length > 0);
    }
    var inputs = PRICES.map(function (p) {
      var input = h("input", { type: "number", min: "0", step: "any", inputmode: "decimal", "data-field": p[0], value: String(s[p[0]]), "aria-label": "Precio " + p[1] + " de " + s.name });
      input.addEventListener("input", function () { input.classList.remove("is-invalid"); });
      input.addEventListener("change", function () {
        if (!isPrice(input.value.trim())) {
          input.classList.add("is-invalid");
          input.value = String(s[p[0]]);
          toast("Precio no válido: usa un número igual o mayor a 0.");
          return;
        }
        s[p[0]] = Number(input.value.trim());
        mark();
        touch();
      });
      return h("label", {}, [p[1], input]);
    });
    row.appendChild(h("div", { class: "svc-head" }, [h("span", { class: "svc-name", text: s.name }), h("span", { class: "tag", text: kindLabel(s.kind) })]));
    row.appendChild(h("div", { class: "prices" }, inputs));
    row.appendChild(h("div", { class: "svc-actions" }, [
      h("button", { type: "button", class: "btn sm", "data-act": "edit", text: "Editar", "aria-label": "Editar " + s.name, onclick: function () { openServiceForm(s, null); } }),
      h("button", { type: "button", class: "btn sm", "data-act": "dup", text: "Duplicar", "aria-label": "Duplicar " + s.name, onclick: function () {
        var d = clone(s);
        d.name = s.name + " (copia)";
        openServiceForm(null, { draft: d, afterId: s.id });
      } }),
      h("button", { type: "button", class: "btn sm danger", "data-act": "del", text: "Eliminar", "aria-label": "Eliminar " + s.name, onclick: async function () {
        if (!(await confirmDialog("¿Eliminar «" + s.name + "»? Se quitará de la web cuando publiques los cambios.", "Eliminar"))) return;
        S.work.services = S.work.services.filter(function (x) { return x !== s; });
        touch();
        renderServiceList();
      } })
    ]));
    mark();
    return row;
  }

  // create (svc == null) or edit; ctx = { draft, afterId } when duplicating
  function openServiceForm(svc, ctx) {
    var src = svc || (ctx && ctx.draft) || { name: "", category: "", kind: "ritual", description: "", ars: 0, usd: 0, paypal: 0 };
    var cats = [];
    S.work.services.forEach(function (x) { if (cats.indexOf(x.category) === -1) cats.push(x.category); });
    var NEW = "__new__";
    var f = {};
    f.name = h("input", { type: "text", id: "f-name", value: src.name, maxlength: "120" });
    f.cat = h("select", { id: "f-cat" }, cats.map(function (c) { return h("option", { value: c, text: c, selected: c === src.category }); }).concat([h("option", { value: NEW, text: "Otra categoría (escribir nueva)…" })]));
    f.newCat = h("input", { type: "text", id: "f-newcat", placeholder: "Nombre de la nueva categoría", maxlength: "80", hidden: true });
    f.kind = h("select", { id: "f-kind" }, KINDS.map(function (k) { return h("option", { value: k.id, text: k.label, selected: k.id === src.kind }); }));
    f.desc = h("textarea", { id: "f-desc", text: src.description });
    f.price = {};
    var door = h("p", { class: "hint" });
    function syncCat() {
      var isNew = f.cat.value === NEW || !cats.length;
      f.newCat.hidden = !isNew;
      if (!cats.length) f.cat.hidden = true;
    }
    function syncDoor() {
      var k = KINDS.filter(function (x) { return x.id === f.kind.value; })[0];
      door.textContent = "En la web aparece dentro de «" + (k ? k.door : "") + "». Lectura y Pregunta van en Lecturas; Ritual y Sanación van en Hechizos.";
    }
    if (src.category && cats.indexOf(src.category) === -1) { f.cat.value = NEW; f.newCat.value = src.category; }
    f.cat.addEventListener("change", function () { syncCat(); if (!f.newCat.hidden) f.newCat.focus(); });
    f.kind.addEventListener("change", syncDoor);
    syncCat(); syncDoor();
    var errs = {};
    function field(label, id, control, extra) {
      errs[id] = h("p", { class: "err", id: "e-" + id, role: "alert" });
      return h("div", { class: "field" }, [h("label", { for: id, text: label }), control, extra || null, errs[id]]);
    }
    var priceFields = PRICES.map(function (p) {
      f.price[p[0]] = h("input", { type: "number", min: "0", step: "any", inputmode: "decimal", id: "f-" + p[0], value: String(src[p[0]]) });
      return field("Precio " + p[1], "f-" + p[0], f.price[p[0]]);
    });
    var form = h("form", { novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      Object.keys(errs).forEach(function (k) { errs[k].textContent = ""; });
      [f.name, f.newCat].concat(PRICES.map(function (p) { return f.price[p[0]]; })).forEach(function (c) { c.classList.remove("is-invalid"); });
      var bad = false;
      function fail(key, control, msg) { errs[key].textContent = msg; control.classList.add("is-invalid"); if (!bad) control.focus(); bad = true; }
      var name = f.name.value.trim();
      var category = (f.cat.value === NEW || !cats.length ? f.newCat.value : f.cat.value).trim();
      if (!name) fail("f-name", f.name, "Escribe el nombre del servicio.");
      if (!category) fail("f-cat", f.newCat.hidden ? f.cat : f.newCat, "Elige o escribe una categoría.");
      var prices = {};
      PRICES.forEach(function (p) {
        var v = f.price[p[0]].value.trim();
        if (!isPrice(v)) fail("f-" + p[0], f.price[p[0]], "Usa un número igual o mayor a 0.");
        else prices[p[0]] = Number(v);
      });
      if (bad) return;
      var values = { category: category, kind: f.kind.value, name: name, ars: prices.ars, usd: prices.usd, paypal: prices.paypal, description: f.desc.value.trim() };
      if (svc) Object.assign(svc, values);
      else {
        var item = Object.assign({ id: uniqueId(slugify(name), S.work.services) }, values);
        var at = ctx && ctx.afterId ? S.work.services.map(function (x) { return x.id; }).indexOf(ctx.afterId) : -1;
        if (at === -1) S.work.services.push(item); else S.work.services.splice(at + 1, 0, item);
      }
      S.open[category] = true;
      closeModal(true);
      touch();
      renderServiceList();
      toast(svc ? "Servicio actualizado." : "Servicio agregado.");
    } }, [
      field("Nombre", "f-name", f.name),
      field("Categoría", "f-cat", f.cat, f.newCat),
      field("Tipo", "f-kind", f.kind, door),
      field("Descripción", "f-desc", f.desc),
      h("div", {}, priceFields),
      h("div", { class: "modal-actions" }, [
        h("button", { type: "button", class: "btn", text: "Cancelar", onclick: function () { closeModal(); } }),
        h("button", { type: "submit", class: "btn primary", id: "svcSave", text: "Guardar" })
      ])
    ]);
    openModal([h("h2", { text: svc ? "Editar servicio" : ctx ? "Duplicar servicio" : "Nuevo servicio" }), form]);
  }

  // ---- reviews tab ---------------------------------------------------------------------------------------------------------------------------
  function stars(n) { return "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n); }

  function renderReviews() {
    var panel = $("#panel");
    panel.appendChild(h("div", { class: "toolbar" }, h("div", { class: "toolbar-row" }, [
      h("p", { class: "hint grow", text: "La sección «Reseñas» de la web solo se muestra si hay al menos una reseña visible." }),
      h("button", { type: "button", class: "btn primary sm", id: "newRev", text: "Nueva reseña", onclick: function () { openReviewForm(null); } })
    ])));
    var list = h("div", { id: "revList" });
    panel.appendChild(list);
    var sorted = S.work.reviews.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    if (!sorted.length) list.appendChild(h("p", { class: "empty", text: "Todavía no hay reseñas." }));
    var svcById = byId(S.work.services);
    sorted.forEach(function (r) {
      var card = h("div", { class: "rev", "data-rev": r.id });
      function mark() {
        var b = byId(S.base.reviews)[r.id];
        card.classList.toggle("is-changed", !b || reviewChanged(b, r));
      }
      var vis = h("input", { type: "checkbox", checked: r.visible, "aria-label": "Visible en la web: reseña de " + r.name });
      vis.addEventListener("change", function () { r.visible = vis.checked; mark(); touch(); hiddenTag.hidden = r.visible; });
      var hiddenTag = h("span", { class: "tag warm", text: "Oculta", hidden: r.visible });
      card.appendChild(h("div", { class: "svc-head" }, [h("span", { class: "stars", text: stars(r.rating), role: "img", "aria-label": r.rating + " de 5" }), hiddenTag]));
      card.appendChild(h("p", { class: "text", text: r.text }));
      card.appendChild(h("p", { class: "meta", text: [r.name, r.service && svcById[r.service] ? svcById[r.service].name : "", r.date].filter(Boolean).join(" · ") }));
      card.appendChild(h("label", { class: "check" }, [vis, h("span", { text: "Visible en la web" })]));
      card.appendChild(h("div", { class: "svc-actions" }, [
        h("button", { type: "button", class: "btn sm", "data-act": "edit", text: "Editar", onclick: function () { openReviewForm(r); } }),
        h("button", { type: "button", class: "btn sm danger", "data-act": "del", text: "Eliminar", onclick: async function () {
          if (!(await confirmDialog("¿Eliminar la reseña de " + r.name + "?", "Eliminar"))) return;
          S.work.reviews = S.work.reviews.filter(function (x) { return x !== r; });
          touch();
          render();
        } })
      ]));
      mark();
      list.appendChild(card);
    });
  }

  function openReviewForm(rev) {
    var src = rev || { name: "", text: "", rating: 5, service: "", date: todayISO(), visible: true };
    var f = {};
    var errs = {};
    f.name = h("input", { type: "text", id: "r-name", value: src.name, maxlength: "80" });
    f.text = h("textarea", { id: "r-text", text: src.text });
    f.rating = h("select", { id: "r-rating" }, [5, 4, 3, 2, 1].map(function (n) { return h("option", { value: String(n), text: n + (n === 1 ? " estrella" : " estrellas"), selected: n === src.rating }); }));
    var services = S.work.services.slice().sort(function (a, b) { return a.name.localeCompare(b.name, "es"); });
    f.service = h("select", { id: "r-service" }, [h("option", { value: "", text: "Ninguno" })].concat(services.map(function (s) { return h("option", { value: s.id, text: s.name, selected: s.id === src.service }); })));
    f.date = h("input", { type: "date", id: "r-date", value: src.date });
    f.visible = h("input", { type: "checkbox", id: "r-visible", checked: src.visible });
    function field(label, id, control) {
      errs[id] = h("p", { class: "err", role: "alert" });
      return h("div", { class: "field" }, [h("label", { for: id, text: label }), control, errs[id]]);
    }
    var form = h("form", { novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      Object.keys(errs).forEach(function (k) { errs[k].textContent = ""; });
      [f.name, f.text, f.date].forEach(function (c) { c.classList.remove("is-invalid"); });
      var bad = false;
      function fail(id, control, msg) { errs[id].textContent = msg; control.classList.add("is-invalid"); if (!bad) control.focus(); bad = true; }
      var name = f.name.value.trim();
      var text = f.text.value.trim();
      var date = f.date.value;
      if (!name) fail("r-name", f.name, "Escribe el nombre de quien dejó la reseña.");
      if (!text) fail("r-text", f.text, "Escribe el texto de la reseña.");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail("r-date", f.date, "Elige una fecha.");
      if (bad) return;
      var values = { name: name, text: text, rating: Number(f.rating.value), service: f.service.value, date: date, visible: f.visible.checked };
      if (rev) Object.assign(rev, values);
      else {
        var id = "r-" + Date.now().toString(36);
        var n = 2;
        var base = id;
        while (S.work.reviews.some(function (x) { return x.id === id; })) id = base + "-" + n++;
        S.work.reviews.push(Object.assign({ id: id }, values));
      }
      closeModal(true);
      touch();
      render();
      toast(rev ? "Reseña actualizada." : "Reseña agregada.");
    } }, [
      field("Nombre", "r-name", f.name),
      field("Texto", "r-text", f.text),
      field("Estrellas", "r-rating", f.rating),
      field("Servicio (opcional)", "r-service", f.service),
      field("Fecha", "r-date", f.date),
      h("label", { class: "check" }, [f.visible, h("span", { text: "Visible en la web" })]),
      h("div", { class: "modal-actions" }, [
        h("button", { type: "button", class: "btn", text: "Cancelar", onclick: function () { closeModal(); } }),
        h("button", { type: "submit", class: "btn primary", id: "revSave", text: "Guardar" })
      ])
    ]);
    openModal([h("h2", { text: rev ? "Editar reseña" : "Nueva reseña" }), form]);
  }

  // ---- intro tab -------------------------------------------------------------------------------------------------------------------------------------
  function renderIntro() {
    var panel = $("#panel");
    var intro = S.work.intro;
    var wrap = h("div", { class: "card" });
    panel.appendChild(wrap);
    function draw() {
      clear(wrap);
      wrap.appendChild(h("p", { class: "hint", text: "Es el texto breve que aparece en el inicio, con el enlace «Conocé más»." }));
      wrap.appendChild(h("div", { class: "field" }, [
        h("label", { for: "i-title", text: "Título" }),
        h("input", { type: "text", id: "i-title", value: intro.title || "", maxlength: "80", oninput: function (e) { intro.title = e.target.value; touch(); } })
      ]));
      intro.text.forEach(function (t, i) {
        wrap.appendChild(h("div", { class: "para" }, [
          h("label", { for: "i-p" + i, class: "lbl", text: "Párrafo " + (i + 1) }),
          h("textarea", { id: "i-p" + i, text: t, "data-para": String(i), oninput: function (e) { intro.text[i] = e.target.value; touch(); } }),
          h("button", { type: "button", class: "btn sm danger", text: "Quitar párrafo " + (i + 1), onclick: function () { intro.text.splice(i, 1); touch(); draw(); } })
        ]));
      });
      wrap.appendChild(h("button", { type: "button", class: "btn sm", id: "addPara", text: "Agregar párrafo", onclick: function () { intro.text.push(""); touch(); draw(); } }));
      var preview = h("img", { class: "intro-preview", alt: "Vista previa de la foto", hidden: !PHOTO_RE.test(intro.photo || "") });
      if (PHOTO_RE.test(intro.photo || "") && String(intro.photo).indexOf("..") === -1) preview.src = "../" + intro.photo;
      preview.addEventListener("error", function () { preview.hidden = true; });
      wrap.appendChild(h("div", { class: "field", style: null }, [
        h("label", { for: "i-photo", text: "Foto (ruta dentro del sitio)" }),
        h("input", { type: "text", id: "i-photo", value: intro.photo || "", oninput: function (e) {
          intro.photo = e.target.value.trim();
          var ok = PHOTO_RE.test(intro.photo) && intro.photo.indexOf("..") === -1;
          preview.hidden = !ok;
          if (ok) preview.src = "../" + intro.photo;
          touch();
        } }),
        h("p", { class: "hint", text: "Por ejemplo: img/hero-foto.webp. La imagen debe estar ya subida al sitio." }),
        preview
      ]));
    }
    draw();
  }

  // ---- publish ---------------------------------------------------------------------------------------------------------------------------------------------
  function openPublish() {
    var items = computeDiff();
    if (!items.length) return;
    var errs = validateData(S.work);
    if (errs.length) {
      openModal([
        h("h2", { text: "Revisa estos datos" }),
        h("div", { class: "banner bad" }, "No se puede publicar todavía:"),
        h("ul", { class: "difflist" }, errs.slice(0, 20).map(function (m) { return h("li", { text: m }); })),
        h("div", { class: "modal-actions" }, h("button", { type: "button", class: "btn", text: "Cerrar", onclick: function () { closeModal(); } }))
      ]);
      return;
    }
    var status = h("div", { id: "pubStatus", role: "status" });
    var go = h("button", { type: "button", class: "btn primary", id: "pubGo", text: "Publicar cambios" });
    var cancel = h("button", { type: "button", class: "btn", id: "pubCancel", text: "Cancelar", onclick: function () { closeModal(); } });
    go.addEventListener("click", async function () {
      go.disabled = true; cancel.disabled = true;
      go.textContent = "Publicando…";
      clear(status);
      try {
        await publish(items);
        openModal([
          h("h2", { text: "Listo" }),
          h("div", { class: "banner good", id: "pubOk", role: "status", text: "Publicado. La web se actualiza en 1–2 minutos." }),
          h("div", { class: "modal-actions" }, h("button", { type: "button", class: "btn primary", text: "Cerrar", onclick: function () { closeModal(); } }))
        ]);
        render();
      } catch (e) {
        if (e && e.kind === "http" && (e.status === 409 || e.status === 422)) return showConflict();
        go.disabled = false; cancel.disabled = false;
        go.textContent = "Reintentar";
        status.appendChild(h("div", { class: "banner bad", id: "pubErr", text: errText(e) }));
        if (e && e.kind === "http" && (e.status === 401 || e.status === 403)) {
          status.appendChild(h("button", { type: "button", class: "btn sm", text: "Cerrar sesión", onclick: function () { closeModal(true); wipeToken(); S.token = null; S.work = S.base = null; render(); } }));
        }
      }
    });
    openModal([
      h("h2", { text: "Publicar cambios" }),
      h("p", { text: items.length + (items.length === 1 ? " cambio para publicar:" : " cambios para publicar:") }),
      h("ul", { class: "difflist", id: "diffList" }, items.map(function (i) { return h("li", { text: i.text }); })),
      h("p", { class: "hint", text: "Se guarda como una versión nueva en GitHub y la web se actualiza en 1–2 minutos." }),
      status,
      h("div", { class: "modal-actions" }, [cancel, go])
    ]);
  }

  async function publish(items) {
    var next = clone(S.work);
    next.updatedAt = new Date().toISOString();
    var text = serialize(next);
    var back;
    try { back = parseDataFile(text); } catch (e) { back = null; }
    if (!back || JSON.stringify(back) !== JSON.stringify(next)) throw { kind: "internal" };
    var res = await gh("PUT", contentsPath(), { message: commitMessage(items), content: b64encode(text), sha: S.sha, branch: CONFIG.branch });
    S.sha = res && res.content && res.content.sha ? res.content.sha : S.sha;
    S.base = clone(next);
    S.work = clone(next);
    S.published = true;
  }

  function showConflict() {
    openModal([
      h("h2", { text: "Hubo otro cambio en la web" }),
      h("div", { class: "banner bad", id: "conflict", role: "alert", text: "Alguien más modificó los datos mientras editabas (o se publicó desde otro dispositivo). No se sobrescribió nada." }),
      h("p", { class: "hint", text: "Puedes descargar tus cambios como respaldo y luego cargar la versión nueva, o seguir editando y volver a intentar más tarde." }),
      h("div", { class: "modal-actions" }, [
        h("button", { type: "button", class: "btn", text: "Descargar mis cambios", onclick: downloadBackup }),
        h("button", { type: "button", class: "btn danger", id: "conflictReload", text: "Cargar la versión nueva (descarta mis cambios)", onclick: async function () {
          try { await loadRemote(); closeModal(true); render(); toast("Se cargó la versión más reciente."); } catch (e) { toast(errText(e)); }
        } }),
        h("button", { type: "button", class: "btn", text: "Seguir editando", onclick: function () { closeModal(); } })
      ])
    ]);
  }

  // ---- start ---------------------------------------------------------------------------------------------------------------------------------------------------
  async function start() {
    var token = readToken();
    if (!token) return renderLogin();
    S.token = token;
    S.loadError = "";
    render();
    try {
      await loadRemote();
      render();
    } catch (e) {
      if (e && e.kind === "http" && (e.status === 401 || e.status === 403)) {
        wipeToken();
        S.token = null;
        renderLogin(errText(e));
      } else {
        S.loadError = errText(e);
        render();
        $("#app").appendChild(h("p", { class: "login" }, h("button", { type: "button", class: "btn", text: "Reintentar", onclick: start })));
      }
    }
  }
  start();
})();
