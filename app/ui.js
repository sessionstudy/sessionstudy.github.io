// Shared pieces for the screens that open over the tabs, like the app's
// pushed views and full-screen covers: a page stack, the word voice and
// spoken answers. No imports from the screens themselves, so nothing loops.
import * as D from "./data.js";
import { a11yButton } from "./a11y.js";

export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || D.store.get("session.pref.calm", false);
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const plural = (n, word, many) => `${n} ${n === 1 ? word : many || `${word}s`}`;
export const capFirst = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const haptic = (ms = 12) => { if (D.store.get("session.pref.haptics", true)) navigator.vibrate?.(ms); };

// the app's highlighter: mint, amber, rose
export const HIGHLIGHT = ["#6bedb3", "#ffcc4d", "#ff8fc7"];
export const highlight = (i) => HIGHLIGHT[((i % 3) + 3) % 3];

// ---------- the app's BackgroundView light field: two thin beams, sparkles, two specular stars ----------
export const LIGHT_FIELD = `<div class="light-field" aria-hidden="true"><i class="lf-beam a"></i><i class="lf-beam b"></i>
  <i class="lf-spark" style="left:17%;top:16%;--s:13px;--i:.40;--o:.48;transform:scale(.82)"><i></i></i>
  <i class="lf-spark" style="left:82%;top:31%;--s:8px;--i:.30;--o:1;transform:scale(1.08)"><i></i></i>
  <i class="lf-spark" style="left:29%;top:72%;--s:10px;--i:.25;--o:.72"><i></i></i>
  <i class="lf-dot" style="left:72%;top:12%;--s:2.2px;--c:rgba(255,255,255,.36);--g:4px;--gc:rgba(204,209,250,.6)"></i>
  <i class="lf-dot" style="left:90%;top:68%;--s:2.5px;--c:rgba(181,156,227,.38);--g:5px;--gc:rgba(143,103,199,.55)"></i></div>`;
(function addFieldToTabs() {
  const mood = document.querySelector(".mood");
  if (mood && !mood.querySelector(".light-field")) mood.insertAdjacentHTML("beforeend", LIGHT_FIELD);
})();

/** An iPad (it calls itself a Mac, but a Mac has no touch screen). */
export const isPad = () => /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// ---------- the page stack ----------
// open({ title, back, cover, render(body, page) }) — a cover has no back button
// (like a full-screen cover), a page has "‹ Back" (like a pushed view).
const stack = [];
let afterClose = () => {};
export function onPagesClosed(fn) { afterClose = fn; }

// The navigation bar of iOS 26: a round glass back button with just the
// chevron, the title in the middle, and the buttons on the right sharing one
// glass capsule (the page's own action first, then accessibility). With
// `large`, the title starts big above the content and moves into the bar
// once the page scrolls, like .navigationBarTitleDisplayMode(.large).
const BACK_CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4.5 7.5 12l7.5 7.5"/></svg>';

export function openPage({ title = "", back = "Back", cover = false, sheet = false, large = false, className = "", action = null, actionLast = false, a11y = true, stays = false, render }) {
  const page = document.createElement("section");
  // a sheet (.sheet in the app) slides up over the tab bar, with its Cancel in glass
  page.className = `app-page ${cover ? "cover" : ""} ${sheet ? "as-sheet" : ""} ${large ? "large" : ""} ${className}`;
  page.setAttribute("role", "dialog");
  page.setAttribute("aria-modal", "true");
  page.setAttribute("aria-label", title || "Session");
  const actionButton = action
    ? `<button class="ap-action ${action.icon ? "icon" : ""}" type="button" data-page-action ${action.icon ? `aria-label="${esc(action.label)}"` : ""}>${action.icon || esc(action.label)}</button>`
    : "";
  page.innerHTML = LIGHT_FIELD + (cover
    ? `<div class="ap-body"></div>`
    : `<header class="ap-bar">${back === null ? "<span></span>" : sheet
        ? `<button class="ap-back text" type="button" data-page-back>${esc(back)}</button>`
        : `<button class="ap-back" type="button" data-page-back aria-label="Back to ${esc(back)}">${BACK_CHEVRON}</button>`}
         <h1 class="ap-title" ${large ? 'aria-hidden="true"' : ""}>${esc(title)}</h1><span class="ap-right">${!a11y ? actionButton : actionLast ? a11yButton("nav") + actionButton : actionButton + a11yButton("nav")}</span></header><div class="ap-body"></div>`);
  // on an iPad a sheet is a card in the middle: the page behind it dims, and a tap there closes it
  let dim = null;
  if (sheet) {
    dim = document.createElement("div");
    dim.className = "sheet-dim";
    dim.setAttribute("aria-hidden", "true");
    if (!stays) dim.addEventListener("click", () => closePage(page));
    document.body.append(dim);
  }
  document.body.append(page);
  document.body.classList.add("has-page");
  const entry = { page, dim, stays, onClose: null, under: null };
  stack.push(entry);
  stepIn();
  page.querySelector("[data-page-back]")?.addEventListener("click", () => closePage(page));
  page.querySelector("[data-page-action]")?.addEventListener("click", () => action?.run(api));
  const body = page.querySelector(".ap-body");
  // the large title sits on top of the page's own content
  const paint = () => {
    render(body, api);
    body.querySelectorAll("[data-cols]").forEach(cardColumns);
    if (large && !body.querySelector(".ap-large")) {
      const h = document.createElement("h2");
      h.className = "ap-large";
      h.tabIndex = -1;
      h.textContent = title;
      (body.querySelector(".ap-wrap") || body).prepend(h);
    }
  };
  if (large) body.addEventListener("scroll", () => page.classList.toggle("scrolled", body.scrollTop > 34), { passive: true });
  const api = {
    body,
    page,
    rerender: () => paint(),
    close: () => closePage(page),
    set onClose(fn) { entry.onClose = fn; },
    setActionEnabled(on) { const b = page.querySelector("[data-page-action]"); if (b) b.disabled = !on; },
  };
  paint();
  // a pushed page: what's under it moves back a little, and the left edge swipes it away
  const pushed = !cover && !sheet;
  entry.under = pushed ? underneath(entry) : null;
  entry.under?.classList.add("behind");
  if (pushed || (sheet && !stays)) swipeBack(entry, sheet);
  // slide in: a forced layout starts the transition without waiting for a frame (frames pause in the background)
  void page.offsetWidth;
  // .searchable in the app: the search field waits just above the page, pull down for it
  const search = pushed && body.querySelector(".ios-search");
  if (search) body.scrollTop = search.offsetTop + search.offsetHeight + 6;
  page.classList.add("in");
  dim?.classList.add("in");
  return api;
}

// ---------- a wide screen ----------
// An iPad is mostly held sideways: there a page's cards stand in two columns
// (CardColumns in the app's PageLayout.swift). A card says which one with
// data-col="l" or "r"; the rest keep the full width. Narrower, everything goes
// back to one column, in the order it was written.
const roomForTwo = matchMedia("(min-width: 960px)");
/** a card's HTML, marked with the column it stands in */
export const inColumn = (side, html) => html.replace(/^\s*<\w+/, (tag) => `${tag} data-col="${side}"`);
export function cardColumns(host) {
  for (const group of host.querySelectorAll(":scope > .card-cols")) {
    group.replaceWith(...[...group.querySelectorAll(":scope > div > [data-col]")].sort((a, b) => a.dataset.at - b.dataset.at));
  }
  if (!roomForTwo.matches) return;
  const cards = [...host.children].filter((el) => el.dataset.col);
  if (!cards.length) return;
  const group = document.createElement("div");
  const left = document.createElement("div"), right = document.createElement("div");
  group.className = "card-cols";
  group.append(left, right);
  cards[0].before(group);
  cards.forEach((card, i) => { card.dataset.at = i; (card.dataset.col === "l" ? left : right).append(card); });
}
roomForTwo.addEventListener("change", () => document.querySelectorAll("[data-cols]").forEach(cardColumns));

// what a pushed page slides over: the page below it, or the tab that's showing
function underneath(entry) {
  const i = stack.indexOf(entry);
  return i > 0 ? stack[i - 1].page : document.querySelector("#tabs .tab-view:not([hidden])");
}

// iOS's interactive pop: swipe to the right anywhere on the page, or drag from
// its left edge, and the page follows the finger; let go past a third, or with
// a flick, and it closes. A sheet also goes when its bar is pulled down.
function swipeBack(entry, sheet) {
  const { page } = entry;
  const edge = document.createElement("div");
  edge.className = "ap-edge";
  edge.setAttribute("aria-hidden", "true");
  page.append(edge);
  page.classList.add("slides");
  let drag = null;
  const place = (at) => {
    if (drag.down) { page.style.transform = `translateY(${at}px)`; return; }
    page.style.transform = `translateX(${at}px)`;
    if (entry.under) entry.under.style.transform = `translateX(${-28 * (1 - Math.min(1, at / (page.clientWidth || innerWidth)))}%)`;
  };
  const begin = (down) => {
    drag.on = true;
    drag.down = down;
    // the page keeps the finger, also when what's under it is redrawn
    try { page.setPointerCapture(drag.id); } catch { /* fine */ }
    page.classList.add("dragging");
    entry.under?.classList.add("dragging");
  };
  page.addEventListener("pointerdown", (e) => {
    // a new touch takes over from one whose end never got here (its button was redrawn)
    if (!e.isPrimary || e.button || drag?.on) return;
    drag = null;
    const bar = sheet && e.target.closest(".ap-bar") && !e.target.closest("button");
    const atEdge = e.target === edge;
    // on an iPad a sheet is a card in the middle: there's no page to swipe it off
    if (sheet && !bar && innerWidth >= 768) return;
    if (!atEdge && !bar && (e.pointerType === "mouse" || ownsSwipe(e.target, page))) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: 0, v: 0, t: e.timeStamp, on: false, down: false, bar };
    if (atEdge || bar) { try { e.target.setPointerCapture(e.pointerId); } catch { /* fine */ } }
  });
  page.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (drag.bar && dy >= 10 && dy > Math.abs(dx)) { drag.y += 10; begin(true); }
      // scrolling, or a swipe the other way
      else if (dx < 10 || Math.abs(dy) > dx * 0.8 || (sheet && innerWidth >= 768)) { drag = null; return; }
      else { drag.x += 10; begin(false); }
    }
    const at = Math.max(0, drag.down ? e.clientY - drag.y : e.clientX - drag.x);
    const ms = Math.max(1, e.timeStamp - drag.t);
    drag.v = 0.6 * ((at - drag.at) / ms) + 0.4 * drag.v;
    drag.t = e.timeStamp;
    drag.at = at;
    place(at);
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { on, at, v, down } = drag;
    const paused = e.timeStamp - drag.t > 90;
    drag = null;
    if (!on) return;
    page.classList.remove("dragging");
    entry.under?.classList.remove("dragging");
    // the lift that ends the swipe doesn't press what's under the finger
    const swallow = (c) => { c.stopPropagation(); c.preventDefault(); };
    page.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => page.removeEventListener("click", swallow, true), 350);
    const size = down ? page.clientHeight : page.clientWidth;
    const goes = e.type !== "pointercancel" && (at > size * 0.35 || (!paused && v > 0.45 && at > 24));
    if (entry.under) entry.under.style.transform = "";
    page.style.transform = goes && sheet && !down ? "translateX(100%)" : "";
    if (goes) closePage(page);
  };
  page.addEventListener("pointerup", end);
  page.addEventListener("pointercancel", end);
}

// a slider, a row of chips, a drawing: things that use a sideways drag themselves
function ownsSwipe(target, page) {
  if (target.closest("input[type=range], canvas, .swiped, [data-noswipe]")) return true;
  if (target === document.activeElement && target.matches("input, textarea, select")) return true;
  for (let el = target; el && el !== page; el = el.parentElement) {
    const style = getComputedStyle(el);
    if (style.touchAction === "none") return true;
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(style.overflowX)) return true;
  }
  return false;
}

// In a browser tab the browser has a swipe from the edge of its own, and it
// goes back in the tab's history. Each open page is one step there, so that
// swipe (and a back button) closes the page instead of leaving SESSION.
const inTab = !(matchMedia("(display-mode: standalone)").matches || navigator.standalone);
const steps = () => history.state?.session || 0;
let stepping = false;
function stepIn() { if (inTab) history.pushState({ session: stack.length }, ""); }
function stepOut() {
  if (!inTab || stepping || steps() <= stack.length) return;
  stepping = true;
  history.go(stack.length - steps());
}
if (inTab) {
  if (steps()) history.replaceState(null, "");
  addEventListener("popstate", (e) => {
    if (stepping) {
      // our own step back; pages may have opened or closed since
      stepping = false;
      if (steps() < stack.length) stepIn(); else stepOut();
      return;
    }
    while (stack.length > steps()) {
      const top = stack[stack.length - 1];
      if (top.stays) { stepIn(); return; }
      closePage(top.page, Boolean(e.hasUAVisualTransition));
    }
  });
}

export function closePage(page, still = false) {
  const index = page ? stack.findIndex((e) => e.page === page) : stack.length - 1;
  if (index < 0) return;
  const [entry] = stack.splice(index, 1);
  stopVoice();
  listener.cancel();
  entry.onClose?.();
  entry.page.classList.remove("in");
  entry.page.classList.add("out");
  entry.dim?.classList.remove("in");
  // what was under it comes forward again
  if (entry.under) {
    if (still) entry.under.classList.add("dragging");
    entry.under.classList.remove("behind");
    entry.under.style.transform = "";
    if (still) { void entry.under.offsetWidth; entry.under.classList.remove("dragging"); }
  }
  if (still) entry.page.remove();
  setTimeout(() => { entry.page.remove(); entry.dim?.remove(); }, calm() ? 0 : 380);
  if (!stack.length) document.body.classList.remove("has-page");
  stepOut();
  // the page underneath shows the newest numbers
  const below = stack[stack.length - 1];
  below?.page.dispatchEvent(new CustomEvent("page-refresh"));
  if (!stack.length) afterClose();
}

export const pagesOpen = () => stack.length > 0;

// closes every page at once (for example before The First Two Minutes starts)
export function closeAllPages() {
  while (stack.length) {
    const entry = stack.pop();
    entry.onClose?.();
    entry.under?.classList.remove("behind");
    if (entry.under) entry.under.style.transform = "";
    entry.page.remove();
    entry.dim?.remove();
  }
  stepOut();
  stopVoice();
  listener.cancel();
  document.body.classList.remove("has-page");
}

// ---------- the word voice ----------
// A word said in its own language, a little slower, like the app's WordVoice.
const VOICE_LANG = { es: "es-ES", en: "en-US", de: "de-DE", fr: "fr-FR", hu: "hu-HU" };
export const voiceLanguage = (lang) => VOICE_LANG[lang || "en"] || lang || "en-US";
const canSpeak = "speechSynthesis" in window;

function pickVoice(tag) {
  if (!canSpeak) return null;
  const voices = speechSynthesis.getVoices();
  const lower = tag.toLowerCase();
  const base = lower.slice(0, 2);
  return voices.find((v) => v.lang.toLowerCase().replace("_", "-") === lower && v.localService)
    || voices.find((v) => v.lang.toLowerCase().replace("_", "-") === lower)
    || voices.find((v) => v.lang.toLowerCase().startsWith(base) && v.localService)
    || voices.find((v) => v.lang.toLowerCase().startsWith(base)) || null;
}
if (canSpeak) speechSynthesis.getVoices(); // Safari loads them lazily

export function sayWord(text, lang, { rate = 0.85, onEnd } = {}) {
  if (!canSpeak || !text) { onEnd?.(); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voiceLanguage(lang);
  const v = pickVoice(u.lang);
  if (v) u.voice = v;
  u.rate = rate;
  if (onEnd) u.onend = onEnd;
  speechSynthesis.speak(u);
}

// queued sentences (the study buddy talks in turns)
export function sayQueued(text, lang = "en", { rate = 0.97, onStart, onEnd } = {}) {
  if (!canSpeak || !text) { onEnd?.(); return; }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voiceLanguage(lang);
  const v = pickVoice(u.lang);
  if (v) u.voice = v;
  u.rate = rate;
  u.onstart = () => onStart?.();
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  speechSynthesis.speak(u);
}

export function stopVoice() { if (canSpeak) speechSynthesis.cancel(); }

export const hearButton = (text, lang, label = "Hear it") =>
  `<button class="hear-btn" type="button" data-hear="${esc(text)}" data-hear-lang="${esc(lang || "en")}" aria-label="Hear “${esc(text)}”">${SPEAKER}<span>${esc(label)}</span></button>`;
export const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-hear]");
  if (b) sayWord(b.dataset.hear, b.dataset.hearLang);
});

// ---------- spoken answers (Safari's on-device speech recognition) ----------
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = () => Boolean(Recognition);

export const listener = {
  rec: null,
  listening: false,
  // onResult(guesses[]) once the student stops; onUpdate(partial) while talking; onProblem(kind)
  start(lang, { onResult, onUpdate, onProblem, onState } = {}) {
    if (!Recognition) { onProblem?.("unavailable"); return; }
    this.cancel();
    stopVoice();
    const rec = new Recognition();
    rec.lang = voiceLanguage(lang);
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 3;
    let best = [];
    let settled = false;
    rec.onresult = (e) => {
      const last = e.results[e.results.length - 1];
      best = [...last].map((alt) => alt.transcript.trim()).filter(Boolean);
      onUpdate?.(best[0] || "");
      if (last.isFinal && !settled) { settled = true; finish(); }
    };
    const finish = () => {
      if (this.rec !== rec) return;
      this.listening = false;
      this.rec = null;
      onState?.(false);
      onResult?.(best);
    };
    rec.onerror = (e) => {
      if (this.rec !== rec) return;
      settled = true;
      this.listening = false;
      this.rec = null;
      onState?.(false);
      onProblem?.(e.error === "not-allowed" || e.error === "service-not-allowed" ? "notAllowed" : e.error === "no-speech" ? "unheard" : "failed");
    };
    rec.onend = () => { if (!settled) { settled = true; finish(); } };
    try {
      rec.start();
      this.rec = rec;
      this.listening = true;
      onState?.(true);
    } catch {
      onProblem?.("failed");
    }
  },
  stop() { try { this.rec?.stop(); } catch { /* already stopped */ } },
  cancel() {
    const rec = this.rec;
    this.rec = null;
    this.listening = false;
    try { rec?.abort(); } catch { /* fine */ }
  },
};

export const listenProblemText = (kind, other = "type") => ({
  notAllowed: `The microphone or speech recognition is off for this site. You can ${other} instead.`,
  unavailable: `Speech can’t be recognised here right now. You can ${other} instead.`,
  failed: `The microphone didn’t start. Try again, or ${other} instead.`,
  unheard: "I didn’t hear anything. Try again a little louder.",
})[kind] || "";

// ---------- a pop-up menu and an alert in iOS's glass ----------
// Menu { } in the app: opens over the button it belongs to, closes with a tap
// anywhere else. items: { label, icon, on, danger, checked }, { head } for a
// line of small text over a section, { line: true } between two sections
export function popMenu(anchor, items, { width = 252, align = "right" } = {}) {
  document.querySelector(".pop-wrap")?.remove();
  const wrap = document.createElement("div");
  wrap.className = "pop-wrap";
  wrap.innerHTML = `<div class="pop-menu" role="menu">${items.map((it, i) => it.line ? '<hr class="pop-line">' : it.head ? `<p class="pop-head">${esc(it.head)}</p>` : `<button type="button" role="${it.checked === undefined ? "menuitem" : "menuitemradio"}" ${it.checked === undefined ? "" : `aria-checked="${it.checked}"`} class="${it.danger ? "danger" : ""}" data-pop="${i}">${it.icon || ""}<span>${esc(it.label)}</span></button>`).join("")}</div>`;
  document.body.append(wrap);
  const box = wrap.firstElementChild;
  const r = anchor.getBoundingClientRect();
  const w = Math.min(width, innerWidth - 24);
  box.style.width = `${w}px`;
  const h = box.offsetHeight;
  const left = align === "center" ? r.left + r.width / 2 - w / 2 : align === "left" ? r.left : r.right - w;
  box.style.left = `${Math.max(12, Math.min(innerWidth - w - 12, left))}px`;
  // under the button where there's room, otherwise over it
  const below = r.bottom + 8 + h < innerHeight - 12;
  const top = below ? r.bottom + 6 : Math.max(12, r.top - h - 6);
  box.style.top = `${top}px`;
  box.style.maxHeight = `${innerHeight - top - 12}px`;
  box.style.transformOrigin = `${align === "center" ? "center" : align} ${below ? "top" : "bottom"}`;
  const close = () => { wrap.remove(); document.removeEventListener("keydown", key, true); anchor.focus?.({ preventScroll: true }); };
  const key = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
  document.addEventListener("keydown", key, true);
  wrap.addEventListener("click", (e) => {
    e.stopPropagation();
    const b = e.target.closest("[data-pop]");
    close();
    if (b) { haptic(); items[Number(b.dataset.pop)].on?.(); }
  });
  box.querySelector("button")?.focus({ preventScroll: true });
  return close;
}

// .alert and .confirmationDialog in the app. Resolves with the pressed
// button's index, or -1 when it's cancelled.
export function glassAlert({ title, message = "", buttons = [{ label: "OK" }] }) {
  return new Promise((done) => {
    const back = document.activeElement;
    const wrap = document.createElement("div");
    wrap.className = "alert-wrap";
    wrap.innerHTML = `<div class="alert-box" role="alertdialog" aria-modal="true" aria-labelledby="alert-t">
      <h2 id="alert-t">${esc(title)}</h2>${message ? `<p>${esc(message)}</p>` : ""}
      <div class="alert-btns ${buttons.length === 2 && buttons.every((b) => b.label.length < 13) ? "side" : ""}">${buttons.map((b, i) => `<button type="button" class="${b.danger ? "danger" : ""}" data-al="${i}">${esc(b.label)}</button>`).join("")}</div></div>`;
    document.body.append(wrap);
    const finish = (i) => { wrap.remove(); document.removeEventListener("keydown", key, true); back?.focus?.({ preventScroll: true }); done(i); };
    const cancel = buttons.findIndex((b) => b.cancel);
    const key = (e) => { if (e.key === "Escape") { e.stopPropagation(); finish(-1); } };
    document.addEventListener("keydown", key, true);
    wrap.addEventListener("click", (e) => {
      e.stopPropagation();
      const b = e.target.closest("[data-al]");
      if (b) { const i = Number(b.dataset.al); finish(i === cancel ? -1 : i); }
    });
    wrap.querySelector(`[data-al="${buttons.length - 1}"]`).focus({ preventScroll: true });
  });
}
// "Delete …?" with Cancel beside it; true when it's really meant
export const askFirst = async (title, message, label = "Delete") => (await glassAlert({ title, message, buttons: [{ label: "Cancel", cancel: true }, { label, danger: true }] })) === 1;

// .confirmationDialog in the app: a title and glass capsules at the bottom of
// the screen (or { label, danger }). A tap anywhere else cancels it (-1).
export function glassDialog({ title, message = "", buttons }) {
  return new Promise((done) => {
    const back = document.activeElement;
    const wrap = document.createElement("div");
    wrap.className = "alert-wrap dialog";
    wrap.innerHTML = `<div class="dlg-box" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t" tabindex="-1">${esc(title)}</h2>${message ? `<p>${esc(message)}</p>` : ""}
      <div class="dlg-btns">${buttons.map((b, i) => `<button type="button" class="${b.danger ? "danger" : ""}" data-al="${i}">${esc(b.label || b)}</button>`).join("")}</div></div>`;
    document.body.append(wrap);
    const finish = (i) => { wrap.remove(); document.removeEventListener("keydown", key, true); back?.focus?.({ preventScroll: true }); done(i); };
    const key = (e) => { if (e.key === "Escape") { e.stopPropagation(); finish(-1); } };
    document.addEventListener("keydown", key, true);
    wrap.addEventListener("click", (e) => {
      e.stopPropagation();
      const b = e.target.closest("[data-al]");
      if (b) finish(Number(b.dataset.al));
      else if (!e.target.closest(".dlg-box")) finish(-1);
    });
    wrap.querySelector("#dlg-t").focus({ preventScroll: true });
  });
}

// .swipeActions in the app: drag a row left for Delete, or all the way to delete
// at once. With a keyboard: the Delete key on the row.
export function swipeToDelete(root, selector, onDelete) {
  let drag = null;
  const OPEN = 88;
  const place = (row, x) => { row.style.setProperty("--sx", `${x}px`); row.classList.toggle("swiped", x < -4); };
  const closeOthers = (row) => root.querySelectorAll(`${selector}.swiped`).forEach((r) => { if (r !== row) place(r, 0); });
  root.addEventListener("pointerdown", (e) => {
    const row = e.target.closest(selector);
    closeOthers(row);
    if (!row || e.target.closest(".swipe-del")) return;
    if (!row.querySelector(".swipe-del")) row.insertAdjacentHTML("beforeend", '<button class="swipe-del" type="button">Delete</button>');
    drag = { row, id: e.pointerId, x: e.clientX, y: e.clientY, from: row.classList.contains("swiped") ? -OPEN : 0, on: false };
  });
  root.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.on) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      // to the right, a closed row has nothing to show: that swipe goes back a page
      if (dx > 0 && !drag.from) { drag = null; return; }
      drag.on = true;
      drag.row.classList.add("swiping");
      try { drag.row.setPointerCapture(e.pointerId); } catch { /* fine */ }
    }
    place(drag.row, Math.min(0, drag.from + dx));
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { row, on, x, from } = drag;
    drag = null;
    if (!on) return;
    row.classList.remove("swiping");
    const at = Math.min(0, from + e.clientX - x);
    // the tap that ends the drag doesn't open the row
    row.addEventListener("click", (c) => { if (!c.target.closest(".swipe-del")) { c.stopPropagation(); c.preventDefault(); } }, { capture: true, once: true });
    if (at < -row.offsetWidth * 0.6) { place(row, -row.offsetWidth); haptic(); setTimeout(() => onDelete(row), calm() ? 0 : 180); } else place(row, at < -OPEN / 2 ? -OPEN : 0);
  };
  root.addEventListener("pointerup", end);
  root.addEventListener("pointercancel", end);
  root.addEventListener("click", (e) => { const b = e.target.closest(".swipe-del"); if (b) { e.stopPropagation(); haptic(); onDelete(b.closest(selector)); } });
  root.addEventListener("keydown", (e) => { const row = e.target.closest?.(selector); if (row && (e.key === "Delete" || e.key === "Backspace")) onDelete(row); });
}
