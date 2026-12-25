// What the Review page shows about the saved cards, like ReviewDeck in the
// app: what's back, what the week looks like, how each subject is doing.
import * as D from "./data.js";
import { KNOWN_GAP_DAYS, isSkipped } from "./courses.js";

/** a round never gets longer than this, however many cards wait */
export const ROUND_LIMIT = 20;
export const PRACTICE_LIMIT = 10;
const SECONDS_PER_CARD = 15;

// How well a card has settled. Strong once its gap has grown to four days:
// remembered on several different days, the same rule as a known word.
export const STRENGTHS = ["New", "Learning", "Strong"];
export const STRENGTH_COLOR = { New: "#7ab8e6", Learning: "#ffcc4d", Strong: "#6bedb3" };
export const strength = (c) => ((c.interval || 0) >= KNOWN_GAP_DAYS ? "Strong" : c.reviewCount ? "Learning" : "New");

const same = (a, b) => String(a || "").toLowerCase() === String(b || "").toLowerCase();
const byDue = (a, b) => a.due.localeCompare(b.due);

/** Every card, or one subject's. Words the level check skipped stay out until
    they're back: the student hasn't met them here yet. */
export function reviewDeck(all = D.cards.all(), subject = null, today = D.today()) {
  const cards = all.filter((c) => (!subject || same(c.subject, subject)) && (c.due <= today || !isSkipped(c)));
  const due = cards.filter((c) => c.due <= today).sort(byDue);
  const names = [...new Set(cards.map((c) => c.subject || ""))];
  return {
    cards,
    due,
    strongCount: cards.filter((c) => strength(c) === "Strong").length,
    dueIn: (name) => due.filter((c) => same(c.subject, name)),
    practice: (name = null) => cards.filter((c) => name === null || same(c.subject, name)).sort(byDue).slice(0, PRACTICE_LIMIT),
    // the ones waiting first
    subjects: names.map((name) => {
      const own = cards.filter((c) => same(c.subject, name));
      return { name, due: own.filter((c) => c.due <= today).length, total: own.length, strong: own.filter((c) => strength(c) === "Strong").length };
    }).sort((a, b) => b.due - a.due || b.total - a.total || a.name.localeCompare(b.name)),
    // today and the six days after it
    week: Array.from({ length: 7 }, (_, i) => {
      const day = D.dayString(i, D.toDate(today));
      return { day, isToday: i === 0, count: cards.filter((c) => (i ? c.due === day : c.due <= today)).length };
    }),
  };
}

/** "About a minute", "About 3 minutes" */
export function timeFor(count) {
  const minutes = Math.max(1, Math.ceil((count * SECONDS_PER_CARD) / 60));
  return minutes === 1 ? "About a minute" : `About ${minutes} minutes`;
}
