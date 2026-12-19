// Everything Session remembers, kept in this browser only (localStorage).
// Works without storage too (private window): it just forgets on reload.
import { SAMPLE } from "./engine.js";

export const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* not saved, still works */ }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch { /* fine */ }
  },
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Days are plain "YYYY-MM-DD" strings in local time.
export function dayString(offset = 0, from = new Date()) {
  const d = new Date(from);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
export const today = () => dayString(0);
export const toDate = (day) => new Date(`${day}T12:00:00`);
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 86400000);
export const weekdayShort = (day) => toDate(day).toLocaleDateString("en-GB", { weekday: "short" });
export const weekdayLong = (day) => toDate(day).toLocaleDateString("en-GB", { weekday: "long" });
export const niceDate = (day) => toDate(day).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

export function relativeDay(day) {
  const d = daysBetween(today(), day);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  if (d < 0) return `${-d} days ago`;
  if (d < 7) return `on ${weekdayLong(day)}`;
  return `in ${d} days`;
}

// ---------- collections ----------
const list = (key) => ({
  all: () => store.get(key, []),
  save: (items) => store.set(key, items),
  add(item) { const items = store.get(key, []); items.push(item); store.set(key, items); return item; },
  update(id, change) {
    const items = store.get(key, []);
    const item = items.find((i) => i.id === id);
    if (item) Object.assign(item, change);
    store.set(key, items);
    return item;
  },
  remove(id) { store.set(key, store.get(key, []).filter((i) => i.id !== id)); },
});

export const cards = list("session.cards");      // {id, question, answer, context, topic, due, interval}
export const log = list("session.log");          // {id, day, seconds, kind, task, explain, nextStep, mood, parked}
export const library = list("session.library");  // {id, title, text, created}
export const tasks = list("session.tasks");      // {id, title, subject, due, done}
export const tests = list("session.tests");      // {id, title, subject, date}
export const wins = list("session.wins");        // {id, text, day}
export const reviews = list("session.reviews");  // {day, right, total}

export const settings = {
  goal: () => store.get("session.goal", 20),
  setGoal: (m) => store.set("session.goal", m),
  onboarded: () => store.get("session.onboarded", false),
  setOnboarded: () => store.set("session.onboarded", true),
};

// ---------- helpers ----------
export function addToLibrary(title, lines) {
  const text = lines.join("\n");
  const items = library.all();
  const existing = items.find((i) => i.text === text);
  if (existing) return existing;
  return library.add({ id: uid(), title: title || "My notes", text, created: today() });
}

export function addCards(prompts, topic, rememberedIds = new Set(), missedIds = new Set()) {
  const items = cards.all();
  const seen = new Set(items.map((c) => c.question.toLowerCase()));
  let added = 0;
  for (const p of prompts) {
    if (seen.has(p.question.toLowerCase())) continue;
    const days = rememberedIds.has(p.id) && !missedIds.has(p.id) ? 2 : 1;
    items.push({ id: uid(), question: p.question, answer: p.answer, context: p.context, topic, due: dayString(days), interval: days });
    seen.add(p.question.toLowerCase());
    added += 1;
  }
  cards.save(items);
  return added;
}

export const dueCards = () => cards.all().filter((c) => c.due <= today());

export function logSession(entry) {
  return log.add({ id: uid(), day: today(), seconds: 0, kind: "focus", parked: 0, ...entry });
}

export const minutesOn = (day) => Math.round(log.all().filter((e) => e.day === day).reduce((s, e) => s + (e.seconds || 0), 0) / 60);

export function streak() {
  const days = new Set(log.all().map((e) => e.day));
  let count = 0;
  let offset = days.has(today()) ? 0 : -1; // today still counts until it's over
  while (days.has(dayString(offset))) { count += 1; offset -= 1; }
  return count;
}

export function weekDays() {
  // Monday to Sunday of this week
  const now = new Date();
  const mondayOffset = -((now.getDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, i) => dayString(mondayOffset + i));
}

// ---------- sample week: made-up notes, cards and plans to try everything ----------
const SAMPLE_NOTES = [
  // the same page as The First Two Minutes, so it isn't saved twice
  { title: "Forces and motion", text: SAMPLE.transcript.join("\n") },
  {
    title: "The Industrial Revolution",
    text: [
      "The Industrial Revolution",
      "It began in Britain around 1760.",
      "Steam engines powered the first factories.",
      "Railways carried coal and goods across the country.",
      "Cities grew fast as people moved to find work.",
      "Factory work was long and children often worked too.",
      "New laws later limited working hours for children.",
      "The revolution spread to Europe and the United States.",
    ].join("\n"),
  },
];

export function loadSampleWeek() {
  const tag = { sample: true };
  const lib = library.all();
  for (const n of SAMPLE_NOTES) {
    if (!lib.some((l) => l.text === n.text)) lib.push({ id: uid(), title: n.title, text: n.text, created: dayString(-3), ...tag });
  }
  library.save(lib);

  const friday = weekDays()[4] >= today() ? weekDays()[4] : dayString(4);
  tests.save([...tests.all(), { id: uid(), title: "Physics test", subject: "Physics", date: friday, ...tag }]);
  tasks.save([
    ...tasks.all(),
    { id: uid(), title: "Read the forces notes once", subject: "Physics", due: today(), done: false, ...tag },
    { id: uid(), title: "History essay plan", subject: "History", due: today(), done: false, ...tag },
    { id: uid(), title: "Maths homework, page 42", subject: "Maths", due: dayString(1), done: false, ...tag },
    { id: uid(), title: "Revise the steam engine timeline", subject: "History", due: dayString(2), done: false, ...tag },
    { id: uid(), title: "Bring the lab report", subject: "Physics", due: dayString(-1), done: true, ...tag },
  ]);

  cards.save([
    ...cards.all(),
    { id: uid(), question: "First law: _____ keeps an object still or in motion.", answer: "inertia", context: "First law: inertia keeps an object still or in motion.", topic: "Forces and motion", due: today(), interval: 1, ...tag },
    { id: uid(), question: "Second law: force equals mass times _____.", answer: "acceleration", context: "Second law: force equals mass times acceleration.", topic: "Forces and motion", due: today(), interval: 2, ...tag },
    { id: uid(), question: "_____ engines powered the first factories.", answer: "Steam", context: "Steam engines powered the first factories.", topic: "The Industrial Revolution", due: today(), interval: 1, ...tag },
    { id: uid(), question: "Railways carried _____ and goods across the country.", answer: "coal", context: "Railways carried coal and goods across the country.", topic: "The Industrial Revolution", due: dayString(2), interval: 2, ...tag },
  ]);

  const past = [
    [-6, 600, "Maths homework", "How to factor a quadratic", 4],
    [-5, 1500, "History reading", "Why railways mattered", 3],
    [-4, 120, "Forces and motion", "", 4, "two-minutes"],
    [-3, 900, "Physics practice questions", "F = ma with units", 5],
    [-1, 1500, "Essay outline", "My three main arguments", 4],
  ];
  log.save([
    ...log.all(),
    ...past.map(([d, seconds, task, explain, mood, kind]) => ({
      id: uid(), day: dayString(d), seconds, kind: kind || "focus", task, explain, nextStep: "", mood, parked: d % 2 ? 1 : 0, ...tag,
    })),
  ]);
  wins.save([...wins.all(), { id: uid(), text: "Finished the lab report a day early", day: dayString(-2), ...tag }]);
  reviews.save([...reviews.all(), { day: dayString(-2), right: 3, total: 4, ...tag }]);
  store.set("session.sampleLoaded", true);
}

export function clearSampleWeek() {
  for (const c of [cards, log, library, tasks, tests, wins, reviews]) c.save(c.all().filter((i) => !i.sample));
  store.set("session.sampleLoaded", false);
}

export const sampleLoaded = () => store.get("session.sampleLoaded", false);

export function resetEverything() {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith("session.")).forEach((k) => localStorage.removeItem(k));
  } catch { /* nothing stored */ }
}
