// A test written on the page, like "(test Friday!!)": found on the device, and
// the reviews are planned to finish the day before. Same rules as TestDate.swift.
import * as D from "./data.js";

const KEYWORDS = {
  test: "test", tests: "test", quiz: "quiz", exam: "exam", exams: "exam", midterm: "exam",
  zh: "test", "röpi": "quiz", "felelés": "quiz",
  "prüfung": "exam", klausur: "exam", klassenarbeit: "test",
  examen: "exam", prueba: "test",
  "contrôle": "test", interro: "quiz", interrogation: "quiz",
};
// Hungarian words change their endings: "dolgozatot", "témazárót"
const STEMS = [["röpdolgozat", "quiz"], ["dolgozat", "test"], ["témazáró", "exam"], ["vizsg", "exam"]];
const WEEKDAYS = {   // 0 is Sunday, like Date
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6,
  mon: 1, tue: 2, tues: 2, wed: 3, thu: 4, thur: 4, thurs: 4, fri: 5,
  "vasárnap": 0, "hétfő": 1, "hétfőn": 1, kedd: 2, kedden: 2, szerda: 3, "szerdán": 3,
  "csütörtök": 4, "csütörtökön": 4, "péntek": 5, "pénteken": 5, szombat: 6, szombaton: 6,
  sonntag: 0, montag: 1, dienstag: 2, mittwoch: 3, donnerstag: 4, freitag: 5, samstag: 6,
  domingo: 0, lunes: 1, martes: 2, "miércoles": 3, jueves: 4, viernes: 5, "sábado": 6,
  dimanche: 0, lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6,
};
const TOMORROW = new Set(["tomorrow", "holnap", "morgen", "mañana", "demain"]);
const MONTHS = [
  ["january", "jan", "január", "januar", "enero", "janvier"], ["february", "feb", "február", "februar", "febrero", "février"],
  ["march", "mar", "március", "märz", "marzo", "mars"], ["april", "apr", "április", "abril", "avril"],
  ["may", "május", "mai", "mayo"], ["june", "jun", "június", "juni", "junio", "juin"],
  ["july", "jul", "július", "juli", "julio", "juillet"], ["august", "aug", "augusztus", "agosto", "août"],
  ["september", "sep", "sept", "szeptember", "septiembre", "septembre"], ["october", "oct", "október", "oktober", "octubre", "octobre"],
  ["november", "nov", "noviembre", "novembre"], ["december", "dec", "dezember", "diciembre", "décembre"],
];
const MONTH_OF = new Map(MONTHS.flatMap((names, i) => names.map((n) => [n, i])));
const MAX_DAYS = 120;   // further away than this, it's probably not what's being studied for

export function findTest(lines) {
  for (const line of lines) { const test = inLine(line); if (test) return test; }
  return null;
}

function inLine(line) {
  const words = line.normalize("NFC").match(/[\p{L}\p{M}\p{N}]+/gu) || [];
  let at = -1, kind = null;
  for (const [i, word] of words.entries()) {
    const lower = word.toLowerCase();
    kind = Object.hasOwn(KEYWORDS, lower) ? KEYWORDS[lower] : STEMS.find(([stem]) => lower.startsWith(stem))?.[1];
    if (kind) { at = i; break; }
  }
  if (at < 0) return null;
  // a day word, the nearest one to the test word
  const day = words.map((w, i) => ({ i, lower: w.toLowerCase() }))
    .filter(({ lower }) => TOMORROW.has(lower) || Object.hasOwn(WEEKDAYS, lower))
    .sort((a, b) => Math.abs(a.i - at) - Math.abs(b.i - at))[0];
  if (day) {
    // the next such day after today: "Friday" on a Friday means next week's
    const ahead = TOMORROW.has(day.lower) ? 1 : ((WEEKDAYS[day.lower] - new Date().getDay() + 7) % 7) || 7;
    const [a, b] = [at, day.i].sort((x, y) => x - y);
    return { kind, date: D.dayString(ahead), phrase: `${words[a]} ${words[b]}` };
  }
  // or a written date: "exam on March 12"
  const written = writtenDate(line);
  if (!written) return null;
  const days = D.daysBetween(D.today(), written.date);
  return days >= 1 && days <= MAX_DAYS ? { kind, date: written.date, phrase: `${words[at]} ${written.text}` } : null;
}

function writtenDate(line) {
  const now = new Date();
  const make = (text, month, day, year) => {
    if (month < 0 || month > 11 || day < 1 || day > 31) return null;
    const of = (y) => new Date(y, month, day, 12);
    let date = of(year ?? now.getFullYear());
    // without a year it's the next one
    if (year == null && D.dayString(0, date) < D.today()) date = of(now.getFullYear() + 1);
    return date.getDate() === day ? { date: D.dayString(0, date), text: text.trim() } : null;
  };
  const iso = line.match(/\b(\d{4})[-./]\s?(\d{1,2})[-./]\s?(\d{1,2})\b/);
  if (iso) return make(iso[0], iso[2] - 1, +iso[3], +iso[1]);
  // "March 12", "12 March", "12 de marzo"
  const parts = line.match(/\d+|\p{L}+/gu) || [];
  for (const [i, part] of parts.entries()) {
    const month = MONTH_OF.get(part.toLowerCase());
    if (month === undefined) continue;
    const before = /^(st|nd|rd|th|er|de|of)$/i.test(parts[i - 1] || "") ? i - 2 : i - 1;
    const day = (k) => /^\d{1,2}$/.test(parts[k] || "");
    if (day(i + 1)) return make(`${part} ${parts[i + 1]}`, month, +parts[i + 1]);
    if (day(before)) return make(parts.slice(before, i + 1).join(" "), month, +parts[before]);
  }
  const short = line.match(/\b(\d{1,2})([./])(\d{1,2})\b/);
  if (short) {
    const [a, b] = [+short[1], +short[3]];
    // "3/12" is month first, "12.3." is day first
    return short[2] === "/" && a <= 12 ? make(short[0], a - 1, b) : make(short[0], b - 1, a);
  }
  return null;
}

// ---------- in words ----------
export const daysAway = (test) => D.daysBetween(D.today(), test.date);
const wideDay = (day) => D.toDate(day).toLocaleDateString("en-US", { weekday: "long" });
const shortDate = (day) => D.toDate(day).toLocaleDateString("en-US", { month: "short", day: "numeric" });
export function dayName(test) {
  const days = daysAway(test);
  return days === 1 ? "tomorrow" : days < 7 ? wideDay(test.date) : shortDate(test.date);
}
/** "Test Friday · in 5 days" */
export function badgeText(test) {
  const away = daysAway(test);
  const name = test.kind[0].toUpperCase() + test.kind.slice(1);
  return away === 1 ? `${name} tomorrow` : `${name} ${dayName(test)} · in ${away} days`;
}
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11V7a3 3 0 0 0-3-3h-11a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3H12"/><path class="f" d="M3.5 7a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v2h-17z"/><path class="f" d="M7 11.4h2v1.8H7zM11 11.4h2v1.8h-2zM7 15h2v1.8H7z"/><circle class="f" cx="18" cy="17.6" r="5"/><path class="cut" d="M18 15v3M18 20v.02"/></svg>';
export const testBadge = (test) => `<span class="test-badge" role="img" aria-label="Found on the page: ${test.kind} ${dayName(test)}${daysAway(test) > 1 ? `, in ${daysAway(test)} days` : ""}">${ICON}<span>${badgeText(test)}</span></span>`;

// ---------- reviews that end before the test ----------
/** The days (from today) the cards come back, planned around this test, until past two weeks. */
export function reviewDays(test, first) {
  let away = daysAway(test);
  let due = first > away - 1 && away - 1 >= 0 ? away - 1 : first;
  let gap = first;
  const days = [];
  while (days.length < 12) {
    days.push(due);
    if (due > 15) break;
    gap = Math.max(1, gap * 2);
    let next = due + gap;
    if (away !== null) {
      if (next > away - 1 && due < away - 1) next = away - 1;
      if (due >= away) away = null;   // the test is over: back to the usual gaps
    }
    due = next;
  }
  return days;
}

/** "Your test is on Friday. Your cards come back tomorrow and Thursday — the last one the day before." */
export function planLine(test, first) {
  const away = daysAway(test);
  const before = reviewDays(test, first).filter((d) => d < away);
  const when = away === 1 ? "tomorrow" : `on ${dayName(test)}`;
  if (!before.length) return `Your ${test.kind} is ${when}.`;
  if (before.length === 1 && before[0] === 0) return `Your ${test.kind} is ${when}, so your cards are ready again tonight for one more look.`;
  const names = before.map((d) => (d === 0 ? "tonight" : d === 1 ? "tomorrow" : d < 7 ? wideDay(D.dayString(d)) : shortDate(D.dayString(d))));
  const list = new Intl.ListFormat("en-US", { type: "conjunction" }).format(names);
  return `Your ${test.kind} is ${when}. Your cards come back ${list}${before.at(-1) === away - 1 ? " — the last one the day before" : ""}.`;
}
