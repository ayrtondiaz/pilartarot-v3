/* Shared helpers: DOM, text, safe storage, clipboard, toast, focus trap. */
(function (PT) {
  "use strict";

  var U = (PT.util = {});

  // handler registries, filled by the view modules and dispatched by app.js (event delegation)
  PT.views = PT.views || {}; // screens, registered by the view-*.js files
  PT.acts = PT.acts || {}; // click on [data-act]
  PT.onChange = PT.onChange || {}; // change on [data-change]
  PT.onInput = PT.onInput || {}; // input on [data-input]
  PT.onSubmit = PT.onSubmit || {}; // submit on form[data-submit]

  U.qs = function (selector, parent) {
    return (parent || document).querySelector(selector);
  };
  U.qsa = function (selector, parent) {
    return Array.prototype.slice.call((parent || document).querySelectorAll(selector));
  };

  var ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  U.esc = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return ESC_MAP[c];
    });
  };

  U.normalizeText = function (str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase();
  };

  // readings drive the "3+ readings" discount (same rule as v2)
  U.isReading = function (x) {
    return x.kind === "reading" || x.category.indexOf("Lecturas") === 0;
  };

  // points for the Circulo Pilar program: 1 USD = 1 pt, 1K ARS = 1 pt
  U.calcPoints = function (value, cur) {
    var num = Number(value) || 0;
    if (num <= 0) return 0;
    return cur === "ars" ? Math.floor(num / 1000) : Math.floor(num);
  };

  // every storage access is wrapped: private mode, file:// quirks or blocked storage never break the app
  function area(kind) {
    try {
      return kind === "session" ? window.sessionStorage : window.localStorage;
    } catch (err) {
      return null;
    }
  }
  U.store = {
    get: function (key, kind) {
      try {
        var s = area(kind);
        return s ? s.getItem(key) : null;
      } catch (err) {
        return null;
      }
    },
    set: function (key, value, kind) {
      try {
        var s = area(kind);
        if (s) s.setItem(key, value);
        return !!s;
      } catch (err) {
        return false;
      }
    },
    remove: function (key, kind) {
      try {
        var s = area(kind);
        if (s) s.removeItem(key);
      } catch (err) {
        /* ignore */
      }
    },
    getJSON: function (key, kind) {
      try {
        var raw = U.store.get(key, kind);
        return raw ? JSON.parse(raw) : null;
      } catch (err) {
        return null;
      }
    },
    setJSON: function (key, value, kind) {
      try {
        return U.store.set(key, JSON.stringify(value), kind);
      } catch (err) {
        return false;
      }
    }
  };

  U.copyToClipboard = function (text) {
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        return ok;
      } catch (err) {
        return false;
      }
    }
    try {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).then(
          function () {
            return true;
          },
          function () {
            return fallback();
          }
        );
      }
    } catch (err) {
      /* use the fallback */
    }
    return Promise.resolve(fallback());
  };

  // ---- toast ---------------------------------------------------------------
  var toastTimer = null;
  U.toast = function (message, options) {
    var el = U.qs("#toast");
    if (!el) return;
    options = options || {};
    clearTimeout(toastTimer);
    el.textContent = "";
    var label = document.createElement("span");
    label.textContent = message;
    el.appendChild(label);
    if (options.actionLabel) {
      var action = document.createElement(options.href ? "a" : "button");
      action.className = "toast-action";
      action.textContent = options.actionLabel;
      if (options.href) {
        action.setAttribute("href", options.href);
      } else {
        action.type = "button";
      }
      action.addEventListener("click", function () {
        clearTimeout(toastTimer);
        el.classList.remove("show");
        if (options.onAction) options.onAction();
      });
      el.appendChild(action);
    }
    el.classList.add("show");
    toastTimer = setTimeout(function () {
      el.classList.remove("show");
    }, options.duration || 2600);
  };

  // polite screen-reader announcement
  U.announce = function (message) {
    var live = U.qs("#srLive");
    if (!live) return;
    live.textContent = "";
    setTimeout(function () {
      live.textContent = message;
    }, 30);
  };

  // keep Tab inside a container (sheets); returns a release function
  U.trapFocus = function (container) {
    var selector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    function onKey(e) {
      if (e.key !== "Tab") return;
      var list = U.qsa(selector, container).filter(function (el) {
        return el.offsetParent !== null;
      });
      if (!list.length) return;
      var first = list[0];
      var last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    container.addEventListener("keydown", onKey);
    return function () {
      container.removeEventListener("keydown", onKey);
    };
  };

  U.prefersReducedMotion = function () {
    try {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (err) {
      return false;
    }
  };

  U.waUrl = function (text) {
    return "https://wa.me/" + PT.CONFIG.whatsappNumber + "?text=" + encodeURIComponent(text);
  };
})((window.PT = window.PT || {}));
