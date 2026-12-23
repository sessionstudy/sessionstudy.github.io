// Accessibility, one tap away on every screen: the same button opens one
// short sheet, like the app's AccessibilityQuickSheet. Everything starts off,
// and the button only turns teal once something is on. Every switch works on
// the whole app at once, so nothing has to be found in Settings first.
import * as D from "./data.js";

const KEYS = {
  // its own key, off until someone turns it on: Read to me keeps "session.easyReading" for the page being read
  easy: "session.easyEverywhere",
  calm: "session.pref.calm",
  haptics: "session.pref.haptics",
  feel: "session.pref.feel",
};
const DEFAULTS = { easy: false, calm: false, haptics: true, feel: false };
const get = (k) => !!D.store.get(KEYS[k], DEFAULTS[k]);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const tap = () => { if (get("haptics")) navigator.vibrate?.(12); };

// SF Symbols' "accessibility": the person inside a circle, like the app's button
const ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.6"/><circle cx="12" cy="6.9" r="1.55" class="f"/><path d="M7.2 9.6c1.6.5 3.2.75 4.8.75s3.2-.25 4.8-.75M12 10.4v3.5M12 13.9l-2.3 4.3M12 13.9l2.3 4.3"/></svg>`;
const TILE = {
  easy: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.8 18.5 7.6 5.5l4.8 13M4.6 14h6M14.6 11.6a2.9 2.9 0 0 1 5.6 1v5.9m0-3.4c-3.2-.5-5.6.3-5.6 2 0 1 .8 1.6 1.9 1.6 1.8 0 3.7-1.3 3.7-3.6"/></svg>`,
  read: `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M4 9.4h3.3L12 5.6v12.8l-4.7-3.8H4z"/><path d="M15.4 9a4.2 4.2 0 0 1 0 6M18 6.4a7.8 7.8 0 0 1 0 11.2"/></svg>`,
  feel: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 12.6V5.9a1.5 1.5 0 0 1 3 0v5M11.6 10.9V4.6a1.5 1.5 0 0 1 3 0v6.3M14.6 11V6.4a1.5 1.5 0 0 1 3 0v7.2c0 4-2.6 6.9-6.3 6.9-2.4 0-4-1-5.4-3l-2.5-3.5a1.5 1.5 0 0 1 2.3-1.9l1.7 1.9"/></svg>`,
  calm: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12c2.4-3 4.4-3 6.3 0s3.9 3 6.4 0 4.4-3 6.3 0"/></svg>`,
  haptics: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="3.5" width="8" height="17" rx="2.2"/><path d="M4.6 9v6M19.4 9v6M2 10.6v2.8M22 10.6v2.8"/></svg>`,
};

/** The button. "round" sits in a tab's header, "bar" in a page's top bar,
 *  "glass" over a full-screen experience. */
const turnedOn = () => [["easy", "Easy reading"], ["feel", "Feel the page"], ["calm", "Calm motion"]].filter(([k]) => get(k)).map(([, name]) => name);
export const a11yButton = (kind = "round") => {
  const on = turnedOn();
  return `<button class="a11y-btn ${kind}" type="button" data-a11y aria-label="Accessibility. ${on.length ? `On: ${on.join(", ")}` : "All off"}" title="Accessibility">${ICON}</button>`;
};

/** What the switches change on the page itself. */
export function applyA11y() {
  document.body.classList.toggle("easy", get("easy"));
  document.body.classList.toggle("calm", get("calm"));
  document.body.dataset.feel = get("feel") ? "on" : "off";
  document.body.classList.toggle("a11y-on", turnedOn().length > 0);
}

/** the latest note with something in it, for Read to me */
function latestNote() {
  const stamp = (n) => n.updatedAt || `${n.updated || n.created || ""}T00:00:00`;
  return D.library.all()
    .filter((n) => (n.text || "").trim())
    .sort((a, b) => stamp(b).localeCompare(stamp(a)))[0] || null;
}
const noteTitle = (n) => (n.title || "").trim() || (n.text || "").trim().split("\n")[0].replace(/^(☐|☑|•)\s*/, "");

// The intro (The First Two Minutes) is open while the tabs are hidden: there
// the page is already in front of you.
const inIntro = () => document.getElementById("tabs")?.hidden !== false;

let sheet = null;
let lastFocus = null;

export function openA11y() {
  closeA11y(true);
  lastFocus = document.activeElement;
  sheet = document.createElement("div");
  sheet.className = "sheet-backdrop a11y-backdrop";
  sheet.innerHTML = `<div class="sheet a11y-sheet" role="dialog" aria-modal="true" aria-labelledby="a11y-title"></div>`;
  document.body.append(sheet);
  draw();
  sheet.querySelector(".a11y-done").focus();
}

function closeA11y(instant = false) {
  if (!sheet) return;
  const s = sheet;
  sheet = null;
  if (instant || get("calm")) s.remove();
  else { s.classList.add("out"); setTimeout(() => s.remove(), 220); }
  lastFocus?.focus?.();
}

function draw() {
  const note = latestNote();
  const listen = note
    ? `Hear “${esc(noteTitle(note))}” out loud, the line being read lit up.`
    : "Hear how it works, out loud. Your own notes get a speaker button too.";
  const row = (key, tile, title, text) => `
    <label class="a11y-row">
      <span class="a11y-tile ${tile}">${TILE[key]}</span>
      <span class="a11y-text"><b>${title}</b><small>${text}</small></span>
      <input type="checkbox" role="switch" data-a11y-key="${key}" ${get(key) ? "checked" : ""}><i></i>
    </label>`;
  sheet.querySelector(".a11y-sheet").innerHTML = `
    <header class="a11y-head">
      <span class="a11y-hero" aria-hidden="true">${ICON}</span>
      <div><h2 id="a11y-title">Made for every student</h2><p>Changes work right away, on every screen.</p></div>
      <button class="a11y-done" type="button" data-a11y-act="done">Done</button>
    </header>

    <p class="a11y-caps">Reading</p>
    <div class="a11y-group">
      ${row("easy", "orange", "Easy reading", "Bigger letters on every screen, for when the usual size is hard to read.")}
      <button class="a11y-row link" type="button" data-a11y-act="read">
        <span class="a11y-tile blue">${TILE.read}</span>
        <span class="a11y-text"><b>Read to me</b><small>${listen}</small></span>
        <svg class="a11y-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
      </button>
      ${row("feel", "teal", "Feel the page", "Can’t see the page well? Touch it and hear the line under your finger.")}
      ${get("feel") && !inIntro() ? `<button class="a11y-try" type="button" data-a11y-act="try">Try it on a page</button>` : ""}
    </div>

    <p class="a11y-caps">Movement and touch</p>
    <div class="a11y-group">
      ${row("calm", "green", "Calm motion", "Glows, pulses and slides hold still.")}
      ${navigator.vibrate ? row("haptics", "pink", "Haptics", "Gentle taps when you press, tick or finish something.") : ""}
    </div>

    <p class="a11y-caps">Always on</p>
    <ul class="a11y-points">
      <li>Text follows your device’s text size. Bigger still: zoom in, or turn on Easy reading.</li>
      <li>Every button has a label for screen readers.</li>
      <li>Answer by writing, typing or saying it.</li>
      <li>All of it stays in this browser, on this device.</li>
    </ul>`;
}

// one listener for every accessibility button, anywhere; it goes first, so the
// card or page the button sits on doesn't also react
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-a11y]");
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();
  tap();
  openA11y();
}, true);

document.addEventListener("click", async (e) => {
  if (!sheet) return;
  if (e.target === sheet) { closeA11y(); return; }
  const act = e.target.closest("[data-a11y-act]")?.dataset.a11yAct;
  if (!act) return;
  tap();
  if (act === "done") closeA11y();
  if (act === "read") {
    closeA11y(true);
    const notes = await import("./notes.js");
    const note = latestNote();
    if (note) notes.readNote(note.id);
    else notes.openReadToMe("Read to me", [
      "Every page in SESSION can be read out loud.",
      "The line being read lights up, so you can follow along.",
      "Tap any line to start from there.",
      "Easy reading makes the letters bigger and the lines further apart.",
    ]);
  }
  if (act === "try") {
    closeA11y(true);
    document.dispatchEvent(new CustomEvent("a11y-try-feel"));
  }
});

document.addEventListener("change", (e) => {
  const key = sheet && e.target.dataset?.a11yKey;
  if (!key) return;
  D.store.set(KEYS[key], e.target.checked);
  applyA11y();
  tap();
  // an open Settings page shows the same switches
  const mirror = key === "easy" ? "[data-easy]" : `[data-pref="${key}"]`;
  document.querySelectorAll(`.settings-page ${mirror}`).forEach((input) => { input.checked = e.target.checked; });
  // Feel the page shows or hides its "Try it" button
  if (key === "feel") {
    draw();
    sheet.querySelector(`[data-a11y-key="feel"]`)?.focus();
  }
});

document.addEventListener("keydown", (e) => {
  if (sheet && e.key === "Escape") { e.stopPropagation(); closeA11y(); }
}, true);
