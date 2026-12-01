/**
 * A dropdown that always opens BELOW its field.
 *
 * A normal <select> decides by itself whether its list opens up or down (it opens upward when it thinks there is
 * not enough room under it), and a page cannot change that. This turns one <select> into a button + list that always
 * opens downward and scrolls inside itself when it is long.
 *
 * The original <select> stays in the page (hidden), so every existing line of code that reads or sets
 * select.value / select.selectedIndex, replaces its <option>s, or listens for "change" keeps working unchanged.
 *
 * Usage:  SB_SELECT_BELOW.enhance(document.getElementById("mySelect"));
 */
(function (g) {
  "use strict";
  var doc = g.document;
  var STYLE_ID = "sb-select-below-style";

  function injectStyle() {
    if (doc.getElementById(STYLE_ID)) return;
    var css = [
      ".sbsb { position: relative; width: 100%; }",
      ".sbsb > select { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; pointer-events: none; margin: 0; }",
      ".sbsb-btn { display: block; width: 100%; text-align: left; cursor: pointer; position: relative; padding-right: 2.25rem; font: inherit; color: inherit; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; box-sizing: border-box; }",
      ".sbsb-btn.sbsb-placeholder { color: #64748b; }",
      ".sbsb-btn::after { content: ''; position: absolute; right: 14px; top: 50%; width: 7px; height: 7px; border-right: 2px solid #64748b; border-bottom: 2px solid #64748b; transform: translateY(-70%) rotate(45deg); transition: transform .15s; pointer-events: none; }",
      ".sbsb.sbsb-open .sbsb-btn::after { transform: translateY(-30%) rotate(-135deg); }",
      ".sbsb-btn:disabled { opacity: .6; cursor: not-allowed; }",
      ".sbsb-btn:focus-visible { outline: 2px solid #86efac; outline-offset: 1px; }",
      ".sbsb-list { position: absolute; left: 0; right: 0; top: calc(100% + 4px); z-index: 60; margin: 0; padding: 4px; list-style: none; background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; box-shadow: 0 12px 24px -6px rgba(15,23,42,.18); max-height: 240px; overflow-y: auto; }",
      ".sbsb-list[hidden] { display: none; }",
      ".sbsb-item { padding: .6rem .75rem; border-radius: 8px; font-size: .92rem; color: #0f172a; cursor: pointer; }",
      ".sbsb-item.sbsb-active { background: #f1f5f9; }",
      ".sbsb-item.sbsb-selected { background: #dcfce7; color: #166534; font-weight: 600; }",
      ".sbsb-item.sbsb-disabled { color: #94a3b8; cursor: not-allowed; }"
    ].join("\n");
    var el = doc.createElement("style");
    el.id = STYLE_ID;
    el.textContent = css;
    doc.head.appendChild(el);
  }

  function enhance(select) {
    if (!select || !select.parentNode) return null;
    if (select.__sbBelow) return select.__sbBelow;
    injectStyle();

    var wrap = doc.createElement("div");
    wrap.className = "sbsb";
    select.parentNode.insertBefore(wrap, select);
    wrap.appendChild(select);
    select.tabIndex = -1;
    select.setAttribute("aria-hidden", "true");

    var btn = doc.createElement("button");
    btn.type = "button";
    // Same look as the field it replaces (the page's own input styling, size and spacing).
    btn.className = ((select.className || "") + " sbsb-btn").trim();
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    var list = doc.createElement("ul");
    list.className = "sbsb-list";
    list.setAttribute("role", "listbox");
    list.hidden = true;
    wrap.insertBefore(btn, select);
    wrap.appendChild(list);

    var items = [];      // { li, option }
    var active = -1;

    function placeholderText() {
      for (var i = 0; i < select.options.length; i++) {
        if (select.options[i].value === "") return select.options[i].textContent;
      }
      return "Select…";
    }

    function refresh() {
      var opt = select.options[select.selectedIndex];
      var hasValue = !!(opt && opt.value !== "");
      btn.textContent = hasValue ? opt.textContent : placeholderText();
      btn.classList.toggle("sbsb-placeholder", !hasValue);
      btn.disabled = !!select.disabled;
      list.textContent = "";
      items = [];
      for (var i = 0; i < select.options.length; i++) {
        var o = select.options[i];
        if (o.value === "") continue;   // the "Select…" prompt is shown in the button, not in the list
        var li = doc.createElement("li");
        li.className = "sbsb-item" + (o.disabled ? " sbsb-disabled" : "") + (o.selected ? " sbsb-selected" : "");
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", o.selected ? "true" : "false");
        li.textContent = o.textContent;
        li.__option = o;
        list.appendChild(li);
        items.push(li);
      }
    }

    function setActive(index, scroll) {
      if (active >= 0 && items[active]) items[active].classList.remove("sbsb-active");
      active = index;
      if (active >= 0 && items[active]) {
        items[active].classList.add("sbsb-active");
        if (scroll && items[active].scrollIntoView) items[active].scrollIntoView({ block: "nearest" });
      }
    }

    function isOpen() { return !list.hidden; }

    function open() {
      if (select.disabled || isOpen() || !items.length) return;
      list.hidden = false;
      wrap.classList.add("sbsb-open");
      btn.setAttribute("aria-expanded", "true");
      var sel = -1;
      for (var i = 0; i < items.length; i++) if (items[i].__option.selected) { sel = i; break; }
      setActive(sel, true);
      // If the field is near the bottom of a scrolling window, bring the whole list into view.
      try { list.scrollIntoView({ block: "nearest" }); } catch (_e) { /* old browser */ }
    }

    function close() {
      if (!isOpen()) return;
      list.hidden = true;
      wrap.classList.remove("sbsb-open");
      btn.setAttribute("aria-expanded", "false");
      setActive(-1, false);
    }

    function choose(li) {
      var o = li && li.__option;
      if (!o || o.disabled) return;
      var changed = select.value !== o.value;
      select.value = o.value;   // goes through the patched setter below, so the button text updates
      close();
      btn.focus();
      if (changed) select.dispatchEvent(new Event("change", { bubbles: true }));
    }

    function move(step) {
      if (!items.length) return;
      var i = active;
      for (var n = 0; n < items.length; n++) {
        i = (i + step + items.length) % items.length;
        if (!items[i].__option.disabled) { setActive(i, true); return; }
      }
    }

    btn.addEventListener("click", function () { if (isOpen()) close(); else open(); });
    btn.addEventListener("keydown", function (e) {
      var k = e.key;
      if (k === "ArrowDown" || k === "ArrowUp") {
        e.preventDefault();
        if (!isOpen()) open(); else move(k === "ArrowDown" ? 1 : -1);
      } else if (k === "Enter" || k === " ") {
        if (isOpen()) { e.preventDefault(); if (active >= 0) choose(items[active]); else close(); }
      } else if (k === "Escape") {
        if (isOpen()) { e.preventDefault(); e.stopPropagation(); close(); }
      } else if (k === "Tab") {
        close();
      } else if (k.length === 1 && /\S/.test(k)) {
        var from = active + 1, low = k.toLowerCase();
        for (var n = 0; n < items.length; n++) {
          var idx = (from + n) % items.length;
          if (!items[idx].__option.disabled && items[idx].textContent.toLowerCase().charAt(0) === low) {
            if (!isOpen()) open();
            setActive(idx, true);
            break;
          }
        }
      }
    });
    list.addEventListener("mousedown", function (e) { e.preventDefault(); });   // keep focus on the button
    list.addEventListener("click", function (e) {
      var li = e.target.closest ? e.target.closest(".sbsb-item") : null;
      if (li) choose(li);
    });
    list.addEventListener("mousemove", function (e) {
      var li = e.target.closest ? e.target.closest(".sbsb-item") : null;
      var idx = li ? items.indexOf(li) : -1;
      if (idx >= 0 && idx !== active && !li.__option.disabled) setActive(idx, false);
    });
    doc.addEventListener("mousedown", function (e) { if (!wrap.contains(e.target)) close(); });
    doc.addEventListener("focusin", function (e) { if (!wrap.contains(e.target)) close(); });

    // Code elsewhere sets select.value / select.selectedIndex directly: keep the button in step with it.
    var valueDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
    var indexDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "selectedIndex");
    Object.defineProperty(select, "value", {
      configurable: true,
      get: function () { return valueDesc.get.call(this); },
      set: function (v) { valueDesc.set.call(this, v); refresh(); }
    });
    Object.defineProperty(select, "selectedIndex", {
      configurable: true,
      get: function () { return indexDesc.get.call(this); },
      set: function (v) { indexDesc.set.call(this, v); refresh(); }
    });
    // ...and when its <option>s are replaced or it is enabled/disabled.
    new MutationObserver(refresh).observe(select, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });
    select.addEventListener("change", refresh);
    // A form reset puts the select back to its first option.
    if (select.form) select.form.addEventListener("reset", function () { setTimeout(refresh, 0); });

    refresh();
    var api = { refresh: refresh, open: open, close: close };
    select.__sbBelow = api;
    return api;
  }

  g.SB_SELECT_BELOW = { enhance: enhance };
})(window);
