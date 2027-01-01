// Everything Session remembers, kept in this browser only (localStorage).
// Works without storage too (private window): it just forgets on reload.
import { SAMPLE, normalized } from "./engine.js";
import { allPictures, setPictures } from "./pictures.js";
import { COURSES, courseById, languageProgress as pathProgress, newWordCard, newWordsPerDay, isSkipped } from "./courses.js";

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
// 1 = Monday … 7 = Sunday
export const isoWeekday = (day) => ((toDate(day).getDay() + 6) % 7) + 1;
export const minutesToClock = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const clockToMinutes = (t) => { const [h, m] = String(t).split(":").map(Number); return (h || 0) * 60 + (m || 0); };
export const nowMinutes = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

export function relativeDay(day) {
  const d = daysBetween(today(), day);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  if (d < 0) return `${-d} days ago`;
  if (d < 7) return `on ${weekdayLong(day)}`;
  return `in ${d} days`;
}

// ---------- subjects (the app's built-in ones) ----------
export const SUBJECTS = [
  { name: "Math", emoji: "📐", color: "#0091ff" },
  { name: "Physics", emoji: "⚛️", color: "#db34f2" },
  { name: "History", emoji: "📜", color: "#ff9230" },
  { name: "Biology", emoji: "🌿", color: "#30d158" },
  { name: "Literature", emoji: "📕", color: "#ff375f" },
  { name: "Geography", emoji: "🌍", color: "#1fc29e" },
  { name: "Chemistry", emoji: "🧪", color: "#f2b829" },
  { name: "Computer Science", emoji: "💻", color: "#5775ff" },
  { name: "Languages", emoji: "💬", color: "#fa7366" },
];
export const customSubjects = () => store.get("session.subjects", []);
export const allSubjects = () => [...SUBJECTS, ...customSubjects().filter((c) => !SUBJECTS.some((s) => s.name.toLowerCase() === c.name.toLowerCase()))];
export function addSubject(name) {
  const clean = name.trim().slice(0, 30);
  if (!clean || allSubjects().some((s) => s.name.toLowerCase() === clean.toLowerCase())) return null;
  const colors = ["#ff6fa8", "#5b8cff", "#ffb340", "#1fc29e", "#a46bff", "#fa7366"];
  const item = { name: clean, emoji: "📘", color: colors[customSubjects().length % colors.length] };
  store.set("session.subjects", [...customSubjects(), item]);
  return item;
}
export const subjectInfo = (name) => allSubjects().find((s) => s.name.toLowerCase() === String(name || "").toLowerCase()) || { name: name || "", emoji: "📘", color: "#8db6ff" };

// guesses a page's subject from its words, like the app does after The First Two Minutes
export const guessSubject = (text) => wordsSay(text)[0];

// Hungarian puts its endings on the word, so these are looked for at its start
const HUNGARIAN_STEMS = {
  Math: "egyenlet függvény háromszög szögfüggv kerület törtszám többszörös gyökvon koordinát mértan hatvány",
  Physics: "sebesség gyorsulás tehetetlenség energi áramerősség feszültség lendület súrlód gravitáci munkavégz",
  History: "forradalom forradalm háború szerződés kormány miniszterelnök király birodalom birodalm trianon szovjet kommunist parlament csata csatá honfoglal történel század császár jobbágy szabadságharc diktatúr",
  Biology: "sejtek sejtmag fehérj szövet enzim fotoszint élőlény kromoszóm baktérium",
  Literature: "költő költemény regény novell elbeszél verssor versszak ballad drám",
  Geography: "éghajlat kontinens népesség hegység domborzat csapadék tengerpart földrész lemeztekton",
  Chemistry: "molekul vegyület kémiai oldat elektron reakció savas lúgos periódusos",
  "Computer Science": "algoritmus programoz adatbázis",
};

// the subject a text is about, and how many of its words say so
function wordsSay(text, own = []) {
  const t = text.toLowerCase();
  const found = new Set(t.split(/[^\p{L}]+/u));
  const all = [...found];
  const keywords = [
    ["Math", ["equation", "algebra", "function", "theorem", "integral", "derivative", "triangle", "angle", "math", "maths", "matematika", "matek", "egyenlet", "háromszög"]],
    ["Physics", ["force", "energy", "velocity", "newton", "gravity", "inertia", "physics", "fizika", "erő", "sebesség"]],
    ["History", ["war", "empire", "revolution", "king", "treaty", "century", "napoleon", "history", "történelem", "töri", "háború"]],
    ["Biology", ["cell", "mitosis", "dna", "organism", "photosynthesis", "biology", "biológia", "sejt"]],
    ["Literature", ["poem", "novel", "author", "character", "literature", "irodalom", "vers", "regény"]],
    ["Geography", ["climate", "river", "continent", "population", "geography", "földrajz"]],
    ["Chemistry", ["atom", "molecule", "reaction", "acid", "element", "chemistry", "kémia"]],
    ["Computer Science", ["algorithm", "code", "program", "variable", "array", "informatika"]],
    ["Languages", ["spanish", "french", "german", "vocabulary", "languages"]],
  ];
  let best = ["", 0];
  for (const name of own) if (!keywords.some((k) => k[0] === name)) keywords.push([name, [name.toLowerCase()]]);
  for (const [name, words] of keywords) {
    if (own.length && !own.includes(name)) continue;
    // whole words: "making" isn't about a king
    const hits = words.filter((w) => found.has(w) || found.has(`${w}s`)).length + (name === "Languages" && / [–-] the /.test(t) ? 1 : 0)
      + (HUNGARIAN_STEMS[name] || "").split(" ").filter((s) => s && !words.includes(s) && all.some((w) => w.startsWith(s))).length;
    if (hits > best[1]) best = [name, hits];
  }
  return best;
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

export const cards = list("session.cards");         // {id, question, answer, context, topic, subject, due, interval, language?, reviewCount?, lastReviewed?}
export const log = list("session.log");             // {id, day, seconds, kind, task, subject, explain, nextStep, mood, parked}
const saved = list("session.library");                // {id, title, subject, text, created, createdAt}
export const library = { ...saved, add: (item) => saved.add({ createdAt: new Date().toISOString(), ...item }) };
export const tasks = list("session.tasks");         // {id, title, subject, due, done, minutes}
export const tests = list("session.tests");         // {id, title, subject, date, time, room, details, result}
export const timetable = list("session.timetable"); // {id, day 1–5, start, end (minutes), subject, room}
export const wins = list("session.wins");           // {id, text, day}
export const reviews = list("session.reviews");     // {day, right, total}

export const settings = {
  goal: () => Math.max(15, store.get("session.goal", 120)),  // the app starts at 120
  setGoal: (m) => {
    store.set("session.goal", m);
    store.set("session.goalHistory", { ...store.get("session.goalHistory", {}), [today()]: m });
  },
  // the goal that was set that day, so a past day isn't measured with today's (goalMinutes(on:) in the app)
  goalOn: (day) => Math.max(15, store.get("session.goalHistory", {})[day] ?? settings.goal()),
  onboarded: () => store.get("session.onboarded", false),
  setOnboarded: () => store.set("session.onboarded", true),
};

// ---------- helpers ----------
// file: it's one of the subject's materials, not a note (saveText in the app)
export function addToLibrary(title, lines, subject = "", file = false) {
  const text = lines.join("\n");
  const existing = library.all().find((i) => i.text === text);
  if (existing) return existing;
  return library.add({ id: uid(), title: title || "My notes", subject: subject || guessSubject(text), text, created: today(), ...(file ? { file: true } : {}) });
}

// A due date moved earlier if it would miss the test: to the day before.
// tonight: cards made today for a test tomorrow are ready again tonight.
export function dueBefore(due, testDate, tonight = false) {
  if (!testDate) return due;
  const last = dayString(-1, toDate(testDate));
  return due > last && (tonight ? today() <= last : today() < last) ? last : due;
}

export function addCards(prompts, topic, rememberedIds = new Set(), missedIds = new Set(), subject = "", testDate = null) {
  const items = cards.all();
  const key = (c) => `${c.subject || ""}|${c.question.toLowerCase()}`;
  const seen = new Set(items.map(key));
  let added = 0;
  for (const p of prompts) {
    const own = key({ subject, question: p.question });
    if (seen.has(own)) continue;
    const days = rememberedIds.has(p.id) && !missedIds.has(p.id) ? 2 : 1;
    items.push({ id: uid(), question: p.question, answer: p.answer, context: p.context, topic, subject, due: dueBefore(dayString(days), testDate, true), interval: days, ...(p.language ? { language: p.language } : {}), ...(testDate ? { testDate } : {}) });
    seen.add(own);
    added += 1;
  }
  cards.save(items);
  return added;
}

export const dueCards = () => cards.all().filter((c) => c.due <= today());

// Like the app's ReviewSchedule: right the first time doubles the gap, right
// after a miss keeps it, missed twice starts again from one day.
const nextGap = (card, outcome) => (outcome === "firstTry" ? Math.max(1, (card.interval || 0) * 2) : outcome === "afterMiss" ? Math.max(1, card.interval || 0) : 1);
/** the day a card would be back after this answer; with a test coming, the last review lands the day before it */
export const nextDue = (card, outcome) => dueBefore(dayString(nextGap(card, outcome)), card.testDate);

export function recordReview(id, outcome) {
  const items = cards.all();
  const card = items.find((c) => c.id === id);
  if (!card) return null;
  const due = nextDue(card, outcome);
  card.interval = nextGap(card, outcome);
  card.reviewCount = (card.reviewCount || 0) + 1;
  card.lastReviewed = today();
  card.due = due;
  if (card.testDate && today() >= card.testDate) delete card.testDate; // the test is over: back to the usual gaps
  delete card.isNew;
  cards.save(items);
  if (!card.language) addCardDay();
  return card;
}

// Practice on a language path (LanguageProgress.record in the app): only a
// skipped word or one that's back gets a new date when it was right, so
// practising more doesn't push the others away. A word missed is back tomorrow.
export function recordPractice(id, outcome) {
  const card = cards.all().find((c) => c.id === id);
  if (!card) return;
  if (outcome !== "firstTry") recordReview(id, "missed");
  else if (isSkipped(card) || card.due <= today()) recordReview(id, outcome);
  cards.update(id, { lastReviewed: today(), heardAt: new Date().toISOString() });
}

// after a talk-through that didn't go well: back tomorrow, from a gap of one day
export function bringBackTomorrow(ids) {
  if (!ids.length) return;
  const items = cards.all();
  for (const c of items) if (ids.includes(c.id)) { c.due = c.due < dayString(1) ? c.due : dayString(1); c.interval = 1; }
  cards.save(items);
}

export function logSession(entry) {
  return log.add({ id: uid(), day: today(), at: new Date().toISOString(), seconds: 0, kind: "focus", parked: 0, ...entry });
}

// A session counts in whole minutes, a started one as a full one, on every
// page (as the app credits them).
export const minutesOf = (e) => Math.max(1, Math.ceil((e.seconds || 0) / 60));
export const sumMinutes = (entries) => entries.reduce((s, e) => s + minutesOf(e), 0);

// Taking an entry out of the journal doesn't undo the time that was studied:
// the day, the totals and the streak keep it (DailyProgress in the app).
const kept = list("session.focusKept");             // {id, day, seconds, sample?}
const keep = (entries) => kept.save([...kept.all(), ...entries.map(({ id, day, seconds, sample }) => ({ id, day, seconds, ...(sample ? { sample } : {}) }))]);
const focusRecord = () => [...log.all(), ...kept.all()];
export function removeSession(id) {
  keep(log.all().filter((e) => e.id === id));
  log.remove(id);
}
export const minutesOn = (day) => sumMinutes(focusRecord().filter((e) => e.day === day));
// everything the student has done, not the sample week's made-up sessions
export function focusTotals() {
  const own = focusRecord().filter((e) => !e.sample);
  return { sessions: own.length, minutes: sumMinutes(own) };
}

export function weekDays() {
  // Monday to Sunday of this week
  const now = new Date();
  const mondayOffset = -((now.getDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, i) => dayString(mondayOffset + i));
}

/** Where a note seems to belong: what its words clearly say, or the class that's on right now (or ended up to ten minutes ago). */
export function suggestSubject(text) {
  const now = nowMinutes(), day = isoWeekday(today());
  const names = allSubjects().map((s) => s.name);
  const known = (name) => names.find((n) => n.toLowerCase() === String(name || "").toLowerCase()) || "";
  const current = timetable.all().find((c) => c.day === day && c.start <= now && now <= c.end + 10);
  const [best, hits] = wordsSay(text, names);
  return hits > 1 ? best : known(current?.subject) || best;
}

// written by SESSION, not by the student: plans, outlines and answers
const isGenerated = (title) => /^(Smart Outline|Study Coach Note|Autopilot|Exam Rescue|Teach Back|Mission Exit Ticket|Study Pack|Coach: )/.test(String(title || "").replace(/-/g, " "));
// Newest notes for a subject (for class warm-ups). What SESSION wrote doesn't
// count: it isn't the student's page.
export const notesFor = (subject) => library.all().filter((n) => n.subject && n.subject.toLowerCase() === String(subject).toLowerCase()
  && !isGenerated(n.title) && String(n.text || "").trim())
  .sort((a, b) => String(a.created || "").localeCompare(String(b.created || ""))).pop() || null;

// The next class: later today first, then the coming school days
export function nextClass() {
  const classes = timetable.all();
  if (!classes.length) return null;
  const now = nowMinutes();
  for (let offset = 0; offset <= 7; offset++) {
    const day = dayString(offset);
    const weekday = isoWeekday(day);
    const todays = classes.filter((c) => c.day === weekday && (offset > 0 || c.end > now)).sort((a, b) => a.start - b.start);
    if (!todays.length) continue;
    const c = todays[0];
    let when;
    if (offset === 0) {
      const left = c.start - now;
      when = left <= 0 ? "On now" : left < 60 ? `Starts in ${left} minute${left === 1 ? "" : "s"}` : `Today at ${minutesToClock(c.start)}`;
    } else when = `${offset === 1 ? "Tomorrow" : weekdayLong(day)} at ${minutesToClock(c.start)}`;
    return { ...c, date: day, when };
  }
  return null;
}

// one class on one day: a second lesson of the same subject has its own warm-up
export const warmedUp = (lesson, date) => store.get("session.warmups", []).includes(`${lesson}|${date}`);
export const markWarmedUp = (lesson, date) => store.set("session.warmups", [...store.get("session.warmups", []).slice(-30), `${lesson}|${date}`]);

// ---------- the sample week: the same made-up week as the app ----------
const SAMPLE_TIMES = ["8:00-8:45", "8:55-9:40", "9:50-10:35", "10:45-11:30", "11:40-12:25", "12:35-13:20"];
const SAMPLE_CLASSES = [
  [["Math", "12"], ["Physics", "Lab 2"], ["History", "7"], ["Literature", "12"], ["Geography", "5"], ["PE", "Gym"]],
  [["Chemistry", "Lab 1"], ["Math", "12"], ["Computer Science", "3"], ["History", "7"], ["Literature", "12"], ["", ""]],
  [["Physics", "Lab 2"], ["Geography", "5"], ["Math", "12"], ["PE", "Gym"], ["Chemistry", "Lab 1"], ["Literature", "12"]],
  [["History", "7"], ["Computer Science", "3"], ["Physics", "Lab 2"], ["Math", "12"], ["Geography", "5"], ["", ""]],
  [["Literature", "12"], ["Chemistry", "Lab 1"], ["Math", "12"], ["Physics", "Lab 2"], ["Computer Science", "3"], ["PE", "Gym"]],
];

export function sampleTimetable(tag = {}) {
  const times = SAMPLE_TIMES.map((r) => r.split("-").map(clockToMinutes));
  const entries = [];
  SAMPLE_CLASSES.forEach((lessons, d) => lessons.forEach(([subject, room], lesson) => {
    if (!SUBJECTS.some((s) => s.name === subject)) return; // like the app: no subject, no class (PE)
    entries.push({ id: uid(), day: d + 1, start: times[lesson][0], end: times[lesson][1], subject, room, ...tag });
  }));
  return entries;
}

// the next such weekday after today (1 = Monday … 7 = Sunday)
function nextWeekday(weekday) {
  const current = isoWeekday(today());
  let ahead = (weekday - current + 7) % 7;
  if (ahead === 0) ahead = 7;
  return dayString(ahead);
}

const SAMPLE_NOTES = [
  {
    title: "The French Revolution (test Tuesday)", subject: "History", created: -3,
    body: [
      "The revolution began in 1789, when people in Paris stormed the Bastille.",
      "France was deep in debt and bread had become very expensive.",
      "King Louis XVI called the Estates-General to raise more money.",
      "The Third Estate declared itself the National Assembly.",
      "The Declaration of the Rights of Man said all citizens are equal.",
      "In 1792 France became a republic.",
      "The Terror began in 1793, and thousands were executed.",
      "Napoleon took power in 1799, and the revolution ended.",
      "Remember: 1789 Bastille, 1792 republic, 1799 Napoleon",
    ],
  },
  {
    title: "Spanish words: food (quiz Friday)", subject: "Languages", created: -2,
    body: [
      "la fresa – the strawberry", "la naranja – the orange", "el pescado – the fish", "la carne – the meat",
      "el azúcar – the sugar", "la sal – the salt", "el tomate – the tomato",
    ],
  },
  {
    title: "Triangles", subject: "Math", created: -4,
    body: [
      "The angles of a triangle always add up to 180 degrees.",
      "A right angle is exactly 90 degrees.",
      "In a right triangle, a² + b² = c² (Pythagoras).",
      "The longest side of a right triangle is the hypotenuse.",
      "An equilateral triangle has three equal sides and three equal angles.",
    ],
  },
  { title: "Forces and motion", subject: "Physics", created: -5, body: SAMPLE.transcript.slice(1), titleLine: SAMPLE.transcript[0] },
];

export function loadSampleWeek() {
  clearSampleWeek(); // never twice
  const tag = { sample: true };

  library.save([...library.all(), ...SAMPLE_NOTES.map((n) => ({
    id: uid(), title: n.title, subject: n.subject, created: dayString(n.created),
    text: [n.titleLine || n.title, ...n.body].join("\n"), ...tag,
  }))]);

  const tuesday = nextWeekday(2);
  const cardList = [
    { question: "The French Revolution began in _____.", answer: "1789", subject: "History", topic: "The French Revolution", due: dayString(0), interval: 1, reviewCount: 1, lastReviewed: dayString(-1), testDate: tuesday },
    { question: "In 1789 people in Paris stormed the _____.", answer: "Bastille", subject: "History", topic: "The French Revolution", due: dayString(0), interval: 1, reviewCount: 1, lastReviewed: dayString(-1), testDate: tuesday },
    { question: "Napoleon took power in _____.", answer: "1799", subject: "History", topic: "The French Revolution", due: dayString(1), interval: 2, reviewCount: 2, lastReviewed: dayString(-1), testDate: tuesday },
    { question: "The angles of a triangle add up to _____ degrees.", answer: "180", subject: "Math", topic: "Triangles", due: dayString(0), interval: 2, reviewCount: 2, lastReviewed: dayString(-2) },
  ];
  // Spanish: the first unit known, three words of the second being learned (like the app)
  const spanish = courseById("es");
  const words = [
    ...spanish.units[0].words.map((w, i) => newWordCard(spanish, w, dayString(3 + (i % 4)), { interval: 8, reviewCount: 3, lastReviewed: dayString(-(i % 3) - 2) })),
    ...spanish.units[1].words.slice(0, 3).map((w, i) => newWordCard(spanish, w, dayString(i === 2 ? 1 : 0), { interval: 1, reviewCount: 1, lastReviewed: dayString(-1) })),
  ];
  cards.save([...cards.all(), ...cardList.map((c) => ({ id: uid(), context: c.question.replace("_____", c.answer), ...c, ...tag })), ...words.map((c) => ({ id: uid(), ...c, ...tag }))]);

  // four days of words in a row before today (the old streak is kept to put back)
  const practised = languageDays();
  store.set("session.languageDaysBackup", practised);
  const madeUp = [1, 2, 3, 4].map((n) => dayString(-n)).filter((d) => !practised.includes(d));
  store.set("session.languageDaysSample", madeUp);
  store.set("session.languageDays", [...practised, ...madeUp].sort().slice(-KEPT_DAYS));

  tests.save([
    ...tests.all(),
    { id: uid(), title: "French Revolution test", type: "exam", subject: "History", date: tuesday, time: "08:00", room: "7", details: "Chapter 4: from 1789 to Napoleon.", ...tag },
    { id: uid(), title: "Spanish quiz: food", type: "quiz", subject: "Languages", date: nextWeekday(5), time: "08:00", room: "", details: "The food words.", ...tag },
    // last week's quiz, so Home asks how it went
    { id: uid(), title: "Math quiz: angles", subject: "Math", date: dayString(-1), time: "09:00", room: "12", details: "", ...tag },
  ]);

  tasks.save([
    ...tasks.all(),
    { id: uid(), title: "Read the French Revolution notes once", subject: "History", minutes: 15, due: dayString(0), time: "17:00", done: false, ...tag },
    { id: uid(), title: "Five triangle problems", subject: "Math", minutes: 25, due: dayString(0), time: "16:00", done: true, ...tag },
    { id: uid(), title: "Today’s Spanish words", subject: "Languages", minutes: 5, due: dayString(0), time: "19:00", done: false, ...tag },
    { id: uid(), title: "Physics lab report", subject: "Physics", minutes: 40, due: dayString(2), time: "20:00", kind: "homework", done: false, ...tag },
  ]);

  // a timetable only if there isn't one: two would clash
  if (!timetable.all().length) timetable.save(sampleTimetable(tag));

  // a few days of focus, so Progress has a week to show (two began with The First Two Minutes)
  const plan = [
    [6, 15, "Math", "Angles", "focus", 4, 3, 1],
    [5, 25, "History", "French Revolution notes", "focus", 4, 2, 2],
    [4, 10, "Languages", "Spanish words", "two-minutes", 3, 3, 0],
    [3, 30, "Physics", "Forces and motion", "focus", 4, 2, 3],
    [2, 20, "History", "French Revolution notes", "two-minutes", 3, 3, 1],
    [1, 25, "Math", "Five triangle problems", "focus", 3, 1, 0],
    [1, 5, "Languages", "Spanish words", "focus", 2, 1, 0],
  ];
  log.save([...log.all(), ...plan.map(([ago, minutes, subject, task, kind, before, after, parked]) => ({
    id: uid(), day: dayString(-ago), at: `${dayString(-ago)}T17:00:00`, seconds: minutes * 60, kind, task, subject, explain: "", nextStep: "", mood: 6 - after, stressBefore: before, stressAfter: after, parked, ...tag,
  }))]);

  store.set("session.sampleLoaded", true);
}

// Recognises what was made from the sample week while it was in: one of its
// titles (or a test of it, like "Practice exam: French Revolution test"), or a
// sentence that is mostly words from one of its notes. Short or loose matches
// don't count, so her own work on the same subjects stays. The Forces page is
// left out: it's also The First Two Minutes' page, and those cards are hers.
const SAMPLE_TASK_TITLES = ["Read the French Revolution notes once", "Five triangle problems", "Today’s Spanish words", "Physics lab report"];
const SAMPLE_TEST_TITLES = ["French Revolution test", "Spanish quiz: food", "Math quiz: angles"];
/** Is `text` a match for what was typed? Capitals and accents don't matter (localizedStandardContains in the app). */
export const matches = (text, typed) => fold(text).includes(fold(typed));
const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/’/g, "'").trim();
const wordsOf = (s) => new Set(fold(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 4));
export function madeFromSample() {
  const notes = SAMPLE_NOTES.filter((n) => n.title !== "Forces and motion");
  const titles = new Set([...notes.map((n) => n.title), ...SAMPLE_TEST_TITLES, ...SAMPLE_TASK_TITLES].map(fold));
  const tests = SAMPLE_TEST_TITLES.map(fold);
  const lines = notes.flatMap((n) => n.body).map(wordsOf).filter((w) => w.size >= 3);
  const matches = (text) => {
    const folded = fold(text);
    if (titles.has(folded) || tests.some((t) => folded.includes(t))) return true;
    const words = [...wordsOf(text)];
    if (words.length < 3) return false;
    return lines.some((line) => words.filter((w) => line.has(w)).length >= words.length * 0.7);
  };
  matches.quotesNotes = (text) => String(text || "").split("\n").filter(matches).length >= 2;
  return matches;
}

export function clearSampleWeek() {
  const made = madeFromSample();
  const sampleIds = new Set([...cards.all(), ...tasks.all(), ...tests.all(), ...library.all()].filter((i) => i.sample).map((i) => i.id));
  // a study plan for one of its tests or notes goes with it: its tasks, cards, test and guide too
  const plans = store.get("session.autopilot", []);
  const gonePlans = plans.filter((p) => sampleIds.has(p.sourceId) || sampleIds.has(p.eventId) || made(p.examTitle));
  const fromPlans = new Set(gonePlans.flatMap((p) => [...(p.taskIds || []), ...(p.cardIds || []), p.eventId]));
  const guides = new Set(gonePlans.map((p) => `Autopilot: ${p.examTitle}`));
  if (gonePlans.length) store.set("session.autopilot", plans.filter((p) => !gonePlans.includes(p)));
  // and what was made from its notes, tests and tasks (word cards belong to a language course, which stays)
  const sampleNoteTitles = new Set(library.all().filter((n) => n.sample).map((n) => n.title));
  cards.save(cards.all().filter((c) => !c.sample && !fromPlans.has(c.id) && (c.language || !made(c.context || String(c.question || "").replace("_____", c.answer || "")))));
  tasks.save(tasks.all().filter((t) => !t.sample && !fromPlans.has(t.id) && !made(t.title)));
  tests.save(tests.all().filter((t) => !t.sample && !fromPlans.has(t.id) && !made(t.title)));
  library.save(library.all().filter((n) => !n.sample && !guides.has(n.title)));
  keep(log.all().filter((l) => !l.sample && made(l.task)));
  kept.save(kept.all().filter((e) => !e.sample));
  log.save(log.all().filter((l) => !l.sample && !made(l.task)));
  const exams = store.get("session.exams", []);
  store.set("session.exams", exams.filter((x) => !made(x.title) && !sampleNoteTitles.has(x.source) && !made.quotesNotes(x.content)));
  for (const c of [wins, reviews, timetable]) c.save(c.all().filter((i) => !i.sample));
  // words practised while the sample was in stay
  const madeUp = store.get("session.languageDaysSample", null);
  const backup = store.get("session.languageDaysBackup", null);
  if (madeUp) store.set("session.languageDays", languageDays().filter((d) => !madeUp.includes(d)));
  else if (backup) store.set("session.languageDays", [...new Set([...backup, ...languageDays().filter((d) => d >= today())])]);
  store.remove("session.languageDaysSample");
  store.remove("session.languageDaysBackup");
  store.set("session.sampleLoaded", false);
}

export const sampleLoaded = () => store.get("session.sampleLoaded", false);

/** What a note says: what was typed, and what's on the sticky notes of its handwritten page. */
export const noteWords = (note) => [note.text, note.stickies].filter(Boolean).join("\n");

export function resetEverything() {
  const emptied = setPictures();
  try {
    Object.keys(localStorage).filter((k) => k.startsWith("session.")).forEach((k) => localStorage.removeItem(k));
  } catch { /* nothing stored */ }
  return emptied;
}

// ---------- keeping her work safe ----------
// asks the browser not to clear this site's data when space runs low
export async function askToKeepData() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch { /* not supported, fine */ }
}

export async function makeBackup() {
  const data = {};
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith("session.")) data[k] = localStorage.getItem(k);
  } catch { /* nothing stored */ }
  return { app: "Session web", version: 1, saved: new Date().toISOString(), data, pictures: await allPictures() };
}

export async function restoreBackup(backup) {
  if (!backup || backup.app !== "Session web" || typeof backup.data !== "object") throw new Error("This isn’t a Session backup.");
  await resetEverything();
  for (const [k, v] of Object.entries(backup.data)) if (k.startsWith("session.") && typeof v === "string") localStorage.setItem(k, v);
  store.set("session.lastBackup", backup.saved);
  await setPictures(backup.pictures);
}

// ---------- language paths (Learn words), like the app's ----------
export { COURSES, courseById };
export const learningLanguage = () => courseById(store.get("session.learningLanguage", "es")) || COURSES[0];
export const setLearningLanguage = (id) => store.set("session.learningLanguage", id);
// the level each language started at, from the level check: { es: 1 }
export const placements = () => store.get("session.languagePlacement", {});
export const placementFor = (id) => placements()[id] ?? null;
export const setPlacement = (id, stage) => store.set("session.languagePlacement", { ...placements(), [id]: stage });
// the student's own words, from a photo or a document: [{language, term, meaning}]
// They wait here until they're met, then they become cards like any other word.
export const ownWords = {
  all: () => store.get("session.languageOwnWords", []),
  add(words, language) {
    const all = ownWords.all();
    const known = new Set(all.filter((w) => w.language === language).map((w) => normalized(w.term)));
    for (const w of words) {
      const term = w.term.trim(), meaning = w.meaning.trim(), key = normalized(term);
      if (!term || !meaning || known.has(key)) continue;
      known.add(key);
      all.push({ language, term, meaning });
    }
    store.set("session.languageOwnWords", all);
  },
  // off the list, together with its card
  remove(word, language) {
    const key = normalized(word.term);
    store.set("session.languageOwnWords", ownWords.all().filter((w) => w.language !== language || normalized(w.term) !== key));
    cards.save(cards.all().filter((c) => c.language !== language || normalized(c.answer) !== key));
  },
};
export const progressFor = (course = learningLanguage()) => pathProgress(course, cards.all(), today(), newWordsPerDay(placementFor(course.id)), ownWords.all());
/** the level check stands in front of every language until it's done, cards or not */
export const needsLevelCheck = (course = learningLanguage()) => placementFor(course.id) === null;

// days with a language session, as "YYYY-MM-DD"
export const languageDays = () => store.get("session.languageDays", []);
const KEPT_DAYS = 400; // a little over a year
export const addLanguageDay = () => store.set("session.languageDays", [...new Set([...languageDays(), today()])].sort().slice(-KEPT_DAYS));
export const languageStreak = () => countStreak(languageDays());
export const studiedWordsToday = () => languageDays().includes(today());

// older web versions kept Spanish words without a language: move them onto the path
(function migrateWordCards() {
  const items = cards.all();
  let changed = false;
  for (const c of items) {
    if (!c.language && c.topic === "Spanish" && / = _____$/.test(c.question)) { c.language = "es"; changed = true; }
  }
  if (changed) cards.save(items);
})();

// counts for the Subjects card
export function subjectCounts(name) {
  const n = name.toLowerCase();
  const same = (x) => String(x.subject || "").toLowerCase() === n;
  return {
    tasks: tasks.all().filter((t) => same(t) && !t.done).length,
    reviews: cards.all().filter(same).length,
    due: cards.all().filter((c) => same(c) && c.due <= today()).length,
    materials: library.all().filter(same).length,
  };
}

// ---------- days in a row ----------
// A day counts when a focus session was finished, a card was reviewed or words
// were practised: any one of them is enough. The day off of the week plan never
// breaks a streak, and today is open until it's over (StudyStreak in the app).
export const addCardDay = () => store.set("session.cardDays", [...new Set([...store.get("session.cardDays", []), today()])].sort().slice(-KEPT_DAYS));
/** The weekday that's off, as a date counts it: 0 is Sunday, -1 for none. */
export const dayOff = () => store.get("session.weekPlan.dayOff", -1);

/** Every day of each kind. The cards know when they were last reviewed, so the days before this was kept count too. */
export function studyDays() {
  return {
    focus: new Set(focusRecord().map((e) => e.day)),
    cards: new Set([...store.get("session.cardDays", []), ...cards.all().filter((c) => !c.language && c.lastReviewed).map((c) => c.lastReviewed)]),
    words: new Set(languageDays()),
  };
}

export function countStreak(days, now = today(), off = dayOff()) {
  const set = new Set(days);
  let day = now, count = 0;
  for (;;) {
    if (set.has(day)) count += 1;
    else if (day !== now && toDate(day).getDay() !== off) return count;
    day = dayString(-1, toDate(day));
  }
}

export function longestStreak(days, off = dayOff()) {
  let best = 0, run = 0, last = null;
  for (const day of [...days].sort()) {
    const next = last && dayString(1, toDate(last));
    const follows = last && (next === day || (toDate(next).getDay() === off && dayString(2, toDate(last)) === day));
    run = follows ? run + 1 : 1;
    best = Math.max(best, run);
    last = day;
  }
  return best;
}
