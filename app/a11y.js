// Accessibility, one tap away on every screen: the same button opens one
// short sheet, like the app's AccessibilityQuickSheet. Everything starts off,
// and the button only turns teal once something is on. Every switch works on
// the whole app at once, so nothing has to be found in Settings first.
import * as D from "./data.js";
import { openPage, SF } from "./ui.js";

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
const sf = (inner) => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
const PHONE = sf('<path class="f" fill-rule="evenodd" d="M8.700 1.900h6.600a2 2 0 0 1 2 2v16.200a2 2 0 0 1-2 2H8.700a2 2 0 0 1-2-2V3.900a2 2 0 0 1 2-2Zm.4 2c-.4 0-.6.2-.6.6v15c0 .4.2.6.6.6h5.800c.4 0 .6-.2.6-.6v-15c0-.4-.2-.6-.6-.6ZM10 18h4a.5.5 0 0 1 0 1h-4a.5.5 0 0 1 0-1Z"/><path opacity=".55" style="stroke-width:1.8" d="M4 9.300a5 5 0 0 0 0 5.400M20 9.300a5 5 0 0 1 0 5.400M1.200 7.400a8.500 8.500 0 0 0 0 9.200M22.800 7.400a8.500 8.500 0 0 1 0 9.200"/>');
const READER = sf('<path style="stroke-width:2.300" d="M7.500 6.200A8.800 8.800 0 1 1 12.700 20.400"/><circle class="f" cx="14.200" cy="7.300" r="1.600"/><path style="stroke-width:1.500" d="M10.300 10.200c2.600.7 5.200.7 7.800 0"/><path class="f" d="M12.700 10.200h3v2.800l1.200 4.200c.3 1-.9 1.400-1.300.5l-1.400-3.200-1.400 3.200c-.4.9-1.600.5-1.300-.5l1.200-4.200Z"/><circle class="f" cx="5.600" cy="16.400" r="5"/><path class="cut" d="M3.300 15.500h1.100l1.400-1.200v4.200l-1.400-1.200H3.300Z"/><path class="cut-line" d="M7 15.400a1.500 1.500 0 0 1 0 2M8.200 14.600a2.800 2.800 0 0 1 0 3.600"/>');
const MIC = sf('<rect class="f" x="8.300" y="1.700" width="7.400" height="13.300" rx="3.700"/><path style="stroke-width:2" d="M4.700 9.800v1.700a7.300 7.300 0 0 0 14.600 0V9.800M12 18.900v2.700M7.500 21.900h9"/>');
const LOCK = sf('<rect class="f" x="4.800" y="10.300" width="14.400" height="12.200" rx="2.200"/><path style="stroke-width:2.300" d="M7.800 10.500V6.700a4.200 4.200 0 0 1 8.400 0v3.800"/>');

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

let sheet = null;

/** The sheet, halfway up like the app's: `tries` is false over a full-screen experience, where the page is already open. */
export function openA11y(tries = true) {
  sheet?.close();
  const note = latestNote();
  const listen = note
    ? `Hear “${esc(noteTitle(note))}” out loud, the line being read lit up.`
    : "Hear how it works, out loud. Your own notes get a speaker button too.";
  const label = (color, icon, title, text) => `<span class="a11y-tile ${color}">${icon}</span><span class="a11y-text"><b>${title}</b><small>${text}</small></span>`;
  const row = (key, color, icon, title, text) => `<label class="a11y-row">${label(color, icon, title, text)}
      <span class="tog"><input type="checkbox" role="switch" data-a11y-key="${key}" ${get(key) ? "checked" : ""}><i></i></span></label>`;
  const point = (icon, text) => `<li>${icon}<span>${text}</span></li>`;
  sheet = openPage({
    title: "Accessibility", className: "a11y-page", back: null, sheet: true, detents: true, a11y: false,
    action: { label: "Done", run: (api) => api.close() },
    render(body) {
      body.innerHTML = `<div class="ap-wrap">
        <header class="a11y-head"><span class="a11y-hero" aria-hidden="true">${ICON}</span>
          <div><h2>Made for every student</h2><p>Changes work right away, on every screen.</p></div></header>
        <section><h3 class="a11y-caps">Reading</h3>
          <div class="a11y-group">
            ${row("easy", "orange", SF.textSize, "Easy reading", "Bigger letters on every screen, for when the usual size is hard to read.")}
            <button class="a11y-row link" type="button" data-a11y-act="read">${label("blue", SF.speaker, "Read to me", listen)}
              <svg class="a11y-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m8.500 4.500 7.500 7.500-7.500 7.500"/></svg></button>
            ${row("feel", "teal", SF.hand, "Feel the page", "Can’t see the page well? Touch it and hear the line under your finger.")}
            ${tries ? `<button class="a11y-try" type="button" data-a11y-act="try" ${get("feel") ? "" : "hidden"}><svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="M7.300 12h9M12.800 8.300l3.700 3.700-3.700 3.700"/></svg><span>Try it on a page</span></button>` : ""}
          </div></section>
        <section><h3 class="a11y-caps">Movement and touch</h3>
          <div class="a11y-group">
            ${row("calm", "green", SF.tortoise, "Calm motion", "Glows, pulses and slides hold still.")}
            ${navigator.vibrate ? row("haptics", "pink", PHONE, "Haptics", "Gentle taps when you press, tick or finish something.") : ""}
          </div></section>
        <section class="a11y-always"><h3 class="a11y-caps">Always on</h3>
          <ul class="a11y-points">
            ${point(SF.textSize, "Text follows your device’s text size. Bigger still: zoom in, or turn on Easy reading.")}
            ${point(READER, "Every button has a label for screen readers.")}
            ${point(MIC, "Answer by writing, typing or saying it.")}
            ${point(LOCK, "All of it stays in this browser, on this device.")}
          </ul></section></div>`;
    },
  });
  const mine = sheet;
  sheet.onClose = () => { if (sheet === mine) sheet = null; };
}

// one listener for every accessibility button, anywhere; it goes first, so the
// card or page the button sits on doesn't also react
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-a11y]");
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();
  tap();
  openA11y(!btn.matches(".glass, .a11y-banner"));
}, true);

document.addEventListener("click", async (e) => {
  const act = sheet && e.target.closest("[data-a11y-act]")?.dataset.a11yAct;
  if (!act) return;
  tap();
  if (act === "read") {
    // it opens inside the sheet, which goes all the way up for it
    sheet.grow();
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
    sheet.close();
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
  if (key === "feel") sheet.body.querySelector('[data-a11y-act="try"]')?.toggleAttribute("hidden", !e.target.checked);
});
