// Cards from notes (CoachCards in the app). A card either leaves one word out,
// or asks for the whole answer: the term on the front, what it means on the back.
import * as E from "./engine.js";
import { topicsFrom, withoutBullet } from "./autopilot.js";
import { flat, words, same, isTypo, isHungarian, LEANS, SMALL, SMALL_HUNGARIAN } from "./coachtext.js";

// ---------- a page of terms ----------
export const MAX_CARDS = 24;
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

/** The terms of a page made of them, each with all that's written about it. Empty for any other page. */
export function termsIn(lines) {
  const clean = lines.map((l) => withoutBullet(l).trim());
  if (E.vocabularyPairs(clean.filter(Boolean))) return [];
  const found = [];
  let open = null, used = 0, all = 0;
  for (const line of clean) {
    if (!line) { open = null; continue; }
    all += 1;
    const pair = pairIn(line, true);
    const heading = !pair && line.match(/^(\S.{1,59}):$/u);
    if (pair) { found.push(open = pair); used += 1; }
    else if (heading && letters(heading[1])) open = { term: heading[1].trim(), meaning: "" };
    else if (open && (!open.meaning || !ends(open.meaning) || /^\p{Ll}/u.test(line))) {
      // a line that was only cut in two, or what stands under "Term:"
      if (!open.meaning) found.push(open);
      open.meaning = `${open.meaning} ${line}`.trim();
      used += 1;
    } else open = null;
  }
  const seen = new Set();
  const terms = found.filter((t) => { const key = flat(t.term); return !seen.has(key) && seen.add(key); });
  return terms.length >= 3 && used >= all * 0.5 ? terms : [];
}

// ---------- the cards ----------
const linesOf = (doc) => String(doc.text).slice(0, 15000).split(/\r?\n/);

/**
 * `[{question, answer, context, shown}]`; `style` is "whole", "gap" or null. A page
 * of terms asks for the whole answer by itself: that's how it's learned.
 */
export function cardsFrom(doc, style = null, count = null) {
  const terms = style === "gap" ? [] : termsIn(linesOf(doc));
  if (terms.length) return terms.slice(0, count || MAX_CARDS).map((t) => whole(t.term, shortened(t.meaning)));
  // "This is called inertia" says nothing on a card of its own
  const topics = mostOf(topicsFrom(doc.text, doc.title, count || 6), (t) => !LEANS.has(words(t.keyPoint)[0]?.plain));
  if (style !== "whole") return topics.map((t) => ({ question: t.recallQuestion.replace(/^Fill the gap: /, ""), answer: t.answer, context: t.keyPoint, shown: { q: t.recallQuestion, a: t.keyPoint } }));
  const seen = new Set();
  return mostOf(topics, isIdea).map((t) => {
    const pair = pairIn(t.keyPoint, false);
    return pair ? whole(pair.term, pair.meaning) : whole(`Explain “${t.title}” in your own words.`, t.keyPoint);
  }).filter((c) => !seen.has(c.question) && seen.add(c.question));
}
const mostOf = (all, isGood) => { const good = all.filter(isGood); return good.length >= Math.min(2, all.length) ? good : all; };
/** "Friction is…" is an idea to explain; "A book on a table stays still" is only an example of one */
function isIdea({ title, keyPoint }) {
  const [text, name] = [flat(keyPoint), flat(title)];
  const start = [" a", " an", " the", " az", " egy", ""].find((article) => text.startsWith(`${article}${name}`));
  if (start === undefined) return Boolean(pairIn(keyPoint, false));
  return !(start === " a" || start === " an") || isHungarian(keyPoint) || /\b(?:is|are|means|was|were)\b/.test(text);
}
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
