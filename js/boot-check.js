/* Fallback notice if the app does not start (ES5 on purpose: it must run even when the main scripts fail). */
(function () {
  "use strict";
  var WAIT = 5000;

  function showFallback() {
    if (window.__ptLoaded) return;
    var view = document.getElementById("view");
    if (!view || document.getElementById("bootError")) return;

    var panel = document.createElement("div");
    panel.className = "empty";
    panel.id = "bootError";

    var title = document.createElement("h1");
    title.className = "h2";
    title.textContent = "No pudimos cargar los servicios";

    var copy = document.createElement("p");
    copy.textContent =
      "Tu navegador no pudo ejecutar la página. Revisá la conexión y volvé a intentarlo. Si sigue igual, actualizá Chrome o escribinos por WhatsApp y te pasamos el listado completo.";

    var retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn primary";
    retry.textContent = "Reintentar";
    retry.onclick = function () {
      window.location.reload();
    };

    var help = document.createElement("a");
    help.className = "btn ghost";
    help.href = "https://wa.me/5493872215174?text=Hola%20Pilar%20%E2%9C%A8%20No%20puedo%20ver%20los%20servicios%20en%20la%20web.";
    help.target = "_blank";
    help.rel = "noopener noreferrer";
    help.textContent = "Consultar por WhatsApp";

    panel.appendChild(title);
    panel.appendChild(copy);
    panel.appendChild(retry);
    panel.appendChild(help);
    view.innerHTML = "";
    view.appendChild(panel);
  }

  window.setTimeout(showFallback, WAIT);
  window.addEventListener(
    "error",
    function (event) {
      if (event && event.target && event.target.tagName === "SCRIPT") window.setTimeout(showFallback, 300);
    },
    true
  );
})();
