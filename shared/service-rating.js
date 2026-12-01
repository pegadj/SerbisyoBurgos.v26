/**
 * Service rating form (resident portal): 1-5 stars plus optional feedback for a completed service.
 *
 *   SBServiceRating.open({ kind: "request" | "appointment", relatedId, label, onSaved(rating) })
 *
 * It also pops up by itself: every resident page that loads this script asks the server (GET /resident/ratings/pending)
 * every few seconds whether a service was just marked Completed by staff and not rated yet, and opens the form.
 * "Not now" hides that service for the rest of the browser session; it comes back the next time the resident logs in,
 * for up to 14 days, until it is rated.
 *
 * Backend: POST /resident/ratings, GET /resident/ratings/pending. Needs residentApiFetch (resident-auth-guard.js) and API_BASE_URL (routes.js).
 */
(function (global) {
  "use strict";
  const doc = global.document;
  const LABELS = ["", "Very dissatisfied", "Dissatisfied", "Okay", "Satisfied", "Very satisfied"];
  let overlay = null, stars = [], current = null, chosen = 0;
  const DISMISS_KEY = "sbRatingDismissed";
  const POLL_MS = 15000;

  function injectStyles() {
    if (doc.getElementById("sbRatingStyles")) return;
    const st = doc.createElement("style");
    st.id = "sbRatingStyles";
    st.textContent = `
      .sbr-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.55); display: none; align-items: center; justify-content: center; z-index: 4000; padding: 1rem; }
      .sbr-overlay.show { display: flex; }
      .sbr-card { background: #fff; border-radius: 16px; padding: 1.5rem; width: min(94vw, 440px); box-shadow: 0 20px 50px rgba(0,0,0,.25); font-family: inherit; }
      .sbr-card h2 { font-size: 1.15rem; margin: 0 0 .25rem; color: #043d2e; }
      .sbr-sub { font-size: .85rem; color: #64748b; margin: 0 0 1rem; }
      .sbr-stars { display: flex; gap: .35rem; justify-content: center; margin: .4rem 0 .2rem; }
      .sbr-star { background: none; border: 0; padding: 0 .1rem; font-size: 2.4rem; line-height: 1; cursor: pointer; color: #cbd5e1; transition: transform .1s, color .1s; }
      .sbr-star.on { color: #f59e0b; }
      .sbr-star:hover { transform: scale(1.15); }
      .sbr-label { text-align: center; min-height: 1.3rem; font-weight: 600; font-size: .9rem; color: #475569; margin-bottom: .8rem; }
      .sbr-card label.sbr-l { display: block; font-size: .8rem; font-weight: 600; color: #334155; margin-bottom: .3rem; }
      .sbr-card textarea { width: 100%; box-sizing: border-box; min-height: 88px; resize: vertical; padding: .65rem .8rem; border: 1px solid #e2e8f0; border-radius: 10px; font: inherit; font-size: .9rem; }
      .sbr-count { text-align: right; font-size: .72rem; color: #94a3b8; margin-top: .2rem; }
      .sbr-msg { min-height: 1.2rem; font-size: .82rem; color: #b91c1c; margin: .4rem 0; }
      .sbr-actions { display: flex; justify-content: flex-end; gap: .6rem; }
      .sbr-btn { padding: .65rem 1.1rem; border-radius: 10px; border: 0; font: inherit; font-weight: 600; cursor: pointer; }
      .sbr-cancel { background: #f1f5f9; color: #334155; }
      .sbr-send { background: #16a34a; color: #fff; }
      .sbr-send:disabled { opacity: .5; cursor: not-allowed; }
    `;
    doc.head.appendChild(st);
  }

  function build() {
    if (overlay) return;
    injectStyles();
    overlay = doc.createElement("div");
    overlay.className = "sbr-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.innerHTML = `
      <div class="sbr-card">
        <h2>How was our service?</h2>
        <p class="sbr-sub" id="sbrService"></p>
        <div class="sbr-stars" id="sbrStars" role="radiogroup" aria-label="Rating"></div>
        <div class="sbr-label" id="sbrLabel">Tap a star to rate</div>
        <label class="sbr-l" for="sbrComment">Feedback <span style="font-weight:400;color:#94a3b8;">(optional)</span></label>
        <textarea id="sbrComment" maxlength="500" placeholder="Tell us what went well or what we can improve"></textarea>
        <div class="sbr-count"><span id="sbrCount">0</span>/500</div>
        <div class="sbr-msg" id="sbrMsg" role="alert"></div>
        <div class="sbr-actions">
          <button type="button" class="sbr-btn sbr-cancel" id="sbrCancel">Not now</button>
          <button type="button" class="sbr-btn sbr-send" id="sbrSend" disabled>Submit rating</button>
        </div>
      </div>`;
    doc.body.appendChild(overlay);
    const box = overlay.querySelector("#sbrStars");
    for (let i = 1; i <= 5; i += 1) {
      const b = doc.createElement("button");
      b.type = "button"; b.className = "sbr-star"; b.textContent = "\u2605";
      b.setAttribute("role", "radio"); b.setAttribute("aria-label", `${i} star${i > 1 ? "s" : ""}: ${LABELS[i]}`);
      b.addEventListener("click", () => setRating(i));
      b.addEventListener("mouseenter", () => paint(i));
      b.addEventListener("mouseleave", () => paint(chosen));
      box.appendChild(b); stars.push(b);
    }
    overlay.querySelector("#sbrCancel").addEventListener("click", dismiss);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) dismiss(); });
    doc.addEventListener("keydown", (e) => { if (e.key === "Escape" && overlay.classList.contains("show")) dismiss(); });
    overlay.querySelector("#sbrComment").addEventListener("input", (e) => { overlay.querySelector("#sbrCount").textContent = String(e.target.value.length); });
    overlay.querySelector("#sbrSend").addEventListener("click", submit);
  }

  function paint(n) {
    stars.forEach((b, i) => b.classList.toggle("on", i < n));
    overlay.querySelector("#sbrLabel").textContent = n ? LABELS[n] : "Tap a star to rate";
  }
  function setRating(n) {
    chosen = n; paint(n);
    overlay.querySelector("#sbrSend").disabled = false;
    overlay.querySelector("#sbrMsg").textContent = "";
  }
  function close() { if (overlay) overlay.classList.remove("show"); current = null; }

  // "Not now": remember it for this browser session so the pop-up does not nag on every page.
  function dismissedSet() {
    try { return new Set(JSON.parse(global.sessionStorage.getItem(DISMISS_KEY) || "[]")); } catch (_e) { return new Set(); }
  }
  function dismiss() {
    if (current && current.auto) {
      const set = dismissedSet(); set.add(`${current.kind}:${current.relatedId}`);
      try { global.sessionStorage.setItem(DISMISS_KEY, JSON.stringify([...set])); } catch (_e) { /* ignore */ }
    }
    close();
  }

  async function submit() {
    if (!current || !chosen) return;
    const send = overlay.querySelector("#sbrSend"), msg = overlay.querySelector("#sbrMsg");
    send.disabled = true; msg.textContent = ""; send.textContent = "Sending\u2026";
    try {
      const res = await global.residentApiFetch(`${global.API_BASE_URL}/resident/ratings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: current.kind, relatedId: current.relatedId, rating: chosen, comment: overlay.querySelector("#sbrComment").value })
      });
      let data = null;
      try { data = await res.json(); } catch (_e) { /* ignore */ }
      if (!res.ok || !data?.ok) throw new Error(data?.message || "Could not save your rating. Please try again.");
      const done = current.onSaved;
      close();
      if (typeof done === "function") done(data.rating);
    } catch (err) {
      msg.textContent = err.message || "Could not save your rating.";
      send.disabled = false;
    } finally {
      send.textContent = "Submit rating";
    }
  }

  function open(opts) {
    build();
    current = { kind: opts.kind, relatedId: opts.relatedId, onSaved: opts.onSaved, auto: Boolean(opts.auto) };
    chosen = 0; paint(0);
    overlay.querySelector("#sbrService").textContent = opts.label ? `Your experience with: ${opts.label}` : "Rate the service you received.";
    overlay.querySelector("#sbrComment").value = ""; overlay.querySelector("#sbrCount").textContent = "0";
    overlay.querySelector("#sbrMsg").textContent = ""; overlay.querySelector("#sbrSend").disabled = true;
    overlay.classList.add("show");
  }

  // ---- automatic pop-up when staff mark a service Completed ----
  function otherDialogOpen() {
    const list = doc.querySelectorAll(".modal-overlay.show, .modal-overlay.active, .modal-overlay.open, dialog[open]");
    for (const el of list) { if (el !== overlay && el.offsetParent !== null) return true; }
    return false;
  }
  let checking = false;
  async function checkPending() {
    if (checking || doc.hidden || (overlay && overlay.classList.contains("show")) || otherDialogOpen()) return;
    if (typeof global.residentApiFetch !== "function" || !global.API_BASE_URL) return;
    checking = true;
    try {
      const res = await global.residentApiFetch(`${global.API_BASE_URL}/resident/ratings/pending`);
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.ok || !Array.isArray(data.items)) return;
      const skip = dismissedSet();
      const next = data.items.find((x) => !skip.has(`${x.kind}:${x.relatedId}`));
      if (!next) return;
      open({
        kind: next.kind, relatedId: next.relatedId, label: next.label, auto: true,
        onSaved: () => {
          // look for another completed service waiting, and let the page refresh its own lists
          doc.dispatchEvent(new CustomEvent("sb:rating-saved", { detail: next }));
          setTimeout(checkPending, 600);
        }
      });
    } catch (_e) { /* never bother the resident with a background check */ }
    finally { checking = false; }
  }

  function startAutoPrompt() {
    if (global.__sbRatingPromptStarted) return;
    global.__sbRatingPromptStarted = true;
    setTimeout(checkPending, 2500);                  // soon after the page and the login guard are ready
    setInterval(checkPending, POLL_MS);              // staff mark it Completed -> the pop-up shows within seconds
    doc.addEventListener("visibilitychange", () => { if (!doc.hidden) setTimeout(checkPending, 500); });
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", startAutoPrompt);
  else startAutoPrompt();

  global.SBServiceRating = { open, checkPending };
})(window);
