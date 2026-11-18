/* Compatibility shims for old Chrome/Android builds that are no longer updated. */
(function () {
  "use strict";
  if (typeof Element === "undefined") return;

  var proto = Element.prototype;

  function toNode(item) {
    return typeof item === "string" ? document.createTextNode(item) : item;
  }

  if (!proto.append) {
    proto.append = function () {
      for (var i = 0; i < arguments.length; i++) {
        var node = toNode(arguments[i]);
        if (node) this.appendChild(node);
      }
    };
  }

  if (!proto.prepend) {
    proto.prepend = function () {
      var first = this.firstChild;
      for (var i = 0; i < arguments.length; i++) {
        var node = toNode(arguments[i]);
        if (node) this.insertBefore(node, first);
      }
    };
  }

  if (!proto.closest) {
    proto.closest = function (selector) {
      var el = this;
      while (el && el.nodeType === 1) {
        if ((el.matches || el.msMatchesSelector).call(el, selector)) return el;
        el = el.parentElement;
      }
      return null;
    };
  }
})();
