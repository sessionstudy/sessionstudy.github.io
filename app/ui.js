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
  <i class="lf-spark s1" style="--s:13px;--i:.40;--o:.48;transform:scale(.82)"><i></i></i>
  <i class="lf-spark s2" style="--s:8px;--i:.30;--o:1;transform:scale(1.08)"><i></i></i>
  <i class="lf-spark" style="left:29%;top:72%;--s:10px;--i:.25;--o:.72"><i></i></i>
  <i class="lf-dot" style="left:72%;top:12%;--s:2.2px;--c:rgba(255,255,255,.36);--g:4px;--gc:rgba(204,209,250,.6)"></i>
  <i class="lf-dot" style="left:90%;top:68%;--s:2.5px;--c:rgba(181,156,227,.38);--g:5px;--gc:rgba(143,103,199,.55)"></i></div>`;
(function addFieldToTabs() {
  const mood = document.querySelector(".mood");
  if (mood && !mood.querySelector(".light-field")) mood.insertAdjacentHTML("beforeend", LIGHT_FIELD);
})();

/** The app's StarField: a few quiet stars over a mood background. */
export const STARS = `<svg class="stars" aria-hidden="true">${Array.from({ length: 34 }, (_, i) => {
  const size = 1 + (i % 3) * 0.6;
  return `<circle cx="${(((i * 0.618034) % 1) * 100).toFixed(2)}%" cy="${(i * 37) % 100}%" r="${size / 2}" fill="#fff" fill-opacity="${(0.18 + (i % 5) * 0.08).toFixed(2)}"/>`;
}).join("")}</svg>`;

/** An iPad (it calls itself a Mac, but a Mac has no touch screen). */
export const isPad = () => /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// ---------- one drawing of each picture the app takes from the system ----------
const sf = (inner) => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
export const SF = {
  folder: sf('<path class="f" fill="currentColor" stroke="none" d="M2.3 6.4A2.6 2.6 0 0 1 4.9 3.8h3.8c.7 0 1.3.2 1.9.7l.8.6c.5.4 1 .6 1.7.6h6a2.6 2.6 0 0 1 2.6 2.6v9.4a2.6 2.6 0 0 1-2.6 2.6H4.9a2.6 2.6 0 0 1-2.6-2.6Z"/><path class="cut" style="stroke-width:1.3" d="M4 8.6h16"/>'),
  questionFill: sf('<circle class="f" fill="currentColor" stroke="none" cx="12" cy="12" r="10"/><path class="cut" d="M9 9.4a3 3 0 1 1 4.4 2.7c-.9.5-1.4 1-1.4 1.9M12 17.2h.01"/>'),
  undoFill: sf('<circle class="f" fill="currentColor" stroke="none" cx="12" cy="12" r="10"/><path class="cut" d="M10.3 7.4 7.5 10.2l2.8 2.8M7.8 10.2h5.4a2.9 2.9 0 0 1 0 5.8h-2.4"/>'),
  bubbleA: sf('<path class="f" fill="currentColor" stroke="none" d="M5.2 2.4h13.6a3.2 3.2 0 0 1 3.2 3.2v8.9a3.2 3.2 0 0 1-3.2 3.2h-6l-4.9 4c-.6.5-1.3.1-1.3-.6v-3.4H5.2A3.2 3.2 0 0 1 2 14.5V5.6a3.2 3.2 0 0 1 3.2-3.2Z"/><path class="cut" style="stroke-width:2;fill:none" d="m8.5 14 3.5-8.3 3.5 8.3M9.8 11.3h4.4"/>'),
  sparkles: sf('<path class="f" fill="currentColor" stroke="none" d="M13.25 7.7c0.75 0 0.98 0.6 1.2 1.5 1.2 3.45 1.8 3.9 4.8 4.8 0.9 0.22 1.5 0.45 1.5 1.2s-0.6 0.98 -1.5 1.2c-3 0.9 -3.6 1.35 -4.8 4.8 -0.22 0.9 -0.45 1.5 -1.2 1.5s-0.98 -0.6 -1.2 -1.5c-1.2 -3.45 -1.8 -3.9 -4.8 -4.8 -0.9 -0.22 -1.5 -0.45 -1.5 -1.2s0.6 -0.98 1.5 -1.2c3 -0.9 3.6 -1.35 4.8 -4.8 0.22 -0.9 0.45 -1.5 1.2 -1.5zM6.85 5.15c0.38 0 0.49 0.3 0.6 0.75 0.6 1.73 0.9 1.95 2.4 2.4 0.45 0.11 0.75 0.22 0.75 0.6s-0.3 0.49 -0.75 0.6c-1.5 0.45 -1.8 0.67 -2.4 2.4 -0.11 0.45 -0.22 0.75 -0.6 0.75s-0.49 -0.3 -0.6 -0.75c-0.6 -1.73 -0.9 -1.95 -2.4 -2.4 -0.45 -0.11 -0.75 -0.22 -0.75 -0.6s0.3 -0.49 0.75 -0.6c1.5 -0.45 1.8 -0.67 2.4 -2.4 0.11 -0.45 0.22 -0.75 0.6 -0.75zM11.2 1.5c0.25 0 0.32 0.2 0.39 0.49 0.39 1.13 0.59 1.27 1.57 1.57 0.29 0.07 0.49 0.15 0.49 0.39s-0.2 0.32 -0.49 0.39c-0.98 0.29 -1.18 0.44 -1.57 1.57 -0.07 0.29 -0.15 0.49 -0.39 0.49s-0.32 -0.2 -0.39 -0.49c-0.39 -1.13 -0.59 -1.27 -1.57 -1.57 -0.29 -0.07 -0.49 -0.15 -0.49 -0.39s0.2 -0.32 0.49 -0.39c0.98 -0.29 1.18 -0.44 1.57 -1.57 0.07 -0.29 0.15 -0.49 0.39 -0.49z"/>'),
  chart: sf('<rect class="f" fill="currentColor" stroke="none" x=".6" y="8.9" width="6.5" height="11.2" rx="1.9"/><rect class="f" fill="currentColor" stroke="none" x="8.75" y="6.5" width="6.5" height="13.6" rx="1.9"/><rect class="f" fill="currentColor" stroke="none" x="16.9" y="3.9" width="6.5" height="16.2" rx="1.9"/>'),
  hand: sf('<path style="stroke-width:2.6" d="m6.6 4.5 2.9 7.3M11.4 8.5l1.4 4M14.5 9.1l1.1 4M17.6 10l.6 3.8M4.8 12.6l3.2 4.2"/><path class="f" fill="currentColor" stroke="none" d="M7.9 9.3 18.9 10.5c1.7 2.4 1.9 5.3.8 7.6-1.2 2.3-3.8 3-6.7 2.9-2.7-.1-4.5-1.7-5.7-3.7L6 14.4Z"/>'),
  speaker: sf('<path class="f" fill="currentColor" stroke="none" d="M2.6 8.1h2.9l5.1-4.1c.8-.7 1.9-.2 1.9.9v14.2c0 1.1-1.1 1.6-1.9.9l-5.1-4.1H2.6c-.9 0-1.6-.7-1.6-1.6V9.7c0-.9.7-1.6 1.6-1.6Z"/><path style="stroke-width:1.8" d="M16.1 8.5a7 7 0 0 1 0 7M19.9 5.6a12 12 0 0 1 0 12.8"/>'),
  calendarAlert: sf('<path style="stroke-width:2.2" d="M12.6 17.7H5.7a3.3 3.3 0 0 1-3.3-3.3V6.7a3.3 3.3 0 0 1 3.3-3.3h9.7a3.3 3.3 0 0 1 3.3 3.3v2.9"/><path class="f" fill="currentColor" stroke="none" d="M1.4 7.6v-.9a4.3 4.3 0 0 1 4.3-4.3h9.7a4.3 4.3 0 0 1 4.3 4.3v.9z"/><path style="stroke-width:1.8" d="M9 10.3h.01M12 10.3h.01M15 10.3h.01M6 13h.01M9 13h.01M12 13h.01M6 15.5h.01M9 15.5h.01"/><path class="f" fill="currentColor" stroke="none" fill-rule="evenodd" d="M18.8 11.2a4.8 4.8 0 1 1 0 9.6 4.8 4.8 0 0 1 0-9.6Zm0 1.7c-.6 0-1 .4-.9 1l.2 2.5a.5.5 0 0 0 1 0l.2-2.5c.1-.6-.3-1-.5-1Zm0 5a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6Z"/>'),
  talk: sf('<path class="f" fill="currentColor" stroke="none" d="M3.1 1.8h11.5c1.5 0 2.7 1.1 2.9 2.6h-6a3.8 3.8 0 0 0-3.8 3.8v6.3c0 .6.1 1.2.4 1.7L6 18.9c-.6.7-1.6.3-1.6-.6v-2.2H3.1A3 3 0 0 1 .1 13.1V4.8a3 3 0 0 1 3-3Z"/><path class="f" fill="currentColor" stroke="none" fill-rule="evenodd" d="M12.1 5.9h8.8a3 3 0 0 1 3 3v5.6a3 3 0 0 1-3 3h-.6v2.4c0 .9-1 1.2-1.5.6l-2.9-3h-3.8a3 3 0 0 1-3-3V8.9a3 3 0 0 1 3-3Zm1.2 3.2a.7.7 0 0 0 0 1.4h5.6a.7.7 0 0 0 0-1.4zm0 3.4a.7.7 0 0 0 0 1.4h3.4a.7.7 0 0 0 0-1.4z"/>'),
  wave: sf('<path style="stroke-width:1.85" d="M3.95 10.2v3.6M7.25 6.5v11M10.4 3.2v17.6M13.6 7.5v9M16.75 5v14M20.05 9.2v5.6"/>'),
  grid: sf('<g class="f" fill="currentColor" stroke="none"><rect x="2.4" y="2.4" width="8.7" height="8.7" rx="2.3"/><rect x="12.9" y="2.4" width="8.7" height="8.7" rx="2.3"/><rect x="2.4" y="12.9" width="8.7" height="8.7" rx="2.3"/><rect x="12.9" y="12.9" width="8.7" height="8.7" rx="2.3"/></g>'),
  stack: sf('<rect class="f" fill="currentColor" stroke="none" x="2.6" y="6.3" width="18.8" height="15.3" rx="2.9"/><path style="stroke-width:1.7" d="M5.5 4.2h13M7.6 1.6h8.8"/>'),
  table: sf('<path class="f" fill="currentColor" stroke="none" fill-rule="evenodd" d="M4.5 3.5h15a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-15a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3zM3.7 8V6.7c0-.5.4-.9.9-.9h6.2V8zM13 8V5.8h6.4c.5 0 .9.4.9.9V8zM3.7 10.7h7.1v2.3H3.7zM13 10.7h7.3v2.3H13zM3.7 15.8h7.1V18H4.6c-.5 0-.9-.4-.9-.9zM13 15.8h7.3v1.3c0 .5-.4.9-.9.9H13z"/>'),
  bolt: sf('<path class="f" fill="currentColor" stroke="none" d="M14.2 2.1c.9-.9 1.9-.4 1.5.8l-2.4 6.9h4.9c.9 0 1.2.7.6 1.4L9.9 21.8c-.9.9-1.9.4-1.5-.8l2.4-6.7H5.9c-.9 0-1.2-.8-.6-1.5z"/>'),
  person: sf('<circle class="f" fill="currentColor" stroke="none" cx="9.5" cy="9" r="3.7"/><path class="f" fill="currentColor" stroke="none" d="M2.1 19.5c0-2.6 3.2-4.8 7.5-4.8s7.6 2.2 7.6 4.8c0 1.3-.8 1.9-2 1.9H4.1c-1.2 0-2-.6-2-1.9Z"/><path style="stroke-width:1.7" d="M16.7 6.4a6.5 6.5 0 0 1 0 5.7M20 4a11.5 11.5 0 0 1 0 10.5"/>'),
  rescue: sf('<path class="f" fill="currentColor" stroke="none" fill-rule="evenodd" d="M4.2 6.4h15.6a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-15.6a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3zM12 9.8c-.7 0-1.2.5-1.2 1.2v1.7H9.1a1.2 1.2 0 0 0 0 2.4h1.7v1.7a1.2 1.2 0 0 0 2.4 0v-1.7h1.7a1.2 1.2 0 0 0 0-2.4h-1.7V11c0-.7-.5-1.2-1.2-1.2Z"/><path style="stroke-width:1.9" d="M7.8 6.8V5.6c0-1 .7-1.7 1.7-1.7h5c1 0 1.7.7 1.7 1.7v1.2"/>'),
  scribble: sf('<path style="stroke-width:1.9" d="M1.3 9.5c2.7-2 5.9-2.9 6.7-1.4 1 1.9-5 3.6-6.3 7.3-1 3 3.6 3.9 7.7 1.8"/><path class="f" fill="currentColor" stroke="none" d="m10.6 17.3 1.5-3.8 7.3-7.3 2.3 2.3-7.3 7.3zM20.3 5.3l.9-.9a1.2 1.2 0 0 1 1.7 0l.6.6a1.2 1.2 0 0 1 0 1.7l-.9.9z"/>'),
  textSize: sf('<path style="stroke-width:2.2" d="m1.9 18 3.4-8.3L8.7 18M3.1 15.4h4.4M11.8 18 17.1 5.9 22.4 18M13.5 14.3h7.2"/>'),
  tortoise: sf('<path class="f" fill="currentColor" stroke="none" d="M4.1 8.4C5.3 7 7 6.2 8.8 6.2s3.5.8 4.7 2.2c-1.3 1-3 1.5-4.7 1.5s-3.4-.5-4.7-1.5ZM3.2 9.3c.8.6 1.7 1.1 2.7 1.4l-1 3c-1.2.3-2.4.5-3.5.6-1 .1-1.3-.7-.8-1.5ZM7 11c1.2.2 2.5.2 3.7 0l1.1 3.4c.4 1.3-1.3 2.2-3 2.2s-3.3-.9-2.9-2.2ZM11.8 10.7c1-.3 1.9-.8 2.7-1.4l2 3c.7 1.1.2 1.9-.9 1.9-.9 0-1.9-.2-2.8-.5ZM.7 16.5c0-.7 1-1.3 2.4-1.3.7.9 1.5 1.7 2.4 2.2-.5.3-1.3.5-2.2.5-1.6 0-2.6-.6-2.6-1.4ZM12.6 17.1c.8-.4 1.5-1 2-1.7 1.8-.2 3 .4 3 1.2s-1.1 1.5-2.7 1.5c-1 0-1.8-.4-2.3-1Z"/><path class="f" fill="currentColor" stroke="none" fill-rule="evenodd" d="M20.3 7.2c2.1 0 3.5 1.3 3.5 3 0 1.8-1.4 2.7-3 2.7-.6 0-.9.2-1.2.6-.6.8-1.6 1.1-2.6.8l-.4-.5c1.1-.4 1.3-1.3.9-2.5-.2-2.5 1-4.1 2.8-4.1Zm1.3 1.9a.7.7 0 1 0 0 1.4.7.7 0 0 0 0-1.4Z"/>'),
  flame: sf('<path class="f" fill="currentColor" stroke="none" fill-rule="evenodd" d="M10.8 2.2c.2-.7.9-.9 1.5-.5 4.4 3.2 7.4 7.6 7.4 12.3 0 5-3.2 8.3-7.7 8.3-4.4 0-7.7-3-7.7-7.5 0-2.7 1.2-5 2.9-6.6.5-.4 1.2-.2 1.3.4.2.8.6 1.5 1.2 2 1.3-2.4 1.7-5.3 1.1-8.4ZM12.2 12.2c.2-.4.6-.4.9-.1 1.7 1.4 2.6 2.9 2.6 4.4 0 2-1.5 3.4-3.6 3.4s-3.7-1.3-3.7-3.3c0-1 .4-1.8 1-2.5.3-.3.8-.2.9.2.1.4.3.7.6.9.7-.8 1.2-1.8 1.3-3Z"/>'),
  flameOpen: sf('<path style="stroke-width:2.3" transform="translate(1.35 1.35) scale(.89)" d="M10.8 2.2c.2-.7.9-.9 1.5-.5 4.4 3.2 7.4 7.6 7.4 12.3 0 5-3.2 8.3-7.7 8.3-4.4 0-7.7-3-7.7-7.5 0-2.7 1.2-5 2.9-6.6.5-.4 1.2-.2 1.3.4.2.8.6 1.5 1.2 2 1.3-2.4 1.7-5.3 1.1-8.4Z"/><path class="f" fill="currentColor" stroke="none" d="M12.2 12.2c.2-.4.6-.4.9-.1 1.7 1.4 2.6 2.9 2.6 4.4 0 2-1.5 3.4-3.6 3.4s-3.7-1.3-3.7-3.3c0-1 .4-1.8 1-2.5.3-.3.8-.2.9.2.1.4.3.7.6.9.7-.8 1.2-1.8 1.3-3Z"/>'),
  moon: sf('<path class="f" fill="currentColor" stroke="none" d="M9.2 2.500c.8-.5 1.700.2 1.400 1.100-.5 1.400-.7 2.600-.7 4 0 4.900 3.500 8.200 8.400 8.200 1.300 0 2.300-.2 3.300-.6.9-.3 1.700.5 1.300 1.400-1.500 3.700-5.300 5.900-9.700 5.900C7 22.500 1.700 17.700 1.700 11.700c0-3.900 2.800-7.500 7.500-9.200Z"/>'),
  timer: sf('<path style="stroke-width:2.2" d="M12 6.400V2.800a9.200 9.200 0 1 1-6.700 2.900"/><path class="f" fill="currentColor" stroke="none" d="M7.700 8.200c.2-.3.5-.3.8-.1l4.500 2.700a1.700 1.700 0 1 1-2.300 2.300L7.800 8.900c-.2-.3-.3-.5-.1-.7Z"/>'),
  cards: sf('<rect style="stroke-width:2" x="7" y="6.800" width="15.400" height="13" rx="2.600"/><path style="stroke-width:2" d="M4.500 16.400 1.900 8.300a2.300 2.300 0 0 1 1.500-2.900l9.800-3a2.300 2.300 0 0 1 2.700 1.200"/>'),
  seal: sf('<path class="f" fill="currentColor" stroke="none" d="m12 1.800 2.600 2 3.300-.2.900 3.200 2.800 1.800-1.200 3.100 1.200 3.100-2.800 1.800-.9 3.200-3.300-.2-2.600 2-2.600-2-3.300.2-.9-3.200-2.800-1.800 1.200-3.100-1.200-3.100 2.800-1.800.9-3.200 3.300.2z"/><path class="cut" d="m8 11.900 2.800 2.800 5.300-5.600"/>'),
  checkFill: sf('<circle class="f" fill="currentColor" stroke="none" cx="12" cy="12" r="10"/><path class="cut" style="stroke-width:2" d="m7.800 12.300 2.900 2.900 5.600-6.100"/>'),
  // these two are drawn as wide as the app's, whatever size a button's other pictures have
  arrow: '<svg class="i-arrow" viewBox="0 0 24 24" aria-hidden="true"><path style="stroke-width:2.3" d="M4.9 12h14.2m-5.7-5.6 5.7 5.6-5.7 5.6"/></svg>',
  check: '<svg class="i-check" viewBox="0 0 24 24" aria-hidden="true"><path style="stroke-width:2.6" d="m4.7 13.1 5.6 6.4 9-13.2"/></svg>',
  keyboard: sf('<rect style="stroke-width:2" x="1.6" y="5" width="20.8" height="13.9" rx="2.4"/><rect class="f" fill="currentColor" stroke="none" x="4.70" y="8.35" width="1.75" height="1.75" rx=".35"/><rect class="f" fill="currentColor" stroke="none" x="7.27" y="8.35" width="1.75" height="1.75" rx=".35"/><rect class="f" fill="currentColor" stroke="none" x="9.84" y="8.35" width="1.75" height="1.75" rx=".35"/><rect class="f" fill="currentColor" stroke="none" x="12.41" y="8.35" width="1.75" height="1.75" rx=".35"/><rect class="f" fill="currentColor" stroke="none" x="14.98" y="8.35" width="1.75" height="1.75" rx=".35"/><rect class="f" fill="currentColor" stroke="none" x="17.55" y="8.35" width="1.75" height="1.75" rx=".35"/><rect class="f" fill="currentColor" stroke="none" x="4.70" y="11.1" width="1.75" height="1.75" rx=".35"/><rect class="f" fill="currentColor" stroke="none" x="7.27" y="11.1" width="1.75" height="1.75" rx=".35"/><rect class="f" fill="currentColor" stroke="none" x="9.84" y="11.1" width="1.75" height="1.75" rx=".35"/><rect class="f" fill="currentColor" stroke="none" x="12.41" y="11.1" width="1.75" height="1.75" rx=".35"/><rect class="f" fill="currentColor" stroke="none" x="14.98" y="11.1" width="1.75" height="1.75" rx=".35"/><rect class="f" fill="currentColor" stroke="none" x="17.55" y="11.1" width="1.75" height="1.75" rx=".35"/><rect class="f" fill="currentColor" stroke="none" x="4.7" y="13.85" width="1.75" height="1.75" rx=".35"/><rect class="f" fill="currentColor" stroke="none" x="7.27" y="13.85" width="9.46" height="1.75" rx=".35"/><rect class="f" fill="currentColor" stroke="none" x="17.55" y="13.85" width="1.75" height="1.75" rx=".35"/>'),
  brain: sf('<path style="stroke-width:1.9" d="M8.6 21.3v-2.7H7.2a2 2 0 0 1-2-2v-2.4l-1.4-.5c-.6-.2-.8-.9-.4-1.4l1.7-2.5C5.300 5.300 8.400 2.500 12.400 2.500c4.300 0 7.700 3.300 7.700 7.600 0 2.500-1 4.300-2.200 5.900v5.300"/><path style="stroke-width:1.500" d="M9 10.300c-1.300-.3-1.500-2.300-.2-2.800.1-1.500 2-1.900 2.700-.9 1-1.100 2.900-.6 3 .7 1.400 0 2 1.700 1.100 2.500.8 1.300-.4 2.700-1.700 2.300M9 10.300c.5 1.200 2 1.300 2.700.5M11.500 6.600c.3.800 0 1.500-.6 1.900M14.500 7.300c-.9.2-1.400.8-1.300 1.600"/>'),
  calendar: sf('<rect x="2.6" y="3.6" width="18.8" height="16.8" rx="3.4"/><path class="f" fill="currentColor" stroke="none" d="M2.6 8.6V7a3.4 3.4 0 0 1 3.4-3.4h12A3.4 3.4 0 0 1 21.4 7v1.6Z"/><path style="stroke-width:1.9" d="M10.5 11.6h.01M13.8 11.6h.01M17.1 11.6h.01M7.2 14.3h.01M10.5 14.3h.01M13.8 14.3h.01M17.1 14.3h.01M7.2 17h.01M10.5 17h.01M13.8 17h.01"/>'),
};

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

export function openPage({ title = "", back = "Back", cover = false, sheet = false, large = false, className = "", action = null, actionLast = false, a11y = true, stays = false, detents = false, render }) {
  const page = document.createElement("section");
  // a page opened from a sheet is pushed inside it, like a NavigationLink there
  const holder = cover || sheet ? null : stack[stack.length - 1]?.page.closest(".as-sheet") || null;
  // a sheet (.sheet in the app) slides up over the tab bar, with its Cancel in glass
  page.className = `app-page ${cover ? "cover" : ""} ${sheet ? "as-sheet" : ""} ${holder ? "in-sheet" : ""} ${large ? "large" : ""} ${detents ? "detents" : ""} ${className}`;
  page.setAttribute("role", "dialog");
  page.setAttribute("aria-modal", "true");
  page.setAttribute("aria-label", title || "Session");
  const actionButton = action
    ? `<button class="ap-action ${action.icon ? "icon" : ""}" type="button" data-page-action ${action.icon ? `aria-label="${esc(action.label)}"` : ""}>${action.icon || esc(action.label)}</button>`
    : "";
  // .presentationDetents([.medium, .large]): on an iPhone it opens halfway up, and its grabber takes it to the top
  page.innerHTML = LIGHT_FIELD + (detents ? '<button class="ap-grab" type="button" aria-label="Sheet Grabber"></button>' : "") + (cover
    ? `<div class="ap-body"></div>`
    : `<header class="ap-bar">${back === null ? "<span></span>" : sheet
        ? `<button class="ap-back text" type="button" data-page-back>${esc(back)}</button>`
        : `<button class="ap-back" type="button" data-page-back aria-label="Back to ${esc(back)}">${BACK_CHEVRON}</button>`}
         <h1 class="ap-title" ${large ? 'aria-hidden="true"' : ""}>${esc(title)}</h1><span class="ap-right">${!a11y ? actionButton : actionLast ? a11yButton("nav") + actionButton : actionButton + a11yButton("nav")}</span></header><div class="ap-body"></div>`);
  // on an iPad a sheet is a card in the middle: the page behind it dims, and a tap there closes it
  // on an iPhone a sheet over a sheet stands a little lower, and the one under it steps back
  const below = stack[stack.length - 1]?.page.closest(".as-sheet");
  const beneath = sheet && !detents && below && !below.classList.contains("detents") ? below : null;
  if (beneath) page.classList.add("over");
  let dim = null;
  if (sheet) {
    dim = document.createElement("div");
    dim.className = `sheet-dim ${beneath ? "over" : ""}`;
    dim.setAttribute("aria-hidden", "true");
    if (!stays) dim.addEventListener("click", () => closePage(page));
    document.body.append(dim);
  }
  (holder || document.body).append(page);
  document.body.classList.add("has-page");
  const entry = { page, dim, stays, onClose: null, under: null, beneath };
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
  body.addEventListener("scroll", () => page.classList.toggle("scrolled", body.scrollTop > (large ? 34 : 4)), { passive: true });
  const api = {
    body,
    page,
    rerender: () => paint(),
    close: () => closePage(page),
    grow: () => page.classList.add("grown"),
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
  // .searchable in the app: on an iPhone the field stands under the title, on an iPad in the bar
  const search = pushed && body.querySelector(".ios-search");
  if (search) searchInBar(page, body);
  page.classList.add("in");
  dim?.classList.add("in");
  beneath?.classList.add("beneath");
  if (detents) {
    // from here on only its height moves
    setTimeout(() => page.classList.add("settled"), calm() ? 0 : 520);
    page.querySelector(".ap-grab").addEventListener("click", () => page.classList.toggle("grown"));
  }
  // like iOS: a title that would touch the buttons starts at the left
  if (sheet && back === null) {
    const gap = page.querySelector(".ap-right").getBoundingClientRect().left - page.querySelector(".ap-title").getBoundingClientRect().right;
    if (gap < 12) page.classList.add("lead-title");
  }
  return api;
}

// the field in the bar types into the page's own one, so a page only has to listen to that
function searchInBar(page, body) {
  const own = () => body.querySelector(".ios-search input");
  const label = document.createElement("label");
  // next to two buttons there's only room for a glass button that opens into the field
  const roomy = page.querySelectorAll(".ap-right button").length < 2;
  label.className = `ap-find${roomy ? " open" : ""}`;
  label.innerHTML = `${body.querySelector(".ios-search svg").outerHTML}<input type="search" enterkeyhint="search" autocomplete="off">`;
  const field = label.lastElementChild;
  field.placeholder = own().placeholder;
  field.setAttribute("aria-label", own().placeholder);
  field.value = own().value;
  const send = () => { const to = own(); to.value = field.value; to.dispatchEvent(new Event("input", { bubbles: true })); };
  field.addEventListener("input", send);
  if (!roomy) {
    field.addEventListener("focus", () => page.classList.add("finding"));
    field.addEventListener("blur", () => { if (!field.value) page.classList.remove("finding"); });
  }
  field.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.stopPropagation(); field.value = ""; send(); field.blur(); }
    if (e.key === "Enter") field.blur();
  });
  page.querySelector(".ap-bar").append(label);
}

// ---------- a wide screen ----------
// An iPad is mostly held sideways: there a page's cards stand in two columns
// (CardColumns in the app's PageLayout.swift). A card says which one with
// data-col="l" or "r", or "b" for the whole width under both; the rest keep
// the full width. Narrower, everything goes back to one column, in the order
// it was written. data-cols="level": both columns end on one line, and the last
// card of the shorter one grows, or the one with data-grows. data-cols="rows":
// cards next to each other are equally tall.
const roomForTwo = matchMedia("(min-width: 928px)");
/** a card's HTML, marked with the column it stands in */
export const inColumn = (side, html) => html.replace(/^\s*<\w+/, (tag) => `${tag} data-col="${side}"`);
export const isWide = () => roomForTwo.matches;
// Lines break as on iOS: a lonely last word is pushed down only in a text of
// two lines. With hug, a bubble is as wide as its longest line.
export function breakLines(texts, { hug = false } = {}) {
  const all = [...texts];
  all.filter((p) => p.offsetHeight > 2.6 * parseFloat(getComputedStyle(p).lineHeight))
    .forEach((p) => { p.style.textWrap = "wrap"; });
  if (!hug) return;
  const wide = all.map((p) => {
    const r = document.createRange();
    r.selectNodeContents(p);
    const st = getComputedStyle(p);
    return Math.ceil(r.getBoundingClientRect().width * (p.offsetWidth / (p.getBoundingClientRect().width || 1)) + parseFloat(st.paddingLeft) + parseFloat(st.paddingRight)) + 1;
  });
  all.forEach((p, i) => { p.style.width = `${wide[i]}px`; });
}
export function cardColumns(host) {
  const groups = [...host.querySelectorAll(":scope > .card-cols")];
  if (groups.length) {
    // back to one column, in the order it was written
    const cards = [...host.querySelectorAll(":scope > [data-at], :scope > .card-cols > [data-at], :scope > .card-cols > div > [data-at]")];
    cards.sort((a, b) => a.dataset.at - b.dataset.at).forEach((el) => host.append(el));
    groups.forEach((group) => group.remove());
  }
  if (!roomForTwo.matches) return;
  const all = [...host.children];
  if (!all.some((el) => el.dataset.col)) return;
  all.forEach((el, i) => { el.dataset.at = i; });
  const byRow = host.dataset.cols === "rows";
  const close = (left, right) => {
    if (!left.length && !right.length) return;
    const group = document.createElement("div");
    group.className = `card-cols ${host.dataset.cols || ""}`;
    (left[0] || right[0]).before(group);
    if (byRow) { for (let i = 0; i < Math.max(left.length, right.length); i++) group.append(...[left[i], right[i]].filter(Boolean)); return; }
    const columns = [document.createElement("div"), document.createElement("div")];
    group.append(...columns);
    columns[0].append(...left);
    columns[1].append(...right);
  };
  let left = [], right = [];
  for (const el of all.filter((card) => card.dataset.col !== "b")) {
    if (el.dataset.col === "l") left.push(el);
    else if (el.dataset.col === "r") right.push(el);
    else { close(left, right); left = []; right = []; }
  }
  close(left, right);
  host.append(...all.filter((card) => card.dataset.col === "b"));
}
roomForTwo.addEventListener("change", () => document.querySelectorAll("[data-cols]").forEach(cardColumns));

// what a pushed page slides over: the page below it, or the tab that's showing
function underneath(entry) {
  const i = stack.indexOf(entry);
  // inside a sheet it's the sheet's own content that moves back, not the sheet
  const holder = entry.page.parentElement.closest(".as-sheet");
  if (holder && stack[i - 1].page === holder) return holder.querySelector(":scope > .ap-body");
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
  // a sheet with two heights: how far the finger has taken it, from halfway up (0) to the top (1), and below that
  const tall = () => page.classList.contains("detents") && innerWidth < 768;
  const reach = () => innerHeight / 2 - 84;
  const stretch = (at) => {
    const up = drag.from - at / reach();
    page.style.setProperty("--grow", Math.min(1, Math.max(0, up)).toFixed(4));
    page.style.setProperty("--down", `${Math.max(0, -up * reach()).toFixed(1)}px`);
  };
  const place = (at) => {
    if (drag.tall && drag.down) { stretch(at); return; }
    if (drag.down) { page.style.transform = `translateY(${at}px)`; return; }
    page.style.transform = `translateX(${at}px)${drag.tall && !drag.from ? " translateY(-8px) scale(0.96)" : ""}`;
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
    // halfway up, its content moves the sheet too: it scrolls once the sheet is at the top
    const low = tall() && !page.classList.contains("grown") && e.target.closest(".app-page") === page;
    const bar = sheet && (low || (e.target.closest(".ap-bar") && !e.target.closest("button")) || e.target.closest(".ap-grab"));
    // a page pushed inside this sheet answers its own swipes
    if (!bar && e.target.closest(".app-page") !== page) return;
    const atEdge = e.target === edge;
    // on an iPad a sheet is a card in the middle: there's no page to swipe it off
    if (sheet && !bar && innerWidth >= 768) return;
    if (!atEdge && !bar && (e.pointerType === "mouse" || ownsSwipe(e.target, page))) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: 0, v: 0, t: e.timeStamp, on: false, down: false, bar, tall: !!bar && tall(), from: page.classList.contains("grown") ? 1 : 0 };
    if (atEdge || (bar && !low)) { try { e.target.setPointerCapture(e.pointerId); } catch { /* fine */ } }
  });
  page.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (drag.bar && dy >= 10 && dy > Math.abs(dx)) { drag.y += 10; begin(true); }
      else if (drag.tall && dy <= -10 && -dy > Math.abs(dx)) { drag.y -= 10; begin(true); }
      // scrolling, or a swipe the other way
      else if (dx < 10 || Math.abs(dy) > dx * 0.8 || (sheet && innerWidth >= 768)) { drag = null; return; }
      else { drag.x += 10; begin(false); }
    }
    const at = Math.max(drag.tall && drag.down ? -Infinity : 0, drag.down ? e.clientY - drag.y : e.clientX - drag.x);
    const ms = Math.max(1, e.timeStamp - drag.t);
    drag.v = 0.6 * ((at - drag.at) / ms) + 0.4 * drag.v;
    drag.t = e.timeStamp;
    drag.at = at;
    place(at);
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { on, at, v, down, from } = drag;
    const stretched = drag.tall && down;
    const paused = e.timeStamp - drag.t > 90;
    drag = null;
    if (!on) return;
    page.classList.remove("dragging");
    entry.under?.classList.remove("dragging");
    // the lift that ends the swipe doesn't press what's under the finger
    const swallow = (c) => { c.stopPropagation(); c.preventDefault(); };
    page.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => page.removeEventListener("click", swallow, true), 350);
    if (stretched) {
      // where a flick would take it: to the top, halfway up, or away
      const height = from * reach() - at - (paused ? 0 : v * 180);
      page.style.removeProperty("--grow");
      page.style.removeProperty("--down");
      if (e.type !== "pointercancel" && height < -130) { closePage(page); return; }
      page.classList.toggle("grown", height > reach() / 2);
      return;
    }
    const size = down ? page.clientHeight : page.clientWidth;
    const goes = e.type !== "pointercancel" && (at > size * 0.35 || (!paused && v > 0.45 && at > 24));
    if (entry.under) entry.under.style.transform = "";
    page.style.transform = goes && sheet && !down ? "translateX(100%)" : "";
    if (goes) closePage(page);
  };
  page.addEventListener("pointerup", end);
  page.addEventListener("pointercancel", end);
}

// .contextMenu in the app: a long press (or a right click) on a [data-hold] row
// opens the menu inside it; a tap anywhere else closes it again
export function holdMenus(body) {
  let press = null;
  const close = () => body.querySelectorAll("[data-hold] .nt-menu").forEach((m) => (m.hidden = true));
  const open = (row) => {
    close();
    const menu = row.querySelector(".nt-menu");
    if (menu) { menu.hidden = false; haptic(20); menu.querySelector("button")?.focus({ preventScroll: true }); }
  };
  const stop = () => { if (press) clearTimeout(press.timer); };
  body.addEventListener("pointerdown", (e) => {
    const row = e.target.closest("[data-hold]");
    press = null;
    if (!row || e.target.closest(".nt-menu")) return;
    const p = { x: e.clientX, y: e.clientY, fired: false };
    p.timer = setTimeout(() => { p.fired = true; open(row); }, 480);
    press = p;
  });
  body.addEventListener("pointermove", (e) => { if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) stop(); });
  body.addEventListener("pointerup", stop);
  body.addEventListener("pointercancel", stop);
  body.addEventListener("contextmenu", (e) => {
    const row = e.target.closest("[data-hold]");
    if (!row) return;
    e.preventDefault();
    stop();
    open(row);
  });
  body.addEventListener("click", (e) => {
    const fired = press?.fired;
    press = null;
    if (e.target.closest(".nt-menu")) return;
    const wasOpen = body.querySelector("[data-hold] .nt-menu:not([hidden])");
    // the tap that ends a long press, or that closes a menu, does nothing else
    if (fired || wasOpen) { e.stopPropagation(); e.preventDefault(); }
    if (!fired) close();
  }, true);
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
  // what was pushed inside a sheet goes with it
  for (let i = stack.length - 1; i > index; i--) {
    if (stack[index].page.contains(stack[i].page)) stack.splice(i, 1)[0].onClose?.();
  }
  const [entry] = stack.splice(index, 1);
  stopVoice();
  listener.cancel();
  entry.onClose?.();
  entry.page.classList.remove("in");
  entry.page.classList.add("out");
  entry.dim?.classList.remove("in");
  entry.beneath?.classList.remove("beneath");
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
export function glassDialog({ title, message = "", buttons, className = "" }) {
  return new Promise((done) => {
    const back = document.activeElement;
    const wrap = document.createElement("div");
    wrap.className = `alert-wrap dialog ${className}`;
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

/** "today", "tomorrow", "on Sunday" or "in 12 days" is said by the caller; the numbers here are what a day holds */
export function weekColumns(title, days, { spoken = "", more = "" } = {}) {
  const most = Math.max(1, ...days.map((d) => d.count));
  return `<article class="acard rv-week ${more}" role="img" aria-label="${esc(title)}: ${esc(spoken || "nothing")}"><p class="rv-caps">${esc(title)}</p>
    <div class="rv-days">${days.map((d) => `<span class="${d.isToday ? "today" : ""} ${d.count ? "" : "none"}" style="--n:${d.count};--rest:${most - d.count}"><b>${d.count}</b><i></i><small>${d.isToday ? "Now" : d.label}</small></span>`).join("")}</div></article>`;
}
/** the rest of an iPad's page under a short list: one large place to add the next thing */
export const addTile = ({ icon, title, detail, attrs = "", color = "#b59ce3" }) =>
  `<button class="add-tile" type="button" ${attrs} style="--c:${color}"><span><i class="mt2-tray">${icon}</i><b>${esc(title)}</b><small>${esc(detail)}</small></span></button>`;
