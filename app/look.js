// How a subject looks, like the app's AppStudySubject: a colour and an icon
// (the app's SF Symbols, drawn here as small SVGs). Built-in subjects keep
// their names; the student can change any subject's icon and colour.
import * as D from "./data.js";

const svg = (inner) => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;

// the app's SubjectIconSuggester.selectableSymbols, in the same order
export const SYMBOLS = {
  "function": '<svg viewBox="0 0 24 24" aria-hidden="true" style="overflow:visible"><g transform="matrix(1.16 0 0 1.16 -1.9 -1.9)"><path d="M8.6 6.3c-1.9-.8-3.2.1-3.6 2.2l-1.5 7.7c-.3 1.7-1.1 2.3-2.5 1.9M3 10.3h4.8M11.7 6.2c-1.9 3.5-1.9 8.1 0 11.6M20.9 6.2c1.9 3.5 1.9 8.1 0 11.6M14 9.7l4.6 5.3M18.6 9.7 14 15"/></g></svg>',
  "text.book.closed.fill": svg('<path class="f" d="M6 3h11.5A1.5 1.5 0 0 1 19 4.5V17H7a2 2 0 0 0 0 4h12v-1.5H7.2a.5.5 0 0 1 0-1H19V21H7a3.5 3.5 0 0 1-3.5-3.5v-12A2.5 2.5 0 0 1 6 3z"/><path class="cut" d="M8.5 7.5h6M8.5 10.5h4"/>'),
  "leaf.fill": svg('<path class="f" d="M20 4c-9 0-15 4-15 11 0 1.5.4 2.8 1 4 1-3.5 3.5-6.5 7.5-8.5-3.3 2.5-5.6 5.5-6.6 9.3 1 .4 2.1.7 3.1.7C17 20.5 20 14 20 4z"/>'),
  "atom": svg('<g style="stroke-width:1.7"><ellipse cx="12" cy="12" rx="10.6" ry="4.1" transform="rotate(90 12 12)"/><ellipse cx="12" cy="12" rx="10.6" ry="4.1" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="10.6" ry="4.1" transform="rotate(150 12 12)"/></g><circle class="f" cx="12" cy="12" r="2.4"/>'),
  "globe.europe.africa.fill": svg('<circle cx="12" cy="12" r="10" style="stroke-width:1.8"/><path class="f" d="M6.3 10.4c.9-1 2.4-1.3 3.9-1 1.4.2 2.9.2 3.9 1.2.6.8.9 1.9 2 2.2.5.3.2 1.1-.2 1.6-.9 1.1-1.7 1.9-1.8 3.2-.1 1.4-1.1 2.8-2.3 2.8-1.3 0-1.4-1.6-1.7-2.9-.2-.9-.2-1.8-1.1-2.1-1.3-.4-3.4-.6-3.5-2.6 0-.9.2-1.7.8-2.4ZM7.8 7.9c.3-1.4 1.7-1.5 2.5-2.6.5-.8 1.7-2 3.1-2 1.7.4 3.7 1.5 4.9 2.9.3.6-.4.9-1.1.9-1 0-1.6.6-2.5.9-1 .3-2 0-3 .2-1.1.2-1.8.6-2.7.6-.7 0-1.3-.3-1.2-.9Z"/>'),
  "building.columns.fill": svg('<path class="f" d="M12 2.5 3 7.5V9h18V7.5z"/><path class="f" d="M5 10.5h2.5v7H5zM10.75 10.5h2.5v7h-2.5zM16.5 10.5H19v7h-2.5zM3.5 18.5h17V21h-17z"/>'),
  "testtube.2": svg('<path class="f" d="M1.9 2.4h9.6a.9.9 0 0 1 0 1.8h-.8v13.6a4 4 0 0 1-8 0V4.2h-.8a.9.9 0 0 1 0-1.8ZM12.5 2.4h9.6a.9.9 0 0 1 0 1.8h-.8v13.6a4 4 0 0 1-8 0V4.2h-.8a.9.9 0 0 1 0-1.8Z"/><path class="cut" style="stroke-width:1.2" d="M4.3 5.2v4.3M4.3 7h2.2M4.3 9.5h3.4M4.3 12h2.2M4.3 14.5h3.4M14.9 5.2v7M14.9 7h3.4M14.9 9.5h2.2M14.9 12h3.4M14.9 14.5h2.2"/>'),
  "desktopcomputer": svg('<rect x="1.8" y="3.2" width="20.4" height="14.4" rx="2" style="stroke-width:1.8"/><path class="f" d="M1.8 13.8h20.4v2.2a2 2 0 0 1-2 2H3.8a2 2 0 0 1-2-2ZM9.9 18h4.2l.5 1.8h1.7c.9 0 .9 1.7 0 1.7H7.7c-.9 0-.9-1.7 0-1.7h1.7Z"/>'),
  "terminal.fill": svg('<rect class="f" x="2.5" y="4" width="19" height="16" rx="3"/><path class="cut" d="m6.5 9 3 3-3 3M11.5 15.5h5"/>'),
  "character.book.closed.fill": svg('<path class="f" d="M6 3h11.5A1.5 1.5 0 0 1 19 4.5V17H7a2 2 0 0 0 0 4h12v-1.5H7.2a.5.5 0 0 1 0-1H19V21H7a3.5 3.5 0 0 1-3.5-3.5v-12A2.5 2.5 0 0 1 6 3z"/><path class="cut" d="m9 14 2.5-7 2.5 7M10 11.5h3"/>'),
  "character.bubble.fill": svg('<path class="f" fill-rule="evenodd" d="M5.2 2.6h13.6A3.4 3.4 0 0 1 22.2 6v8.4a3.4 3.4 0 0 1-3.4 3.4H11l-4 3.8c-.6.6-1.3.3-1.3-.5v-3.3h-.5A3.4 3.4 0 0 1 1.8 14.4V6a3.4 3.4 0 0 1 3.4-3.4ZM11 5.9 7.9 13.9c-.3.9.9 1.4 1.3.5l.6-1.7h4.4l.6 1.7c.4.9 1.6.4 1.3-.5L13 5.9c-.4-1-1.6-1-2 0ZM12 7.7l1.5 3.7h-3Z"/>'),
  "paintpalette.fill": svg('<path class="f" fill-rule="evenodd" d="M12.3 3.8c5.6 0 10 3.2 10 7.3 0 2-1.4 3.3-3.5 3.6-1.3.2-2 .8-2 1.7 0 .9.4 1.3.4 2 0 1.4-2 2.2-4.8 2.2C6.2 20.6 1.7 17 1.7 12.4c0-4.9 4.7-8.6 10.6-8.6ZM4.5 13.2a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0ZM6.2 8.9a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0ZM10.8 7.2a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0ZM15.5 8.9a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0ZM9.5 15.9a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0 -4.2 0Z"/>'),
  "music.note": svg('<path d="M9 18V5l10-2v12"/><circle class="f" cx="6.5" cy="18" r="2.8"/><circle class="f" cx="16.5" cy="15.5" r="2.8"/>'),
  "chart.line.uptrend.xyaxis": svg('<path d="M3.5 3.5v17h17"/><path d="m7 15 4-4.5 3 3 5.5-6.5"/><path d="M15.5 7h4v4"/>'),
  "brain.head.profile": svg('<path d="M12.5 3a7.5 7.5 0 0 0-7.4 6.3L3.5 13h2v3a2 2 0 0 0 2 2h1.5v3h7.5v-4.6A7.5 7.5 0 0 0 12.5 3z"/><path d="M10 9.5a2 2 0 0 1 3.5-1.3A2 2 0 0 1 16 11a2 2 0 0 1-2.5 2.5"/>'),
  "scale.3d": svg('<path d="M12 3v17M7 20.5h10M5 7h14"/><path d="M5 7 2.5 13a2.5 2.5 0 0 0 5 0zM19 7l-2.5 6a2.5 2.5 0 0 0 5 0z"/>'),
  "lightbulb.max.fill": svg('<path class="f" d="M12 5a6 6 0 0 0-3.5 10.9V18h7v-2.1A6 6 0 0 0 12 5z"/><path d="M9.5 21h5M12 1.5v1.5M4 5l1.2 1.2M20 5l-1.2 1.2M2 12h1.5M20.5 12H22"/>'),
  "sparkles": svg('<path class="f" d="M10 3l1.6 5.4L17 10l-5.4 1.6L10 17l-1.6-5.4L3 10l5.4-1.6z"/><path class="f" d="M18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z"/>'),
  "cross.case.fill": svg('<path class="f" d="M8.5 6V4.5A1.5 1.5 0 0 1 10 3h4a1.5 1.5 0 0 1 1.5 1.5V6H19a2.5 2.5 0 0 1 2.5 2.5v10A2.5 2.5 0 0 1 19 21H5a2.5 2.5 0 0 1-2.5-2.5v-10A2.5 2.5 0 0 1 5 6zM10 6h4V4.5h-4z"/><path class="cut" d="M12 10v7M8.5 13.5h7"/>'),
  "figure.run": svg('<circle class="f" cx="14.5" cy="4.2" r="2"/><path d="M9 21l3-6 3 3v4M6.5 11l3-3 4 1 2 3h3M12 15l-2-3.5"/>'),
  "briefcase.fill": svg('<path class="f" d="M8.5 6.5V5A1.5 1.5 0 0 1 10 3.5h4A1.5 1.5 0 0 1 15.5 5v1.5H19A2.5 2.5 0 0 1 21.5 9v9.5A2.5 2.5 0 0 1 19 21H5a2.5 2.5 0 0 1-2.5-2.5V9A2.5 2.5 0 0 1 5 6.5zM10 6.5h4V5h-4z"/><path class="cut" d="M2.5 12.5h19"/>'),
  "books.vertical.fill": svg('<path class="f" d="M3 4h4.5v16H3zM8.5 4H13v16H8.5zM14.3 5.2l4.3-1.2 3.4 14.6-4.3 1.2z"/>'),
  "pencil.and.ruler.fill": svg('<path class="f" d="M3 17.5 14.5 6l3.5 3.5L6.5 21H3z"/><path class="f" d="M15.5 5l1.8-1.8a1.5 1.5 0 0 1 2.1 0l1.4 1.4a1.5 1.5 0 0 1 0 2.1L19 8.5z"/><path d="M4 3.5l6 6M6.5 3.5 5 5M9 6 7.5 7.5"/>'),
  "map.fill": svg('<path class="f" d="M2.5 6 8.5 3.5l7 2.5 6-2.5v14.5l-6 2.5-7-2.5-6 2.5z"/><path class="cut" d="M8.5 3.5v14.5M15.5 6v14.5"/>'),
  "waveform.path.ecg": svg('<path d="M2 12h4l2-6 4 12 3-9 2 3h5"/>'),
  "book": svg('<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5Zm0 0v13"/>'),
  "leaf": svg('<path d="M2.6 4.2c3.1 1.9 6.7 1.7 10.1 2.5 4.9 1.2 7.5 4.5 7.1 9.2-3.4 2.5-8.1 2.9-11.5 1.600C4 15.9 1.7 11 2.6 4.2Z"/><path d="M8 11c3.7 2.2 8.8 2.5 11.5 5.3 1 1.1 1.5 2.3 1.7 3.700"/>'),
  "text.book.closed": svg('<path d="M7 2.8h11a1.3 1.3 0 0 1 1.3 1.3v12.1H7.2a2.5 2.5 0 0 0 0 5h12.7M18.3 16.2v5M4.7 18.7V5.1A2.3 2.3 0 0 1 7 2.8M8.7 2.8v13.4M12 7h4M12 10h4"/>'),
};
export const SELECTABLE = [
  "function", "text.book.closed.fill", "leaf.fill", "atom",
  "globe.europe.africa.fill", "building.columns.fill", "testtube.2", "desktopcomputer",
  "terminal.fill", "character.book.closed.fill", "paintpalette.fill", "music.note",
  "chart.line.uptrend.xyaxis", "brain.head.profile", "scale.3d", "lightbulb.max.fill",
  "sparkles", "cross.case.fill", "figure.run", "briefcase.fill",
  "books.vertical.fill", "pencil.and.ruler.fill", "map.fill", "waveform.path.ecg",
];

// the app's built-in subjects: iOS system colours in dark mode, and their symbols
export const BUILT_IN = {
  Math: { color: "#0091ff", icon: "function" },
  Physics: { color: "#db34f2", icon: "atom" },
  History: { color: "#ff9230", icon: "book" },
  Biology: { color: "#30d158", icon: "leaf" },
  Literature: { color: "#ff375f", icon: "text.book.closed" },
  Geography: { color: "#1fc29e", icon: "globe.europe.africa.fill" },
  Chemistry: { color: "#f2b829", icon: "testtube.2" },
  "Computer Science": { color: "#5775ff", icon: "desktopcomputer" },
  Languages: { color: "#fa7366", icon: "character.bubble.fill" },
};

export function suggestIcon(name) {
  const n = name.toLowerCase();
  const map = [
    [["math", "algebra", "geometry", "calculus", "matek", "matematika"], "function"],
    [["literature", "reading", "poetry", "irodalom"], "text.book.closed.fill"],
    [["biology", "ecology", "botany", "biológia"], "leaf.fill"],
    [["physics", "mechanics", "fizika"], "atom"],
    [["geography", "earth", "geology", "földrajz"], "globe.europe.africa.fill"],
    [["history", "civilization", "történelem"], "building.columns.fill"],
    [["chemistry", "chemical", "kémia"], "testtube.2"],
    [["computer", "coding", "programming", "informatics", "software", "informatika"], "terminal.fill"],
    [["english", "german", "spanish", "french", "language", "angol", "német", "nyelv"], "character.book.closed.fill"],
    [["art", "design", "drawing", "rajz"], "paintpalette.fill"],
    [["music", "piano", "guitar", "ének", "zene"], "music.note"],
    [["economics", "finance", "business"], "chart.line.uptrend.xyaxis"],
    [["psychology", "neuroscience"], "brain.head.profile"],
    [["law", "politics"], "scale.3d"],
    [["philosophy", "ethics"], "lightbulb.max.fill"],
    [["astronomy", "space"], "sparkles"],
    [["medicine", "health", "anatomy"], "cross.case.fill"],
    [["sport", "physical education", "fitness", "pe", "tesi"], "figure.run"],
  ];
  const hit = map.find(([words]) => words.some((w) => n.includes(w)));
  if (hit) return hit[1];
  const seed = [...name].reduce((s, c) => s + c.codePointAt(0), 0);
  return SELECTABLE[seed % SELECTABLE.length];
}

// iOS freshened its system colours; one picked before that shows today's shade
const SHADES = { "#0a84ff": "#0091ff", "#bf5af2": "#db34f2", "#ff9f0a": "#ff9230", "#64d2ff": "#3cd3fe", "#ffd60a": "#ffd600" };
const today = (color) => SHADES[String(color).toLowerCase()] || color;

// a subject's colour and icon: the student's choice, else the app's
const overrides = () => D.store.get("session.subjectStyle", {});
export function subjectStyle(name) {
  const key = String(name || "");
  const own = overrides()[key];
  const base = BUILT_IN[key] || { color: D.subjectInfo(key).color || "#b59ce3", icon: suggestIcon(key || "?") };
  return { color: today(own?.color || base.color), icon: own?.icon || base.icon };
}
export function setSubjectStyle(name, style) {
  D.store.set("session.subjectStyle", { ...overrides(), [name]: style });
}
export const symbolSvg = (icon) => SYMBOLS[icon] || SYMBOLS["books.vertical.fill"];
export const subjectSymbol = (name) => symbolSvg(subjectStyle(name).icon);
export const isBuiltIn = (name) => Boolean(BUILT_IN[name]);

// "Subject" in a form: the chosen one shows its icon beside its name, as the
// app's menu Picker does. The real select lies over it, unseen.
const safe = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const chosenSubject = (name, none) => name ? `${subjectSymbol(name)}<span>${safe(name)}</span>` : `<span>${safe(none)}</span>`;
export function subjectRow(attrs, chosen, { none = "", names = D.allSubjects().map((s) => s.name) } = {}) {
  const now = names.find((n) => n.toLowerCase() === String(chosen || "").toLowerCase()) || (none ? "" : names[0]);
  return `<label class="fg-row fg-subj"><span>Subject</span><span class="fg-now" data-none="${safe(none)}" aria-hidden="true">${chosenSubject(now, none)}</span>
    <select ${attrs} aria-label="Subject">${none ? `<option value="">${safe(none)}</option>` : ""}${names.map((n) => `<option value="${safe(n)}" ${n === now ? "selected" : ""}>${safe(n)}</option>`).join("")}</select></label>`;
}
// the same for a type or a priority: options is { value: { label, icon } }
const picks = {};
const chosenPick = (o) => `${o.icon || ""}<span>${safe(o.label)}</span>`;
export function pickRow(label, attrs, options, chosen) {
  picks[label] = options;
  return `<label class="fg-row fg-subj"><span>${label}</span><span class="fg-now" data-pick="${label}" aria-hidden="true">${chosenPick(options[chosen])}</span>
    <select ${attrs} aria-label="${label}">${Object.entries(options).map(([k, o]) => `<option value="${k}" ${k === chosen ? "selected" : ""}>${safe(o.label)}</option>`).join("")}</select></label>`;
}
if (typeof document !== "undefined") document.addEventListener("change", (e) => {
  const now = e.target.matches?.(".fg-subj select") && e.target.previousElementSibling;
  if (!now) return;
  const own = picks[now.dataset.pick]?.[e.target.value];
  now.innerHTML = own ? chosenPick(own) : chosenSubject(e.target.value, now.dataset.none);
});

// ======================================================================
// Event types (StudyCalendarEvent.EventType)
// ======================================================================
const QMARK = svg('<circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.4v.6M12 16.6h.01"/>');
// (drawn past its box, as SF's cap stands wider than its other symbols)
const CAP = '<svg viewBox="1.8 1 20.4 20.4" style="overflow:visible" aria-hidden="true"><path class="f" d="M10.6.6.9 5.3c-1 .5-1 1.4 0 1.9l9.7 4.8c.9.4 1.9.4 2.8 0l9.7-4.8c1-.5 1-1.4 0-1.9L13.4.6a3.2 3.2 0 0 0-2.8 0Z"/><path class="f" d="M6.3 11.4 10 13.3c1.3.6 2.7.6 4 0l6.6-3.3v5.1c0 .6-.2 1-.7 1.3-2.4 1.5-5 2.2-7.9 2.2-2 0-3.9-.4-5.7-1.1zM3.2 9.9l.8.4v5l-.8-1.2z"/><path class="cut" style="stroke-width:1.2;fill:none" d="M12.2 6.1 5.1 9.6"/><path style="stroke-width:1.1" d="M5.1 10v8"/><rect class="f" x="3.7" y="17" width="2.7" height="5" rx="1.2"/></svg>';
export const EVENT_TYPES = {
  exam: { label: "Exam", icon: CAP, color: "#ff9230", test: true },
  quiz: { label: "Quiz", icon: QMARK, color: "#ffd600", test: true },
  oral: { label: "Oral check", icon: svg('<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c0-3.6 2.9-6 6.5-6 1.3 0 2.4.3 3.4.8"/><path d="m14.5 18 2.2 2.2 4-4.2"/>'), color: "#ff375f", test: true },
  presentation: { label: "Presentation", icon: svg('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8.5 20h7M7.5 12l3-3 2.2 2 3.8-4"/>'), color: "#b59ce3", test: true },
  assignment: { label: "Assignment", icon: svg('<path class="f" d="M7.5 3H14v5.5h5V18.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18.5v-13A2.5 2.5 0 0 1 7.5 3Z"/><path class="cut" d="M8.5 12.5h7M8.5 16h5"/>'), color: "#ff375f" },
  event: { label: "Class event", icon: svg('<circle class="f" cx="9" cy="8.5" r="3.2"/><path class="f" d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5z"/><path d="M16 5.8a3.2 3.2 0 0 1 0 5.7M17.8 14c2 .8 3.2 2.6 3.2 5"/>'), color: "#b59ce3" },
  study: { label: "Study session", icon: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>'), color: "#3cd3fe" },
};
// a test saved without a type is an exam, unless its title says otherwise
export function eventType(t) {
  if (EVENT_TYPES[t?.type]) return EVENT_TYPES[t.type];
  const title = String(t?.title || "").toLowerCase();
  if (/quiz/.test(title)) return EVENT_TYPES.quiz;
  if (/present/.test(title)) return EVENT_TYPES.presentation;
  if (/\boral\b/.test(title)) return EVENT_TYPES.oral;
  return EVENT_TYPES.exam;
}
