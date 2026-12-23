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

export function openPage({ title = "", back = "Back", cover = false, sheet = false, large = false, className = "", action = null, render }) {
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
    : `<header class="ap-bar">${sheet
        ? `<button class="ap-back text" type="button" data-page-back>${esc(back)}</button>`
        : `<button class="ap-back" type="button" data-page-back aria-label="Back to ${esc(back)}">${BACK_CHEVRON}</button>`}
         <h1 class="ap-title" ${large ? 'aria-hidden="true"' : ""}>${esc(title)}</h1><span class="ap-right">${actionButton}${a11yButton("nav")}</span></header><div class="ap-body"></div>`);
  document.body.append(page);
  document.body.classList.add("has-page");
  const entry = { page, onClose: null, under: null };
  stack.push(entry);
  page.querySelector("[data-page-back]")?.addEventListener("click", () => closePage(page));
  page.querySelector("[data-page-action]")?.addEventListener("click", () => action?.run(api));
  const body = page.querySelector(".ap-body");
  // the large title sits on top of the page's own content
  const paint = () => {
    render(body, api);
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
  if (pushed) swipeBack(entry);
  // slide in: a forced layout starts the transition without waiting for a frame (frames pause in the background)
  void page.offsetWidth;
  page.classList.add("in");
  return api;
}

// what a pushed page slides over: the page below it, or the tab that's showing
function underneath(entry) {
  const i = stack.indexOf(entry);
  return i > 0 ? stack[i - 1].page : document.querySelector("#tabs .tab-view:not([hidden])");
}

// iOS's interactive pop: drag from the left edge, and the page follows the
// finger; let go past a third (or with a flick) and it closes
function swipeBack(entry) {
  const { page } = entry;
  const edge = document.createElement("div");
  edge.className = "ap-edge";
  edge.setAttribute("aria-hidden", "true");
  page.append(edge);
  let drag = null;
  edge.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, t: performance.now(), dx: 0, id: e.pointerId };
    try { edge.setPointerCapture(e.pointerId); } catch { /* fine */ }
    page.classList.add("dragging");
    entry.under?.classList.add("dragging");
  });
  edge.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.dx = Math.max(0, e.clientX - drag.x);
    const w = page.clientWidth || innerWidth;
    page.style.transform = `translateX(${drag.dx}px)`;
    if (entry.under) {
      const f = Math.min(1, drag.dx / w);
      entry.under.style.transform = `translateX(${-28 * (1 - f)}%)`;
      entry.under.style.filter = `brightness(${0.72 + 0.28 * f})`;
    }
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { dx, t } = drag;
    drag = null;
    const w = page.clientWidth || innerWidth;
    const fast = dx / Math.max(1, performance.now() - t) > 0.6;
    page.classList.remove("dragging");
    entry.under?.classList.remove("dragging");
    if (dx > w * 0.35 || (fast && dx > 30)) {
      page.style.transform = "translateX(100%)";
      if (entry.under) { entry.under.style.transform = ""; entry.under.style.filter = ""; }
      setTimeout(() => closePage(page), calm() ? 0 : 280);
    } else {
      page.style.transform = "";
      if (entry.under) { entry.under.style.transform = ""; entry.under.style.filter = ""; }
    }
  };
  edge.addEventListener("pointerup", end);
  edge.addEventListener("pointercancel", end);
}

export function closePage(page) {
  const index = page ? stack.findIndex((e) => e.page === page) : stack.length - 1;
  if (index < 0) return;
  const [entry] = stack.splice(index, 1);
  stopVoice();
  listener.cancel();
  entry.onClose?.();
  entry.page.classList.remove("in");
  entry.page.classList.add("out");
  // what was under it comes forward again
  if (entry.under) { entry.under.classList.remove("behind"); entry.under.style.transform = ""; entry.under.style.filter = ""; }
  setTimeout(() => entry.page.remove(), calm() ? 0 : 380);
  if (!stack.length) document.body.classList.remove("has-page");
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
    entry.page.remove();
  }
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
