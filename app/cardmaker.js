// Cards from notes (CoachCards in the app). A card has a question on the front
// and the whole answer on the back; one that leaves a word out only for whoever
// asks for it.
import * as E from "./engine.js";
import { topicsFrom, withoutBullet } from "./autopilot.js";
import { datedPair, isDate, isMonth, timelineOf, together } from "./timeline.js";
import { flat, words, same, isTypo, isHungarian, LEANS, SMALL, SMALL_HUNGARIAN } from "./coachtext.js";

// ---------- a page of terms ----------
export const MAX_CARDS = 40;   // at once; "more cards" goes on with the rest
export const ALL_CARDS = 200;
const letters = (t) => /\p{L}/u.test(t);
/** "Term : what it means", or "Term – what it means" */
function pairIn(line, anyDash) {
  const m = line.match(anyDash ? /^(\S.{1,59}?)\s*(?::(?=\s)|\s[–—-](?=\s)|\s=(?=\s))\s*(\S.*)$/u : /^(\S.{1,59}?)\s*:(?=\s)\s*(\S.*)$/u);
  if (!m) return null;
  const term = m[1].trim();
  if (!letters(term) || term.split(/\s+/).length > (anyDash ? 8 : 5) || (!anyDash && term.includes(",")) || /[.!?]\s+\p{Lu}/u.test(term) || /[!?]$/.test(term)) return null;
  return { term, meaning: m[2].trim() };
}
const shortened = (t) => (t.length <= 420 ? t : `${t.slice(0, 420).replace(/\s+\S*$/, "")}…`);
const ends = (t) => /[.!?;:]["”’)]?$/.test(t);

/** The terms (or the dates) of a page made of them, each with all that's written about it. Empty for any other page. */
export function termsIn(lines) {
  const page = lines.map((l) => withoutBullet(l).trim());
  const dates = timelineOf(page);
  const clean = dates || page;
  if (!dates && E.vocabularyPairs(clean.filter(Boolean))) return [];
  const found = [];
  let open = null, used = 0, all = 0, last = "";
  for (const line of clean) {
    if (!line) { open = null; continue; }
    all += 1;
    const pair = datedPair(line, Boolean(dates), Boolean(dates)) || pairIn(line, true);
    const heading = !pair && line.match(/^(\S.{1,59}):$/u);
    if (pair) { found.push(open = pair); used += 1; }
    else if (heading && (letters(heading[1]) || isDate(heading[1]))) open = { term: heading[1].trim(), meaning: "" };
    // what stands under "Term:", or a line that was only cut in two: that one was a long line
    else if (open && (!open.meaning || /^\p{Ll}/u.test(line) || (!ends(open.meaning) && last.length >= 45))) {
      if (!open.meaning) found.push(open);
      open.meaning = `${open.meaning} ${line}`.trim();
      used += 1;
    } else open = null;
    last = line;
  }
  const terms = new Map();
  for (const t of found) {
    const key = flat(t.term), had = terms.get(key);
    if (!had) terms.set(key, t);
    else if (isDate(t.term)) had.meaning = together(had.meaning, t.meaning);
  }
  return terms.size >= 3 && used >= all * 0.5 ? [...terms.values()] : [];
}

// ---------- the cards ----------
const linesOf = (doc) => String(doc.text).slice(0, 40000).split(/\r?\n/);
/** Whether there's more on the page than a round of cards */
export const termCount = (doc) => termsIn(linesOf(doc)).length;

/**
 * `[{question, answer, context, shown}]`; `style` is "whole", "gap" or null. Without
 * a wish it's the whole answer: one missing word teaches one word.
 */
export function cardsFrom(doc, style = null, count = null) {
  const terms = style === "gap" ? [] : termsIn(linesOf(doc));
  if (terms.length) return terms.slice(0, count || MAX_CARDS).map((t) => whole(t.term, shortened(t.meaning)));
  // "This is called inertia" says nothing on a card of its own, nor does advice that isn't from the page
  const page = flat(doc.text);
  const real = topicsFrom(doc.text, doc.title, Math.min(count || 6, 24)).filter((t) => page.includes(flat(t.keyPoint.slice(0, 60)).trim()));
  const topics = mostOf(real, (t) => !LEANS.has(words(t.keyPoint)[0]?.plain));
  if (style === "gap") return topics.map((t) => ({ question: t.recallQuestion.replace(/^Fill the gap: /, ""), answer: t.answer, context: t.keyPoint, shown: { q: t.recallQuestion, a: t.keyPoint } }));
  const seen = new Set();
  return mostOf(topics, (t) => !isExample(t.keyPoint)).map(wholeCard).filter((c) => !seen.has(flat(c.question)) && seen.add(flat(c.question)));
}
const mostOf = (all, isGood) => { const good = all.filter(isGood); return good.length >= Math.min(2, all.length) ? good : all; };
/** "Friction is…" is an idea; "A book on a table stays still" is only an example of one */
const isExample = (text) => /^ an? /.test(flat(text)) && !isHungarian(text) && !/ (?:is|are|means|was|were) /.test(flat(text));

const DEFINES = / (?:is|are|was|were|means|says|states|describes|explains|links|olyan|azt jelenti|az a|az az|nevezzuk|hivjuk) /;
const HUNGARIAN_TERM = /^az?\s+(\p{L}[\p{L} -]{2,34}?)\s+(?:olyan\s|azt jelenti|az az?\s|nem más|az?\s+\p{L}+\s+azon\s)/iu;
/** A sentence as a card: what it's about, or the date it starts with, on the front; else its first half */
function wholeCard({ title, keyPoint }) {
  const pair = datedPair(keyPoint, true) || pairIn(keyPoint, false);
  if (pair) return whole(pair.term, pair.meaning);
  const term = keyPoint.match(HUNGARIAN_TERM)?.[1];
  if (term) return whole(term.charAt(0).toUpperCase() + term.slice(1), keyPoint);
  const [text, name] = [flat(keyPoint), flat(title)];
  const starts = [" a", " an", " the", " az", " egy", ""].some((article) => text.startsWith(`${article}${name}`));
  if (starts && title.split(/\s+/).length <= 5 && DEFINES.test(` ${text.slice(text.indexOf(name) + name.length).trim().split(" ").slice(0, 3).join(" ")} `)) return whole(title, keyPoint);
  const at = halfway(keyPoint);
  return at ? whole(`${keyPoint.slice(0, at).trim().replace(/[,;:–—-]$/, "")}…`, keyPoint.slice(at).trim()) : whole(title, keyPoint);
}
/** Where a sentence can be cut in two: near the middle, best after a comma, never inside a date or after "the" */
function halfway(sentence) {
  const starts = [...sentence.matchAll(/\S+/g)];
  if (starts.length < 5) return 0;
  let best = 0, least = Infinity;
  for (let i = 2; i <= starts.length - 2; i += 1) {
    const before = starts[i - 1][0], after = starts[i][0], plain = words(before)[0]?.plain || "";
    let cost = Math.abs(i / starts.length - 0.5);
    if (/[,;:]$/.test(before)) cost -= 0.25;
    else if (SMALL.has(plain) || SMALL_HUNGARIAN.has(plain) || plain.length < 3) cost += 0.4;
    if (/^(?:az?|the|an?)$/i.test(after)) cost -= 0.1;
    if (/\d\.?$/.test(before) || (/^\d/.test(after) && isMonth(before)) || (isMonth(after) && /\d/.test(before))) cost += 1;
    if (cost < least) [best, least] = [starts[i].index, cost];
  }
  return best;
}
/** "A Monarchia egy hónappal később…" goes on with its answer */
export const goesOn = (question) => question.endsWith("…");
const whole = (question, answer) => ({ question, answer, context: "", shown: { q: question, a: answer } });
/** The cards that are about these words; all of them when none is. */
export function cardsAbout(cards, topic) {
  if (!topic.length) return cards;
  const about = cards.filter((c) => words(`${c.shown.q} ${c.shown.a}`).some((w) => topic.some((t) => w.plain.startsWith(t) || (w.plain.length > 3 && t.startsWith(w.plain)))));
  return about.length ? about : cards;
}
export const isWhole = (cards) => cards.length > 0 && cards.every((c) => !c.question.includes("_____"));

// ---------- a whole answer, checked ----------
/**
 * Which key words of the answer are in what was written.
 * `parts`: the answer cut up as `[{text, state}]`, state "had", "missing" or "".
 */
export function checkWhole(attempt, answer) {
  const hungarian = isHungarian(answer) || isHungarian(attempt);
  const said = words(attempt);
  const parts = [];
  const verdicts = new Map();
  let at = 0;
  for (const w of words(answer)) {
    const isNumber = /^\p{N}/u.test(w.plain);
    // the "re" of "30-31-re" is only an ending
    const isEnding = !isNumber && /[\p{N}][-–]$/u.test(answer.slice(0, w.start));
    if (isEnding || (!isNumber && w.plain.length < 3) || SMALL.has(w.plain) || (hungarian && SMALL_HUNGARIAN.has(w.plain))) continue;
    if (!verdicts.has(w.stem)) verdicts.set(w.stem, said.some((s) => (isNumber ? s.plain === w.plain : same(s.stem, w.stem, hungarian) || isTypo(s.plain, w.plain))));
    if (w.start > at) parts.push({ text: answer.slice(at, w.start), state: "" });
    parts.push({ text: answer.slice(w.start, w.end), state: verdicts.get(w.stem) ? "had" : "missing" });
    at = w.end;
  }
  if (at < answer.length) parts.push({ text: answer.slice(at), state: "" });
  const total = verdicts.size, had = [...verdicts.values()].filter(Boolean).length;
  // an answer of small words only: it's the same or it isn't
  const share = total ? had / total : flat(attempt) === flat(answer) ? 1 : 0;
  return { parts, had, total, share, isGood: share >= 0.5 };
}

/** What the banner says about it. */
export function verdict({ had, total, share }) {
  const words_ = total ? ` ${had} of ${total} key words.` : "";
  if (share >= 0.999) return `That’s all of it.${total > 1 ? ` All ${total} key words.` : ""}`;
  if (share >= 0.5) return `You’ve got the idea.${words_}`;
  if (share >= 0.25) return `Part of it is there.${words_}`;
  return `Not this time.${words_}`;
}
